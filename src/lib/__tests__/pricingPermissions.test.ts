import { canManagePricingAndPromotions } from '../pricingPermissions';

let passed = 0;
let failed = 0;

function test(name: string, run: () => void) {
  try {
    run();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`✗ ${name}: ${(error as Error).message}`);
  }
}

function equal(actual: unknown, expected: unknown, message: string) {
  if (actual !== expected) throw new Error(`${message}; expected ${String(expected)}, got ${String(actual)}`);
}

test('only admins and managers can change product pricing and promotions', () => {
  equal(canManagePricingAndPromotions('admin'), true, 'admin can manage prices and promotions');
  equal(canManagePricingAndPromotions('manager'), true, 'manager can manage prices and promotions');
  equal(canManagePricingAndPromotions('staff'), false, 'staff cannot manage prices and promotions');
  equal(canManagePricingAndPromotions('cashier'), false, 'cashier cannot manage prices and promotions');
  equal(canManagePricingAndPromotions('buyer'), false, 'buyer cannot manage prices and promotions');
  equal(canManagePricingAndPromotions(null), false, 'missing profile role cannot manage prices and promotions');
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);