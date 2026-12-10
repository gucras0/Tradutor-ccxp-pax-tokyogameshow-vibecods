// 1.1.118: Gustavo pediu citar OpenAI nos créditos. Crédito vive no
// site/docs — nunca nas páginas do PDF traduzido (marca d'água fora, 1.1.110).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const app = readFileSync('assets/app.js','utf8');
assert.ok(app.includes("ChatGPT, OpenAI e DeepSeek"), 'rodapé do site sem OpenAI');
for (const f of ['README.md','README.en.md','docs/especificacao.md']) {
  assert.ok(readFileSync(f,'utf8').includes('OpenAI'), f+' sem OpenAI nos créditos');
}
assert.ok(readFileSync('README.md','utf8').includes('- ChatGPT (OpenAI)'), 'agradecimentos sem ChatGPT (OpenAI)');
for (const f of readdirSync('assets/i18n').filter(f=>f.endsWith('.json'))) {
  const j = JSON.parse(readFileSync('assets/i18n/'+f,'utf8'));
  if (j.madeBy) assert.ok(j.madeBy.includes('OpenAI'), f+' madeBy sem OpenAI: '+j.madeBy);
}
const api = readFileSync('assets/api.js','utf8');
assert.ok(api.includes("export const CREDIT_FOOTER = '';"), 'CREDIT_FOOTER do PDF não está vazio');
assert.ok(api.includes("creditFooterMode: 'none'"), 'PDF sem creditFooterMode none');
console.log('créditos OpenAI no site/docs, PDF sem crédito: ok');
