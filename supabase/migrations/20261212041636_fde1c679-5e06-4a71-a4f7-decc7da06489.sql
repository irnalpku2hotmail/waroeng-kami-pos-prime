CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS public.user_role
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role public.user_role;
  target_role public.user_role;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF user_id IS DISTINCT FROM auth.uid() AND caller_role NOT IN ('admin','manager') THEN
    RETURN NULL;
  END IF;
  SELECT role INTO target_role FROM public.profiles WHERE id = user_id;
  RETURN target_role;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_user_permission(user_id uuid, resource_name text, permission_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role public.user_role;
  target_role public.user_role;
  has_permission boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF user_id IS DISTINCT FROM auth.uid() AND caller_role NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT role INTO target_role FROM public.profiles WHERE id = user_id;
  SELECT CASE permission_type
    WHEN 'create' THEN can_create
    WHEN 'read' THEN can_read
    WHEN 'update' THEN can_update
    WHEN 'delete' THEN can_delete
    ELSE false
  END INTO has_permission
  FROM public.role_permissions
  WHERE role = target_role AND resource = resource_name;
  RETURN COALESCE(has_permission, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.can_manage_opname_lock(_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND (_user = auth.uid() OR public.get_user_role(auth.uid()) IN ('admin','manager'))
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = _user AND role IN ('admin','manager'));
$$;

CREATE OR REPLACE FUNCTION public.get_duplicate_order_transactions()
RETURNS TABLE(order_id uuid, customer_id uuid, transaction_count bigint, transaction_ids uuid[], total_amounts numeric[])
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.get_user_role(auth.uid()) NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  RETURN QUERY
  SELECT t.order_id, (array_agg(t.customer_id))[1], COUNT(*), array_agg(t.id), array_agg(t.total_amount)
  FROM public.transactions t
  WHERE t.order_id IS NOT NULL
  GROUP BY t.order_id
  HAVING COUNT(*) > 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_audit_summary(p_from timestamptz, p_to timestamptz)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR public.get_user_role(auth.uid()) NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  SELECT jsonb_build_object(
    'tx_count', (SELECT count(*) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to),
    'tx_revenue', (SELECT coalesce(sum(total_amount),0) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to),
    'pos_count', (SELECT count(*) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to AND coalesce(source,'POS') <> 'FRONTEND_ORDER'),
    'order_count', (SELECT count(*) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to AND source = 'FRONTEND_ORDER'),
    'items_count', (SELECT count(*) FROM public.transaction_items WHERE created_at BETWEEN p_from AND p_to),
    'points_sum', (SELECT coalesce(sum(points_change),0) FROM public.point_transactions WHERE created_at BETWEEN p_from AND p_to),
    'points_entries', (SELECT count(*) FROM public.point_transactions WHERE created_at BETWEEN p_from AND p_to),
    'duplicates', coalesce((SELECT jsonb_agg(jsonb_build_object('order_id',order_id,'count',c)) FROM (
      SELECT order_id,count(*) AS c FROM public.transactions
      WHERE order_id IS NOT NULL AND created_at BETWEEN p_from AND p_to
      GROUP BY order_id HAVING count(*) > 1 ORDER BY 2 DESC LIMIT 50
    ) d),'[]'::jsonb),
    'stock_variance', coalesce((SELECT jsonb_agg(jsonb_build_object('product_id',product_id,'net',net)) FROM (
      SELECT product_id,sum(quantity) AS net FROM public.stock_movements
      WHERE created_at BETWEEN p_from AND p_to GROUP BY product_id
      ORDER BY abs(sum(quantity)) DESC LIMIT 15
    ) sv),'[]'::jsonb)
  ) INTO v_result;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.customer_owns_transaction(transaction_customer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.customers c
    WHERE c.id = transaction_customer_id AND c.profile_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.get_or_create_customer_for_current_user()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_email text;
  v_full_name text;
  v_phone text;
  v_address text;
  v_customer_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT id INTO v_customer_id FROM public.customers WHERE profile_id = v_user_id LIMIT 1;
  IF v_customer_id IS NOT NULL THEN RETURN v_customer_id; END IF;
  SELECT email, full_name, phone, address INTO v_email, v_full_name, v_phone, v_address
  FROM public.profiles WHERE id = v_user_id;
  IF v_email IS NULL THEN SELECT email INTO v_email FROM auth.users WHERE id = v_user_id; END IF;
  INSERT INTO public.customers(name,email,phone,address,profile_id)
  VALUES (COALESCE(v_full_name,v_email,'Customer'),v_email,v_phone,v_address,v_user_id)
  RETURNING id INTO v_customer_id;
  RETURN v_customer_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_full_name text;
  v_phone text;
  v_address text;
BEGIN
  v_role := COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role,'buyer');
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name',NEW.email);
  v_phone := NULLIF(NEW.raw_user_meta_data->>'phone','');
  v_address := NULLIF(NEW.raw_user_meta_data->>'address','');
  INSERT INTO public.profiles(id,email,full_name,role,phone,address)
  VALUES (NEW.id,NEW.email,v_full_name,v_role,v_phone,v_address);
  IF v_role = 'buyer' THEN
    INSERT INTO public.customers(name,email,phone,address,profile_id)
    VALUES (v_full_name,NEW.email,v_phone,v_address,NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_reward_redemption(p_request_id uuid, p_review_notes text DEFAULT NULL)
RETURNS public.reward_redemption_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.reward_redemption_requests;
  v_customer_points integer;
  v_reward_stock integer;
  v_user_role public.user_role;
BEGIN
  SELECT role INTO v_user_role FROM public.profiles WHERE id = auth.uid();
  IF auth.uid() IS NULL OR v_user_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to approve redemptions';
  END IF;
  SELECT * INTO v_req FROM public.reward_redemption_requests WHERE id = p_request_id FOR UPDATE;
  IF v_req.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF v_req.status <> 'pending' THEN RAISE EXCEPTION 'Request already %',v_req.status; END IF;
  SELECT total_points INTO v_customer_points FROM public.customers WHERE id = v_req.customer_id FOR UPDATE;
  IF COALESCE(v_customer_points,0) < v_req.points_used THEN RAISE EXCEPTION 'Customer does not have enough points'; END IF;
  SELECT stock_quantity INTO v_reward_stock FROM public.rewards WHERE id = v_req.reward_id FOR UPDATE;
  IF COALESCE(v_reward_stock,0) < v_req.quantity THEN RAISE EXCEPTION 'Reward stock insufficient'; END IF;
  UPDATE public.customers SET total_points = total_points - v_req.points_used WHERE id = v_req.customer_id;
  UPDATE public.rewards SET stock_quantity = stock_quantity - v_req.quantity WHERE id = v_req.reward_id;
  INSERT INTO public.point_transactions(customer_id,reward_id,points_change,description)
  VALUES(v_req.customer_id,v_req.reward_id,-v_req.points_used,'Penukaran reward (approved)');
  INSERT INTO public.point_exchanges(customer_id,reward_id,points_used,quantity,total_points_cost,status,processed_by,notes)
  VALUES(v_req.customer_id,v_req.reward_id,v_req.points_used,v_req.quantity,v_req.points_used,'completed',auth.uid(),p_review_notes);
  UPDATE public.reward_redemption_requests SET status='approved',reviewed_at=now(),reviewed_by=auth.uid(),review_notes=p_review_notes
  WHERE id=p_request_id RETURNING * INTO v_req;
  RETURN v_req;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_reward_redemption(p_request_id uuid, p_review_notes text DEFAULT NULL)
RETURNS public.reward_redemption_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.reward_redemption_requests;
  v_user_role public.user_role;
BEGIN
  SELECT role INTO v_user_role FROM public.profiles WHERE id = auth.uid();
  IF auth.uid() IS NULL OR v_user_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to reject redemptions';
  END IF;
  SELECT * INTO v_req FROM public.reward_redemption_requests WHERE id=p_request_id FOR UPDATE;
  IF v_req.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF v_req.status <> 'pending' THEN RAISE EXCEPTION 'Request already %',v_req.status; END IF;
  UPDATE public.reward_redemption_requests SET status='rejected',reviewed_at=now(),reviewed_by=auth.uid(),review_notes=p_review_notes
  WHERE id=p_request_id RETURNING * INTO v_req;
  RETURN v_req;
END;
$$;

CREATE OR REPLACE FUNCTION public.apply_order_loyalty_on_delivered()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_points integer; v_amount numeric; v_is_buyer boolean;
BEGIN
  IF NEW.customer_id IS NULL THEN RETURN NEW; END IF;
  SELECT EXISTS (
    SELECT 1 FROM public.customers c JOIN public.profiles p ON p.id = c.profile_id
    WHERE c.id = NEW.customer_id AND p.role = 'buyer'
  ) INTO v_is_buyer;
  IF NEW.status='delivered' AND (OLD.status IS NULL OR OLD.status<>'delivered') AND v_is_buyer THEN
    SELECT COALESCE(SUM(COALESCE(p.loyalty_points,0)*oi.quantity),0) INTO v_points
    FROM public.order_items oi JOIN public.products p ON p.id=oi.product_id WHERE oi.order_id=NEW.id;
    v_amount := COALESCE(NEW.total_amount,0);
    UPDATE public.customers SET total_points=COALESCE(total_points,0)+v_points,total_spent=COALESCE(total_spent,0)+v_amount WHERE id=NEW.customer_id;
    IF v_points > 0 THEN INSERT INTO public.point_transactions(customer_id,points_change,description)
      VALUES(NEW.customer_id,v_points,'Order '||NEW.order_number||' delivered'); END IF;
  ELSIF OLD.status='delivered' AND NEW.status<>'delivered' THEN
    SELECT COALESCE(SUM(COALESCE(p.loyalty_points,0)*oi.quantity),0) INTO v_points
    FROM public.order_items oi JOIN public.products p ON p.id=oi.product_id WHERE oi.order_id=NEW.id;
    v_amount := COALESCE(NEW.total_amount,0);
    UPDATE public.customers SET total_points=GREATEST(0,COALESCE(total_points,0)-v_points),total_spent=GREATEST(0,COALESCE(total_spent,0)-v_amount) WHERE id=NEW.customer_id;
    IF v_points > 0 THEN INSERT INTO public.point_transactions(customer_id,points_change,description)
      VALUES(NEW.customer_id,-v_points,'Order '||NEW.order_number||' undelivered (rollback)'); END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.apply_pos_transaction_loyalty(p_transaction_id uuid)
RETURNS integer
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
  IF auth.uid() IS NULL OR v_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT * INTO v_tx FROM public.transactions WHERE id=p_transaction_id FOR UPDATE;
  IF v_tx.id IS NULL THEN RAISE EXCEPTION 'Transaction not found'; END IF;
  IF v_tx.cashier_id IS DISTINCT FROM auth.uid() AND v_role NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'Not authorized for this transaction';
  END IF;
  IF v_tx.customer_id IS NULL THEN RETURN 0; END IF;
  IF EXISTS(SELECT 1 FROM public.point_transactions WHERE transaction_id=p_transaction_id) THEN
    RAISE EXCEPTION 'Loyalty points were already applied';
  END IF;
  SELECT COALESCE(SUM(COALESCE(p.loyalty_points,0)*ti.quantity),0)::integer INTO v_points
  FROM public.transaction_items ti JOIN public.products p ON p.id=ti.product_id
  WHERE ti.transaction_id=p_transaction_id;
  UPDATE public.customers SET total_points=COALESCE(total_points,0)+v_points,
    total_spent=COALESCE(total_spent,0)+COALESCE(v_tx.total_amount,0) WHERE id=v_tx.customer_id;
  UPDATE public.transactions SET points_earned=v_points WHERE id=p_transaction_id;
  IF v_points > 0 THEN
    INSERT INTO public.point_transactions(customer_id,transaction_id,points_change,description)
    VALUES(v_tx.customer_id,p_transaction_id,v_points,'Pembelian '||v_tx.transaction_number);
  END IF;
  RETURN v_points;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_point_exchange(p_customer_id uuid,p_reward_id uuid,p_quantity integer)
RETURNS public.point_exchanges
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_customer_points integer;
  v_stock integer;
  v_points_cost integer;
  v_exchange public.point_exchanges;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id=auth.uid();
  IF auth.uid() IS NULL OR v_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to process exchanges';
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  SELECT total_points INTO v_customer_points FROM public.customers WHERE id=p_customer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
  SELECT stock_quantity INTO v_stock FROM public.rewards WHERE id=p_reward_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward unavailable'; END IF;
  SELECT COALESCE(SUM(points_required),0)*p_quantity INTO v_points_cost
  FROM public.reward_items WHERE reward_id=p_reward_id;
  IF COALESCE(v_customer_points,0) < v_points_cost THEN RAISE EXCEPTION 'Customer does not have enough points'; END IF;
  IF COALESCE(v_stock,0) < p_quantity THEN RAISE EXCEPTION 'Reward stock insufficient'; END IF;
  UPDATE public.customers SET total_points=total_points-v_points_cost WHERE id=p_customer_id;
  UPDATE public.rewards SET stock_quantity=stock_quantity-p_quantity WHERE id=p_reward_id;
  INSERT INTO public.point_exchanges(customer_id,reward_id,points_used,quantity,total_points_cost,status,processed_by)
  VALUES(p_customer_id,p_reward_id,v_points_cost,p_quantity,v_points_cost,'completed',auth.uid()) RETURNING * INTO v_exchange;
  INSERT INTO public.point_transactions(customer_id,reward_id,points_change,description)
  VALUES(p_customer_id,p_reward_id,-v_points_cost,'Penukaran reward');
  RETURN v_exchange;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_stock_movement(p_product_id uuid,p_type text,p_qty numeric,p_ref_table text,p_ref_id uuid,p_notes text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  INSERT INTO public.stock_movements(product_id,movement_type,quantity,reference_table,reference_id,notes,created_by)
  VALUES(p_product_id,p_type,p_qty,p_ref_table,p_ref_id,p_notes,auth.uid());
END;
$$;

DROP POLICY IF EXISTS "Store staff can view stock adjustments" ON public.stock_adjustments;
CREATE POLICY "Authorized staff can view stock adjustments" ON public.stock_adjustments
FOR SELECT TO authenticated USING (public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can view opname items" ON public.stock_opname_items;
CREATE POLICY "Authorized staff can view opname items" ON public.stock_opname_items
FOR SELECT TO authenticated USING (public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can view opname sessions" ON public.stock_opname_sessions;
CREATE POLICY "Authorized staff can view opname sessions" ON public.stock_opname_sessions
FOR SELECT TO authenticated USING (public.get_user_role(auth.uid()) IN ('admin','manager','staff'));

DROP POLICY IF EXISTS "Staff can manage point transactions" ON public.point_transactions;
DROP POLICY IF EXISTS "Staff or owner can view point transactions" ON public.point_transactions;
CREATE POLICY "Staff or owner can view point transactions" ON public.point_transactions
FOR SELECT TO authenticated USING (
  public.get_user_role(auth.uid()) IN ('admin','manager','staff','cashier')
  OR public.customer_owns_transaction(customer_id)
);

DROP POLICY IF EXISTS "Customers can create their own orders" ON public.orders;
CREATE POLICY "Customers can create their own orders" ON public.orders
FOR INSERT TO authenticated WITH CHECK (
  public.get_user_role(auth.uid()) IN ('admin','manager')
  OR (public.get_user_role(auth.uid())='buyer' AND customer_id IS NOT NULL AND public.customer_owns_transaction(customer_id))
);
DROP POLICY IF EXISTS "Authenticated can insert order items" ON public.order_items;
CREATE POLICY "Authenticated can insert order items" ON public.order_items
FOR INSERT TO authenticated WITH CHECK (EXISTS (
  SELECT 1 FROM public.orders o WHERE o.id=order_items.order_id AND (
    public.get_user_role(auth.uid()) IN ('admin','manager')
    OR (public.get_user_role(auth.uid())='buyer' AND o.customer_id IS NOT NULL AND public.customer_owns_transaction(o.customer_id))
  )
));
DROP POLICY IF EXISTS "Staff can update order items" ON public.order_items;
CREATE POLICY "Staff can update order items" ON public.order_items
FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('admin','manager'))
WITH CHECK (public.get_user_role(auth.uid()) IN ('admin','manager'));

REVOKE UPDATE ON public.customers FROM anon, authenticated;
GRANT UPDATE(name,phone,email,address,date_of_birth) ON public.customers TO authenticated;
REVOKE INSERT ON public.customers FROM anon, authenticated;
GRANT INSERT(name,email,phone,address,date_of_birth) ON public.customers TO authenticated;

REVOKE ALL ON FUNCTION public.approve_reward_redemption(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_reward_redemption(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION public.reject_reward_redemption(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_reward_redemption(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_duplicate_order_transactions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_duplicate_order_transactions() TO authenticated;
REVOKE ALL ON FUNCTION public.get_audit_summary(timestamptz,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_audit_summary(timestamptz,timestamptz) TO authenticated;
REVOKE ALL ON FUNCTION public.check_user_permission(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_user_permission(uuid,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_user_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated, anon;
REVOKE ALL ON FUNCTION public.customer_owns_transaction(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_owns_transaction(uuid) TO authenticated, anon;
REVOKE ALL ON FUNCTION public.get_or_create_customer_for_current_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_customer_for_current_user() TO authenticated;
REVOKE ALL ON FUNCTION public.can_manage_opname_lock(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_opname_lock(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.log_stock_movement(uuid,text,numeric,text,uuid,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_order_loyalty_on_delivered() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_pos_transaction_loyalty(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_pos_transaction_loyalty(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.process_point_exchange(uuid,uuid,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_point_exchange(uuid,uuid,integer) TO authenticated;