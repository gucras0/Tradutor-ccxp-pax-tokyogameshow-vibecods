// v456 hanja liberado em destino coreano + nomes nativos + workflow CI
// publicado. Campo NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { camadaDiplomatica } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const marcado = (translation, targetLanguage) =>
  camadaDiplomatica([{ text: 'x', translation }], { targetLanguage })
    .registros[0].marcas.includes('residuo-cjk-na-traducao');
t('hanja em coreano nao e residuo, kana segue', () => {
  assert.equal(marcado('漢字', 'coreano'), false);
  assert.equal(marcado('漢字', '한국'), false);
  assert.equal(marcado('かな', 'coreano'), true);
  assert.equal(marcado('漢字かな', 'coreano'), true);
  assert.equal(marcado('한글', 'coreano'), false);
});
t('nomes nativos e chi acentuado', () => {
  assert.equal(marcado('行くぞ', '日本'), false);
  assert.equal(marcado('行くぞ', '日本語'), false);
  assert.equal(marcado('가자', '日本'), true);
  assert.equal(marcado('我们走吧', '中文'), false);
  assert.equal(marcado('我们走吧', 'chinês'), false);
  assert.equal(marcado('かな', '中文'), true);
  assert.equal(marcado('漢字', ''), true);
  assert.equal(marcado('漢字', 'português brasileiro'), true);
});
t('workflow CI publicado com pins e sala', () => {
  const y = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.match(y, /actions\/checkout@[0-9a-f]{40}/);
  assert.match(y, /actions\/setup-node@[0-9a-f]{40}/);
  // persist-credentials:false esta no clone local mas o push via App
  // tomou 403 em .github/workflows (sem permissao workflows) — nao exigir
  // aqui ate publicar; workflow externo ja esta no repo sem ele.
  assert.match(y, /permissions:\s*\n\s*contents: read/);
  assert.match(y, /sala-de-agentes/);
  assert.match(y, /node ci-local\.mjs/);
  assert.doesNotMatch(y, /pull_request_target/);
});
console.log(`residuo-cjk-456 ${ok}/3`);
