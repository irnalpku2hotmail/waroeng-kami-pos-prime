export const canManagePricingAndPromotions = (role?: string | null): boolean =>
  role === 'admin' || role === 'manager';