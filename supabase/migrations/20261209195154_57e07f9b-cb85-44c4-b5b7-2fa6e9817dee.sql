CREATE OR REPLACE FUNCTION public.update_stock_on_order_delivery()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'delivered' AND (OLD.status IS NULL OR OLD.status != 'delivered') THEN
    UPDATE public.products AS p
    SET current_stock = p.current_stock - oi.quantity
    FROM public.order_items AS oi
    WHERE oi.order_id = NEW.id AND p.id = oi.product_id;
  ELSIF OLD.status = 'delivered' AND NEW.status != 'delivered' THEN
    UPDATE public.products AS p
    SET current_stock = p.current_stock + oi.quantity
    FROM public.order_items AS oi
    WHERE oi.order_id = NEW.id AND p.id = oi.product_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_stock_on_purchase()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  base_unit_id uuid;
  converted_quantity numeric;
  conversion_factor numeric;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT unit_id INTO base_unit_id FROM public.products WHERE id = NEW.product_id;
    IF NEW.purchase_unit_id IS NOT NULL AND NEW.purchase_unit_id != base_unit_id THEN
      SELECT public.get_unit_conversion_factor(NEW.product_id, NEW.purchase_unit_id, base_unit_id) INTO conversion_factor;
      converted_quantity := NEW.quantity * COALESCE(conversion_factor, 1);
    ELSE
      converted_quantity := NEW.quantity;
    END IF;
    UPDATE public.products SET current_stock = current_stock + converted_quantity WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    SELECT unit_id INTO base_unit_id FROM public.products WHERE id = NEW.product_id;
    IF OLD.purchase_unit_id IS NOT NULL AND OLD.purchase_unit_id != base_unit_id THEN
      SELECT public.get_unit_conversion_factor(OLD.product_id, OLD.purchase_unit_id, base_unit_id) INTO conversion_factor;
      converted_quantity := OLD.quantity * COALESCE(conversion_factor, 1);
    ELSE
      converted_quantity := OLD.quantity;
    END IF;
    UPDATE public.products SET current_stock = current_stock - converted_quantity WHERE id = OLD.product_id;
    IF NEW.purchase_unit_id IS NOT NULL AND NEW.purchase_unit_id != base_unit_id THEN
      SELECT public.get_unit_conversion_factor(NEW.product_id, NEW.purchase_unit_id, base_unit_id) INTO conversion_factor;
      converted_quantity := NEW.quantity * COALESCE(conversion_factor, 1);
    ELSE
      converted_quantity := NEW.quantity;
    END IF;
    UPDATE public.products SET current_stock = current_stock + converted_quantity WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT unit_id INTO base_unit_id FROM public.products WHERE id = OLD.product_id;
    IF OLD.purchase_unit_id IS NOT NULL AND OLD.purchase_unit_id != base_unit_id THEN
      SELECT public.get_unit_conversion_factor(OLD.product_id, OLD.purchase_unit_id, base_unit_id) INTO conversion_factor;
      converted_quantity := OLD.quantity * COALESCE(conversion_factor, 1);
    ELSE
      converted_quantity := OLD.quantity;
    END IF;
    UPDATE public.products SET current_stock = current_stock - converted_quantity WHERE id = OLD.product_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_purchase_payment_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  total_paid numeric;
  purchase_total numeric;
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    SELECT total_amount INTO purchase_total FROM public.purchases WHERE id = NEW.purchase_id;
    SELECT COALESCE(SUM(payment_amount), 0) INTO total_paid FROM public.purchase_payments WHERE purchase_id = NEW.purchase_id;
    UPDATE public.purchases
    SET payment_status = CASE
      WHEN total_paid >= purchase_total THEN 'paid'
      WHEN total_paid > 0 THEN 'partial'
      ELSE 'unpaid'
    END
    WHERE id = NEW.purchase_id;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    SELECT total_amount INTO purchase_total FROM public.purchases WHERE id = OLD.purchase_id;
    SELECT COALESCE(SUM(payment_amount), 0) INTO total_paid
    FROM public.purchase_payments
    WHERE purchase_id = OLD.purchase_id AND id != OLD.id;
    UPDATE public.purchases
    SET payment_status = CASE
      WHEN total_paid >= purchase_total THEN 'paid'
      WHEN total_paid > 0 THEN 'partial'
      ELSE 'unpaid'
    END
    WHERE id = OLD.purchase_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_stock_on_return_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'success' THEN
      UPDATE public.products AS p
      SET current_stock = p.current_stock - ri.quantity
      FROM public.return_items AS ri
      WHERE ri.return_id = NEW.id AND p.id = ri.product_id;
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'success' AND NEW.status = 'process' THEN
      UPDATE public.products AS p
      SET current_stock = p.current_stock + ri.quantity
      FROM public.return_items AS ri
      WHERE ri.return_id = NEW.id AND p.id = ri.product_id;
    ELSIF OLD.status = 'process' AND NEW.status = 'success' THEN
      UPDATE public.products AS p
      SET current_stock = p.current_stock - ri.quantity
      FROM public.return_items AS ri
      WHERE ri.return_id = NEW.id AND p.id = ri.product_id;
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'success' THEN
      UPDATE public.products AS p
      SET current_stock = p.current_stock + ri.quantity
      FROM public.return_items AS ri
      WHERE ri.return_id = OLD.id AND p.id = ri.product_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_stock_on_sale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.products SET current_stock = current_stock - NEW.quantity WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE public.products SET current_stock = current_stock + OLD.quantity - NEW.quantity WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.products SET current_stock = current_stock + OLD.quantity WHERE id = OLD.product_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_user_permission(user_id uuid, resource_name text, permission_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  user_role_val public.user_role;
  has_permission boolean := false;
BEGIN
  SELECT role INTO user_role_val FROM public.profiles WHERE id = user_id;
  SELECT CASE permission_type
    WHEN 'create' THEN can_create
    WHEN 'read' THEN can_read
    WHEN 'update' THEN can_update
    WHEN 'delete' THEN can_delete
    ELSE false
  END
  INTO has_permission
  FROM public.role_permissions
  WHERE role = user_role_val AND resource = resource_name;
  RETURN COALESCE(has_permission, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_referral_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  referrer_user_id uuid;
  ref_code text;
BEGIN
  ref_code := NEW.raw_user_meta_data->>'referral_code';
  IF ref_code IS NOT NULL THEN
    SELECT user_id INTO referrer_user_id
    FROM public.referral_codes
    WHERE code = ref_code AND is_active = true;
    IF referrer_user_id IS NOT NULL THEN
      INSERT INTO public.referral_history (referrer_id, referred_user_id, referral_code, points_awarded)
      VALUES (referrer_user_id, NEW.id, ref_code, 10);
      UPDATE public.referral_codes
      SET points_earned = points_earned + 10,
          total_referrals = total_referrals + 1,
          updated_at = now()
      WHERE user_id = referrer_user_id AND code = ref_code;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Everyone can view products" ON public.products;
CREATE POLICY "Public can view active products and staff can view all"
ON public.products FOR SELECT TO anon, authenticated
USING (is_active = true OR public.is_staff_user());

DROP POLICY IF EXISTS "Everyone can view categories" ON public.categories;
CREATE POLICY "Public can view active categories and staff can view all"
ON public.categories FOR SELECT TO anon, authenticated
USING (is_active = true OR public.is_staff_user());

DROP POLICY IF EXISTS "Everyone can view active bundles" ON public.bundles;
CREATE POLICY "Public can view active bundles and staff can view all"
ON public.bundles FOR SELECT TO anon, authenticated
USING (status = 'active' OR public.is_staff_user());

DROP POLICY IF EXISTS "Everyone can view bundle items" ON public.bundle_items;
CREATE POLICY "Public can view items in active bundles"
ON public.bundle_items FOR SELECT TO anon, authenticated
USING (
  public.is_staff_user()
  OR (
    EXISTS (SELECT 1 FROM public.bundles b WHERE b.id = bundle_items.bundle_id AND b.status = 'active')
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = bundle_items.product_id AND p.is_active = true)
  )
);

DROP POLICY IF EXISTS "Enable read access for all users" ON public.price_variants;
CREATE POLICY "Public can view active price variants"
ON public.price_variants FOR SELECT TO anon, authenticated
USING (COALESCE(is_active, false) = true OR public.is_staff_user());

DROP POLICY IF EXISTS "Enable read access for all users" ON public.unit_conversions;
CREATE POLICY "Staff can view unit conversions"
ON public.unit_conversions FOR SELECT TO authenticated
USING (public.is_staff_user());

DROP POLICY IF EXISTS "Enable read access for all users" ON public.reward_items;
CREATE POLICY "Signed-in users can view active reward items"
ON public.reward_items FOR SELECT TO authenticated
USING (
  public.is_staff_user()
  OR EXISTS (SELECT 1 FROM public.rewards r WHERE r.id = reward_items.reward_id AND r.is_active = true)
);

DROP POLICY IF EXISTS "Users can view all reviews" ON public.product_reviews;
CREATE POLICY "Public can view reviews for active products"
ON public.product_reviews FOR SELECT TO anon, authenticated
USING (
  public.is_staff_user()
  OR EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_reviews.product_id AND p.is_active = true)
);

