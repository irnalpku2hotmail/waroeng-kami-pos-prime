CREATE INDEX IF NOT EXISTS idx_point_exchange_action_requests_customer_id ON public.point_exchange_action_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_point_exchange_action_requests_exchange_id ON public.point_exchange_action_requests(exchange_id);
CREATE INDEX IF NOT EXISTS idx_point_exchange_action_requests_requested_by ON public.point_exchange_action_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_point_exchange_action_requests_reward_id ON public.point_exchange_action_requests(reward_id);
CREATE INDEX IF NOT EXISTS idx_pos_loyalty_award_requests_requested_by ON public.pos_loyalty_award_requests(requested_by);

DROP POLICY IF EXISTS "Staff can view their point exchange result" ON public.point_exchange_action_requests;
CREATE POLICY "Staff can view their point exchange result" ON public.point_exchange_action_requests
FOR SELECT TO authenticated USING (requested_by = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Authorized staff can request point exchanges" ON public.point_exchange_action_requests;
CREATE POLICY "Authorized staff can request point exchanges" ON public.point_exchange_action_requests
FOR INSERT TO authenticated WITH CHECK (
  requested_by = (SELECT auth.uid())
  AND quantity BETWEEN 1 AND 100
  AND public.get_user_role((SELECT auth.uid())) IN ('admin','manager','staff','cashier')
);
DROP POLICY IF EXISTS "Cashiers can request points for their transaction" ON public.pos_loyalty_award_requests;
CREATE POLICY "Cashiers can request points for their transaction" ON public.pos_loyalty_award_requests
FOR INSERT TO authenticated WITH CHECK (
  requested_by = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.transactions t WHERE t.id = transaction_id
      AND (t.cashier_id = (SELECT auth.uid()) OR public.get_user_role((SELECT auth.uid())) IN ('admin','manager'))
  )
);