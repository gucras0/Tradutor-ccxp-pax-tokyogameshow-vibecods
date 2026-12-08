// Axe de verdade (Playwright + @axe-core/playwright), quando instalado:
//   npm i -D playwright @axe-core/playwright && npx playwright install chromium
//   node tests/axe-playwright.mjs [url]
// Sem as dependências, sai 2 dizendo o que falta — não finge que rodou.
const url = process.argv[2] || 'http://127.0.0.1:8000/';
let chromium, AxeBuilder;
try {
  ({ chromium } = await import('playwright'));
  ({ default: AxeBuilder } = await import('@axe-core/playwright'));
} catch {
  console.error('axe-playwright: faltam playwright/@axe-core/playwright (npm i -D). Não rodou.');
  process.exit(2);
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
await page.goto(url, { waitUntil: 'networkidle' });
const { violations } = await new AxeBuilder({ page }).analyze();
await browser.close();
for (const v of violations) console.error(v.id, v.impact, v.help, v.nodes.length + ' nó(s)');
console.log(violations.length ? `axe: ${violations.length} violação(ões)` : 'axe: zero violação');
process.exit(violations.length ? 1 : 0);