DROP POLICY IF EXISTS "Enable read access for all users" ON public.flash_sales;
CREATE POLICY "Public can view current active flash sales"
ON public.flash_sales FOR SELECT TO anon, authenticated
USING (
  public.is_staff_user()
  OR (is_active = true AND start_date <= now() AND end_date >= now())
);

DROP POLICY IF EXISTS "Enable read access for all users" ON public.flash_sale_items;
CREATE POLICY "Public can view items in current active flash sales"
ON public.flash_sale_items FOR SELECT TO anon, authenticated
USING (
  public.is_staff_user()
  OR EXISTS (
    SELECT 1
    FROM public.flash_sales fs
    JOIN public.products p ON p.id = flash_sale_items.product_id
    WHERE fs.id = flash_sale_items.flash_sale_id
      AND fs.is_active = true
      AND fs.start_date <= now()
      AND fs.end_date >= now()
      AND p.is_active = true
  )
);

DROP POLICY IF EXISTS "Everyone can view units" ON public.units;
CREATE POLICY "Signed-in users can view units used by active products"
ON public.units FOR SELECT TO authenticated
USING (
  public.is_staff_user()
  OR EXISTS (SELECT 1 FROM public.products p WHERE p.unit_id = units.id AND p.is_active = true)
);

DROP POLICY IF EXISTS "Everyone can view rewards" ON public.rewards;
CREATE POLICY "Signed-in users can view active rewards"
ON public.rewards FOR SELECT TO authenticated
USING (is_active = true OR public.is_staff_user());