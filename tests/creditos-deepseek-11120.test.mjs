// 1.1.120: Gustavo pediu adicionar a DeepSeek nos créditos também.
// Crédito vive no site/docs — nunca nas páginas do PDF traduzido
// (marca d'água fora, 1.1.110; mesmo desenho dos créditos OpenAI 1.1.116).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const app = readFileSync('assets/app.js','utf8');
assert.ok(app.includes("ChatGPT, OpenAI e DeepSeek"), 'rodapé do site sem DeepSeek');
assert.ok(readFileSync('assets/relatorio.js','utf8').includes('OpenAI e DeepSeek'), 'relatório visual sem DeepSeek');
for (const f of ['README.md','README.en.md','docs/especificacao.md']) {
  assert.ok(readFileSync(f,'utf8').includes('DeepSeek'), f+' sem DeepSeek nos créditos');
}
for (const f of ['README.md','README.en.md']) {
  assert.ok(readFileSync(f,'utf8').includes('- DeepSeek\n'), f+' agradecimentos sem DeepSeek');
}
for (const f of readdirSync('assets/i18n').filter(f=>f.endsWith('.json'))) {
  const j = JSON.parse(readFileSync('assets/i18n/'+f,'utf8'));
  if (j.madeBy) {
    assert.equal(j.madeBy.split('DeepSeek').length - 1, 1, f+' madeBy DeepSeek != 1 vez: '+j.madeBy);
  }
}
const api = readFileSync('assets/api.js','utf8');
assert.ok(api.includes("export const CREDIT_FOOTER = '';"), 'CREDIT_FOOTER do PDF não está vazio');
assert.ok(api.includes("creditFooterMode: 'none'"), 'PDF sem creditFooterMode none');
console.log('créditos DeepSeek no site/docs, PDF sem crédito: ok');
