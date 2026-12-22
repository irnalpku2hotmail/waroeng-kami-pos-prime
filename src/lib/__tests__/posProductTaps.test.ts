import { isIntentionalMobileTap, registerMobileProductTap } from '../posProductTaps';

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

test('one short tap does not add; a second tap on the same product within 350ms does', () => {
  const firstTap = registerMobileProductTap(null, 'product-1', 1000);
  equal(firstTap.shouldAdd, false, 'first tap is only recorded');

  const secondTap = registerMobileProductTap(firstTap.nextTap, 'product-1', 1350);
  equal(secondTap.shouldAdd, true, 'second tap adds the product');
  equal(secondTap.nextTap, null, 'successful double tap resets the pending tap');
});

test('a different product or a late second tap does not add anything', () => {
  const firstTap = registerMobileProductTap(null, 'product-1', 1000);
  equal(registerMobileProductTap(firstTap.nextTap, 'product-2', 1200).shouldAdd, false, 'another product starts a new pair');
  equal(registerMobileProductTap(firstTap.nextTap, 'product-1', 1351).shouldAdd, false, 'a tap after the double-tap window starts a new pair');
});

test('scroll movement and long presses are not treated as mobile taps', () => {
  equal(isIntentionalMobileTap(10, 10, 10, 21, 100), false, 'movement over 10px is scroll, not a tap');
  equal(isIntentionalMobileTap(10, 10, 13, 12, 501), false, 'a press longer than 500ms is not a tap');
  equal(isIntentionalMobileTap(10, 10, 15, 15, 200), true, 'a short tap with minimal movement is accepted');
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);