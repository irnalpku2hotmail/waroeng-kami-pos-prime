DROP POLICY IF EXISTS "Staff can delete frontend assets" ON storage.objects;
CREATE POLICY "Staff can delete frontend assets" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='frontend-assets' AND public.get_user_role(auth.uid()) IN ('admin','manager'));
DROP POLICY IF EXISTS "Staff can delete product images" ON storage.objects;
CREATE POLICY "Staff can delete product images" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='product-images' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can update frontend assets" ON storage.objects;
CREATE POLICY "Staff can update frontend assets" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id='frontend-assets' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can update product images" ON storage.objects;
CREATE POLICY "Staff can update product images" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id='product-images' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can upload expense receipts" ON storage.objects;
CREATE POLICY "Staff can upload expense receipts" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='expense-receipts' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can upload frontend assets" ON storage.objects;
CREATE POLICY "Staff can upload frontend assets" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='frontend-assets' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can upload member cards" ON storage.objects;
CREATE POLICY "Staff can upload member cards" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='member-cards' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff','cashier'));
DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Staff can upload product images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='product-images' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can upload reward images" ON storage.objects;
CREATE POLICY "Staff can upload reward images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='reward-images' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can view expense receipts" ON storage.objects;
CREATE POLICY "Staff can view expense receipts" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='expense-receipts' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff'));
DROP POLICY IF EXISTS "Staff can view member cards" ON storage.objects;
CREATE POLICY "Staff can view member cards" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='member-cards' AND public.get_user_role(auth.uid()) IN ('admin','manager','staff','cashier'));
DROP POLICY IF EXISTS "Users can delete their expense receipts" ON storage.objects;
CREATE POLICY "Users can delete their expense receipts" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='expense-receipts' AND (auth.uid())::text=(storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users can upload expense receipts" ON storage.objects;
CREATE POLICY "Users can upload expense receipts" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='expense-receipts' AND (auth.uid())::text=(storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users can view their expense receipts" ON storage.objects;
CREATE POLICY "Users can view their expense receipts" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='expense-receipts' AND (auth.uid())::text=(storage.foldername(name))[1]);
REVOKE ALL ON FUNCTION public.get_user_role(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.customer_owns_transaction(uuid) FROM anon;