DROP POLICY IF EXISTS "Admins and managers can insert flash sales" ON public.flash_sales;
CREATE POLICY "Admins and managers can insert flash sales"
  ON public.flash_sales FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]));

DROP POLICY IF EXISTS "Admins and managers can update flash sales" ON public.flash_sales;
CREATE POLICY "Admins and managers can update flash sales"
  ON public.flash_sales FOR UPDATE TO authenticated
  USING (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]))
  WITH CHECK (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]));

DROP POLICY IF EXISTS "Admins and managers can insert flash sale items" ON public.flash_sale_items;
CREATE POLICY "Admins and managers can insert flash sale items"
  ON public.flash_sale_items FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]));

DROP POLICY IF EXISTS "Admins and managers can update flash sale items" ON public.flash_sale_items;
CREATE POLICY "Admins and managers can update flash sale items"
  ON public.flash_sale_items FOR UPDATE TO authenticated
  USING (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]))
  WITH CHECK (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]));

DROP POLICY IF EXISTS "Admins and managers can insert price variants" ON public.price_variants;
CREATE POLICY "Admins and managers can insert price variants"
  ON public.price_variants FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]));

DROP POLICY IF EXISTS "Admins and managers can update price variants" ON public.price_variants;
CREATE POLICY "Admins and managers can update price variants"
  ON public.price_variants FOR UPDATE TO authenticated
  USING (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]))
  WITH CHECK (public.get_user_role((SELECT auth.uid())) = ANY (ARRAY['admin'::public.user_role, 'manager'::public.user_role]));