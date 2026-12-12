CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS public.user_role
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE caller_role public.user_role; target_role public.user_role;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  SELECT role INTO caller_role FROM public.profiles WHERE id=auth.uid();
  IF user_id IS DISTINCT FROM auth.uid()
     AND (caller_role IS NULL OR caller_role NOT IN ('admin','manager')) THEN
    RETURN NULL;
  END IF;
  SELECT role INTO target_role FROM public.profiles WHERE id=user_id;
  RETURN target_role;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_user_permission(user_id uuid, resource_name text, permission_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE caller_role public.user_role; target_role public.user_role; has_permission boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT role INTO caller_role FROM public.profiles WHERE id=auth.uid();
  IF user_id IS DISTINCT FROM auth.uid()
     AND (caller_role IS NULL OR caller_role NOT IN ('admin','manager')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT role INTO target_role FROM public.profiles WHERE id=user_id;
  SELECT CASE permission_type
    WHEN 'create' THEN can_create WHEN 'read' THEN can_read
    WHEN 'update' THEN can_update WHEN 'delete' THEN can_delete ELSE false
  END INTO has_permission FROM public.role_permissions
  WHERE role=target_role AND resource=resource_name;
  RETURN COALESCE(has_permission,false);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_duplicate_order_transactions()
RETURNS TABLE(order_id uuid, customer_id uuid, transaction_count bigint, transaction_ids uuid[], total_amounts numeric[])
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR COALESCE(public.get_user_role(auth.uid()) IN ('admin','manager'),false) IS NOT TRUE THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  RETURN QUERY
  SELECT t.order_id,(array_agg(t.customer_id))[1],COUNT(*),array_agg(t.id),array_agg(t.total_amount)
  FROM public.transactions t WHERE t.order_id IS NOT NULL GROUP BY t.order_id HAVING COUNT(*)>1;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_audit_summary(p_from timestamptz,p_to timestamptz)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR COALESCE(public.get_user_role(auth.uid()) IN ('admin','manager'),false) IS NOT TRUE THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  SELECT jsonb_build_object(
    'tx_count',(SELECT count(*) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to),
    'tx_revenue',(SELECT coalesce(sum(total_amount),0) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to),
    'pos_count',(SELECT count(*) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to AND coalesce(source,'POS')<>'FRONTEND_ORDER'),
    'order_count',(SELECT count(*) FROM public.transactions WHERE created_at BETWEEN p_from AND p_to AND source='FRONTEND_ORDER'),
    'items_count',(SELECT count(*) FROM public.transaction_items WHERE created_at BETWEEN p_from AND p_to),
    'points_sum',(SELECT coalesce(sum(points_change),0) FROM public.point_transactions WHERE created_at BETWEEN p_from AND p_to),
    'points_entries',(SELECT count(*) FROM public.point_transactions WHERE created_at BETWEEN p_from AND p_to),
    'duplicates',coalesce((SELECT jsonb_agg(jsonb_build_object('order_id',order_id,'count',c)) FROM (
      SELECT order_id,count(*) AS c FROM public.transactions WHERE order_id IS NOT NULL AND created_at BETWEEN p_from AND p_to
      GROUP BY order_id HAVING count(*)>1 ORDER BY 2 DESC LIMIT 50
    ) d),'[]'::jsonb),
    'stock_variance',coalesce((SELECT jsonb_agg(jsonb_build_object('product_id',product_id,'net',net)) FROM (
      SELECT product_id,sum(quantity) AS net FROM public.stock_movements WHERE created_at BETWEEN p_from AND p_to
      GROUP BY product_id ORDER BY abs(sum(quantity)) DESC LIMIT 15
    ) sv),'[]'::jsonb)
  ) INTO v_result;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_reward_redemption(p_request_id uuid,p_review_notes text DEFAULT NULL)
RETURNS public.reward_redemption_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_req public.reward_redemption_requests; v_customer_points integer; v_reward_stock integer; v_user_role public.user_role;
BEGIN
  SELECT role INTO v_user_role FROM public.profiles WHERE id=auth.uid();
  IF auth.uid() IS NULL OR v_user_role IS NULL OR v_user_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to approve redemptions';
  END IF;
  SELECT * INTO v_req FROM public.reward_redemption_requests WHERE id=p_request_id FOR UPDATE;
  IF v_req.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF v_req.status<>'pending' THEN RAISE EXCEPTION 'Request already %',v_req.status; END IF;
  SELECT total_points INTO v_customer_points FROM public.customers WHERE id=v_req.customer_id FOR UPDATE;
  IF COALESCE(v_customer_points,0)<v_req.points_used THEN RAISE EXCEPTION 'Customer does not have enough points'; END IF;
  SELECT stock_quantity INTO v_reward_stock FROM public.rewards WHERE id=v_req.reward_id FOR UPDATE;
  IF COALESCE(v_reward_stock,0)<v_req.quantity THEN RAISE EXCEPTION 'Reward stock insufficient'; END IF;
  UPDATE public.customers SET total_points=total_points-v_req.points_used WHERE id=v_req.customer_id;
  UPDATE public.rewards SET stock_quantity=stock_quantity-v_req.quantity WHERE id=v_req.reward_id;
  INSERT INTO public.point_transactions(customer_id,reward_id,points_change,description)
  VALUES(v_req.customer_id,v_req.reward_id,-v_req.points_used,'Penukaran reward (approved)');
  INSERT INTO public.point_exchanges(customer_id,reward_id,points_used,quantity,total_points_cost,status,processed_by,notes)
  VALUES(v_req.customer_id,v_req.reward_id,v_req.points_used,v_req.quantity,v_req.points_used,'completed',auth.uid(),p_review_notes);
  UPDATE public.reward_redemption_requests SET status='approved',reviewed_at=now(),reviewed_by=auth.uid(),review_notes=p_review_notes
  WHERE id=p_request_id RETURNING * INTO v_req;
  RETURN v_req;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_reward_redemption(p_request_id uuid,p_review_notes text DEFAULT NULL)
RETURNS public.reward_redemption_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_req public.reward_redemption_requests; v_user_role public.user_role;
BEGIN
  SELECT role INTO v_user_role FROM public.profiles WHERE id=auth.uid();
  IF auth.uid() IS NULL OR v_user_role IS NULL OR v_user_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to reject redemptions';
  END IF;
  SELECT * INTO v_req FROM public.reward_redemption_requests WHERE id=p_request_id FOR UPDATE;
  IF v_req.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF v_req.status<>'pending' THEN RAISE EXCEPTION 'Request already %',v_req.status; END IF;
  UPDATE public.reward_redemption_requests SET status='rejected',reviewed_at=now(),reviewed_by=auth.uid(),review_notes=p_review_notes
  WHERE id=p_request_id RETURNING * INTO v_req;
  RETURN v_req;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_pos_loyalty_award_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_tx public.transactions; v_role public.user_role; v_points integer;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id=auth.uid();
  IF v_role IS NULL THEN SELECT role INTO v_role FROM public.profiles WHERE id=NEW.requested_by; END IF;
  IF v_role IS NULL OR v_role NOT IN ('admin','manager','staff','cashier') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF NEW.requested_by IS DISTINCT FROM auth.uid() AND v_role NOT IN ('admin','manager') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  SELECT * INTO v_tx FROM public.transactions WHERE id=NEW.transaction_id FOR UPDATE;
  IF v_tx.id IS NULL THEN RAISE EXCEPTION 'Transaction not found'; END IF;
  IF v_tx.cashier_id IS DISTINCT FROM NEW.requested_by AND v_role NOT IN ('admin','manager') THEN RAISE EXCEPTION 'Not authorized for this transaction'; END IF;
  IF v_tx.customer_id IS NULL THEN
    UPDATE public.transactions SET points_earned=0 WHERE id=NEW.transaction_id;
    NEW.points_awarded:=0; RETURN NEW;
  END IF;
  IF EXISTS(SELECT 1 FROM public.point_transactions WHERE transaction_id=NEW.transaction_id) THEN RAISE EXCEPTION 'Loyalty points were already applied'; END IF;
  SELECT COALESCE(SUM(COALESCE(p.loyalty_points,0)*ti.quantity),0)::integer INTO v_points
  FROM public.transaction_items ti JOIN public.products p ON p.id=ti.product_id WHERE ti.transaction_id=NEW.transaction_id;
  UPDATE public.transactions SET points_earned=v_points WHERE id=NEW.transaction_id;
  IF v_points>0 THEN
    UPDATE public.customers SET total_points=COALESCE(total_points,0)+v_points,total_spent=COALESCE(total_spent,0)+COALESCE(v_tx.total_amount,0)
    WHERE id=v_tx.customer_id;
    INSERT INTO public.point_transactions(customer_id,transaction_id,points_change,description)
    VALUES(v_tx.customer_id,NEW.transaction_id,v_points,'Pembelian '||v_tx.transaction_number);
  END IF;
  NEW.points_awarded:=v_points; RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_point_exchange_action_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_role public.user_role; v_customer_points integer; v_stock integer; v_points_cost integer; v_exchange_id uuid;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id=NEW.requested_by;
  IF NEW.requested_by IS DISTINCT FROM auth.uid() OR v_role IS NULL OR v_role NOT IN ('admin','manager','staff','cashier') THEN
    RAISE EXCEPTION 'Not authorized to process exchanges';
  END IF;
  SELECT total_points INTO v_customer_points FROM public.customers WHERE id=NEW.customer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
  SELECT stock_quantity INTO v_stock FROM public.rewards WHERE id=NEW.reward_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward unavailable'; END IF;
  SELECT COALESCE(SUM(points_required),0)*NEW.quantity INTO v_points_cost FROM public.reward_items WHERE reward_id=NEW.reward_id;
  IF COALESCE(v_customer_points,0)<v_points_cost THEN RAISE EXCEPTION 'Customer does not have enough points'; END IF;
  IF COALESCE(v_stock,0)<NEW.quantity THEN RAISE EXCEPTION 'Reward stock insufficient'; END IF;
  UPDATE public.customers SET total_points=total_points-v_points_cost WHERE id=NEW.customer_id;
  UPDATE public.rewards SET stock_quantity=stock_quantity-NEW.quantity WHERE id=NEW.reward_id;
  INSERT INTO public.point_exchanges(customer_id,reward_id,points_used,quantity,total_points_cost,status,processed_by)
  VALUES(NEW.customer_id,NEW.reward_id,v_points_cost,NEW.quantity,v_points_cost,'completed',NEW.requested_by) RETURNING id INTO v_exchange_id;
  INSERT INTO public.point_transactions(customer_id,reward_id,points_change,description)
  VALUES(NEW.customer_id,NEW.reward_id,-v_points_cost,'Penukaran reward');
  NEW.exchange_id:=v_exchange_id; RETURN NEW;
END;
$$;