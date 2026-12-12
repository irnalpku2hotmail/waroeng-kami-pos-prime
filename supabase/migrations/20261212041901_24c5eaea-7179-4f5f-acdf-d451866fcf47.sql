CREATE TABLE public.pos_loyalty_award_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL UNIQUE REFERENCES public.transactions(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  points_awarded integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.pos_loyalty_award_requests TO authenticated;
ALTER TABLE public.pos_loyalty_award_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cashiers can request points for their transaction" ON public.pos_loyalty_award_requests
FOR INSERT TO authenticated WITH CHECK (
  requested_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.transactions t WHERE t.id = transaction_id
      AND (t.cashier_id = auth.uid() OR public.get_user_role(auth.uid()) IN ('admin','manager'))
  )
);

CREATE TABLE public.point_exchange_action_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id),
  reward_id uuid NOT NULL REFERENCES public.rewards(id),
  quantity integer NOT NULL,
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exchange_id uuid REFERENCES public.point_exchanges(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.point_exchange_action_requests TO authenticated;
GRANT SELECT(exchange_id) ON public.point_exchange_action_requests TO authenticated;
ALTER TABLE public.point_exchange_action_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can view their point exchange result" ON public.point_exchange_action_requests
FOR SELECT TO authenticated USING (requested_by = auth.uid());
CREATE POLICY "Authorized staff can request point exchanges" ON public.point_exchange_action_requests
FOR INSERT TO authenticated WITH CHECK (
  requested_by = auth.uid()
  AND quantity BETWEEN 1 AND 100
  AND public.get_user_role(auth.uid()) IN ('admin','manager','staff','cashier')
);

CREATE OR REPLACE FUNCTION public.process_pos_loyalty_award_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tx public.transactions;
  v_role public.user_role;
  v_points integer;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id=auth.uid();
  IF v_role IS NULL THEN
    SELECT role INTO v_role FROM public.profiles WHERE id=NEW.requested_by;
  END IF;
  IF NEW.requested_by IS DISTINCT FROM auth.uid() AND v_role NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT * INTO v_tx FROM public.transactions WHERE id=NEW.transaction_id FOR UPDATE;
  IF v_tx.id IS NULL THEN RAISE EXCEPTION 'Transaction not found'; END IF;
  IF v_tx.cashier_id IS DISTINCT FROM NEW.requested_by AND v_role NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'Not authorized for this transaction';
  END IF;
  IF v_tx.customer_id IS NULL THEN
    UPDATE public.transactions SET points_earned=0 WHERE id=NEW.transaction_id;
    NEW.points_awarded := 0;
    RETURN NEW;
  END IF;
  IF EXISTS(SELECT 1 FROM public.point_transactions WHERE transaction_id=NEW.transaction_id) THEN
    RAISE EXCEPTION 'Loyalty points were already applied';
  END IF;
  SELECT COALESCE(SUM(COALESCE(p.loyalty_points,0)*ti.quantity),0)::integer INTO v_points
  FROM public.transaction_items ti JOIN public.products p ON p.id=ti.product_id
  WHERE ti.transaction_id=NEW.transaction_id;
  UPDATE public.transactions SET points_earned=v_points WHERE id=NEW.transaction_id;
  IF v_points > 0 THEN
    UPDATE public.customers SET total_points=COALESCE(total_points,0)+v_points,
      total_spent=COALESCE(total_spent,0)+COALESCE(v_tx.total_amount,0) WHERE id=v_tx.customer_id;
    INSERT INTO public.point_transactions(customer_id,transaction_id,points_change,description)
    VALUES(v_tx.customer_id,NEW.transaction_id,v_points,'Pembelian '||v_tx.transaction_number);
  END IF;
  NEW.points_awarded := v_points;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.process_pos_loyalty_award_request() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER process_pos_loyalty_award_request_before_insert
BEFORE INSERT ON public.pos_loyalty_award_requests
FOR EACH ROW EXECUTE FUNCTION public.process_pos_loyalty_award_request();

CREATE OR REPLACE FUNCTION public.process_point_exchange_action_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_customer_points integer;
  v_stock integer;
  v_points_cost integer;
  v_exchange_id uuid;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id=NEW.requested_by;
  IF NEW.requested_by IS DISTINCT FROM auth.uid() OR v_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to process exchanges';
  END IF;
  SELECT total_points INTO v_customer_points FROM public.customers WHERE id=NEW.customer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
  SELECT stock_quantity INTO v_stock FROM public.rewards WHERE id=NEW.reward_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward unavailable'; END IF;
  SELECT COALESCE(SUM(points_required),0)*NEW.quantity INTO v_points_cost
  FROM public.reward_items WHERE reward_id=NEW.reward_id;
  IF COALESCE(v_customer_points,0) < v_points_cost THEN RAISE EXCEPTION 'Customer does not have enough points'; END IF;
  IF COALESCE(v_stock,0) < NEW.quantity THEN RAISE EXCEPTION 'Reward stock insufficient'; END IF;
  UPDATE public.customers SET total_points=total_points-v_points_cost WHERE id=NEW.customer_id;
  UPDATE public.rewards SET stock_quantity=stock_quantity-NEW.quantity WHERE id=NEW.reward_id;
  INSERT INTO public.point_exchanges(customer_id,reward_id,points_used,quantity,total_points_cost,status,processed_by)
  VALUES(NEW.customer_id,NEW.reward_id,v_points_cost,NEW.quantity,v_points_cost,'completed',NEW.requested_by)
  RETURNING id INTO v_exchange_id;
  INSERT INTO public.point_transactions(customer_id,reward_id,points_change,description)
  VALUES(NEW.customer_id,NEW.reward_id,-v_points_cost,'Penukaran reward');
  NEW.exchange_id := v_exchange_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.process_point_exchange_action_request() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER process_point_exchange_action_request_before_insert
BEFORE INSERT ON public.point_exchange_action_requests
FOR EACH ROW EXECUTE FUNCTION public.process_point_exchange_action_request();

CREATE OR REPLACE FUNCTION public.apply_pos_transaction_loyalty(p_transaction_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_points integer;
BEGIN
  INSERT INTO public.pos_loyalty_award_requests(transaction_id,requested_by)
  VALUES(p_transaction_id,auth.uid());
  SELECT points_earned INTO v_points FROM public.transactions WHERE id=p_transaction_id;
  RETURN COALESCE(v_points,0);
END;
$$;
REVOKE ALL ON FUNCTION public.apply_pos_transaction_loyalty(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_pos_transaction_loyalty(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.process_point_exchange(p_customer_id uuid,p_reward_id uuid,p_quantity integer)
RETURNS public.point_exchanges
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE v_exchange_id uuid; v_exchange public.point_exchanges;
BEGIN
  INSERT INTO public.point_exchange_action_requests(customer_id,reward_id,quantity,requested_by)
  VALUES(p_customer_id,p_reward_id,p_quantity,auth.uid()) RETURNING exchange_id INTO v_exchange_id;
  SELECT * INTO v_exchange FROM public.point_exchanges WHERE id=v_exchange_id;
  IF v_exchange.id IS NULL THEN RAISE EXCEPTION 'Point exchange was not processed'; END IF;
  RETURN v_exchange;
END;
$$;
REVOKE ALL ON FUNCTION public.process_point_exchange(uuid,uuid,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_point_exchange(uuid,uuid,integer) TO authenticated;

DO $$
DECLARE p record; v_sql text;
BEGIN
  FOR p IN
    SELECT * FROM pg_policies
    WHERE schemaname='public'
      AND ('public'=ANY(roles) OR 'anon'=ANY(roles))
      AND (COALESCE(qual,'') || ' ' || COALESCE(with_check,'')) ~* '(get_user_role|customer_owns_transaction)'
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I',p.policyname,p.schemaname,p.tablename);
    v_sql := format('CREATE POLICY %I ON %I.%I AS %s FOR %s TO authenticated',
      p.policyname,p.schemaname,p.tablename,p.permissive,p.cmd);
    IF p.qual IS NOT NULL THEN v_sql := v_sql || format(' USING (%s)',p.qual); END IF;
    IF p.with_check IS NOT NULL THEN v_sql := v_sql || format(' WITH CHECK (%s)',p.with_check); END IF;
    EXECUTE v_sql;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.get_user_role(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated, anon;
REVOKE ALL ON FUNCTION public.customer_owns_transaction(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.customer_owns_transaction(uuid) TO authenticated, anon;