import { escapeHtml } from '../htmlEscaping';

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

function equal(actual: string, expected: string, message: string) {
  if (actual !== expected) throw new Error(`${message}; expected ${expected}, got ${actual}`);
}

test('escapes HTML and script payloads into inert text', () => {
  equal(
    escapeHtml(`<script>alert('x')</script> & "quoted"`),
    '&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; &quot;quoted&quot;',
    'user-controlled text must not create markup',
  );
});

test('preserves ordinary receipt text and safely handles nullish values', () => {
  equal(escapeHtml('Nama Produk 500g'), 'Nama Produk 500g', 'ordinary text stays readable');
  equal(escapeHtml(null), '', 'null becomes an empty string');
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);