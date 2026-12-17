import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8');
const pkg = JSON.parse(read('package.json'));
const readme = read('README.md');
const readmeEn = read('README.en.md');
const licenca = read('licenca.html');
const agpl = read('agpl.html');
const painel = read('conformidade-agpl.html');
const third = read('THIRD-PARTY-LICENSES.md');
const app = read('assets/app.js');
const manga = read('assets/manga.js');
const sw = read('sw.js');

assert.equal(pkg.license, 'AGPL-3.0-only');
for (const [name, text] of [['README', readme], ['README.en', readmeEn], ['licenca', licenca], ['painel', painel], ['third', third]]) {
  assert.ok(text.includes('AGPL-3.0-only'), `${name} sem AGPL-3.0-only`);
  assert.ok(!text.includes('SPDX-License-Identifier: AGPL-3.0-or-later') && !text.includes('contribuições sob AGPL-3.0-or-later'), `${name} ainda declara or-later como regra do projeto`);
}
assert.ok(readme.includes(pkg.version), 'README sem versão atual do package');
assert.ok(readmeEn.includes(pkg.version), 'README.en sem versão atual do package');
assert.ok(!readme.includes('1.1.237 estável'), 'README ainda chama 1.1.237 de estável atual');
assert.ok(!readmeEn.includes('1.1.237 stable'), 'README.en ainda chama 1.1.237 de stable atual');
assert.equal(agpl, licenca, 'agpl.html e licenca.html divergem');
assert.ok(licenca.includes('MIT até a 1.1.43'), 'licenca sem transição MIT');
for (const item of ['PDF.js', 'pdf-lib', 'JSZip', 'pako', 'archive-wasm', 'Tesseract.js', 'Transformers.js', 'Kokoro', 'WebLLM', 'Whisper', 'foliate-js', 'manga-ocr', 'Noto', 'NLLB-200', 'Llama', 'YouTube', 'mangit-web', 'Unheat/Kites', 'ISO 639-3', 'Glottolog']) {
  assert.ok(licenca.includes(item), `licenca offline sem ${item}`);
  assert.ok(painel.includes(item), `painel sem ${item}`);
}
assert.ok(third.includes('pako 1.0.11'), 'THIRD sem pako carregado pelo cdn.js');
assert.ok(third.includes('@mlc-ai/web-llm` 0.2.79') || third.includes('WebLLM (`@mlc-ai/web-llm` 0.2.79)'), 'THIRD com versão WebLLM divergente do código');
assert.ok(sw.includes("'THIRD-PARTY-LICENSES.md'"), 'SW não guarda THIRD offline');
assert.ok(!painel.includes('Tradutor 1.1.66'), 'painel ainda se apresenta como 1.1.66');
assert.ok(!licenca.includes('v1.1.109'), 'licenca ainda se apresenta como v1.1.109');
for (const type of ['fala', 'legenda', 'manuscrito', 'titulo', 'onomatopeia']) {
  assert.ok(app.includes(`['${type}',`), `review card sem tipo ${type}`);
}
assert.ok(app.includes("if(b.type&&!typeOptions.some(([value])=>value===b.type))"), 'review card sem fallback para tipo desconhecido');
assert.ok(app.includes('review.bubbles.map(b=>({...b,'), 'review card descarta metadados ao continuar');
assert.ok(manga.includes('ring < 0.88'), 'ring ainda fora da régua do retângulo inscrito');
console.log('licenças/README/review/ring: ok');
