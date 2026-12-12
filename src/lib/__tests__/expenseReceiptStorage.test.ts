import { getExpenseReceiptPath } from '../expenseReceiptPaths';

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

const projectUrl = 'https://project-id.supabase.co';

test('accepts stored paths and legacy public URLs from this project', () => {
  equal(getExpenseReceiptPath('user-id/receipt.pdf', projectUrl), 'user-id/receipt.pdf', 'stored path is accepted');
  equal(
    getExpenseReceiptPath(`${projectUrl}/storage/v1/object/public/expense-receipts/user-id/receipt%20one.pdf`, projectUrl),
    'user-id/receipt one.pdf',
    'legacy public URLs resolve to private object paths',
  );
});

test('rejects external URLs, traversal paths, and malformed references', () => {
  equal(getExpenseReceiptPath('https://other.example/expense-receipts/private.pdf', projectUrl), null, 'external URL is rejected');
  equal(getExpenseReceiptPath('../private.pdf', projectUrl), null, 'path traversal is rejected');
  equal(getExpenseReceiptPath('/rooted.pdf', projectUrl), null, 'absolute object path is rejected');
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);