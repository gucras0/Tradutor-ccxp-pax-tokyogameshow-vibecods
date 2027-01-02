// 1.1.45 — alinhamento FSF/GNU sem fingir certificação: oferta de
// fonte no rodapé, inventário de licenças, serviços proprietários
// opcionais ditos, música desligada não carrega YouTube, arquivo-único
// com aviso AGPL+fonte.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8');
const index = read('index.html');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.ok(index.includes('https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/tree/main">Fonte AGPL</a>'), 'rodapé sem oferta de código-fonte');
assert.ok(index.includes('v' + V), 'rodapé sem versão');
assert.ok(index.includes('https://www.youtube-nocookie.com'), 'CSP sem youtube-nocookie');
const tpl = read('THIRD-PARTY-LICENSES.md');
for (const need of ['PDF.js','Apache-2.0','pdf-lib','fontkit','JSZip','GPL-3.0','Tesseract','OFL-1.1','CC-BY-NC','não são software livre','youtube-nocookie'])
  assert.ok(tpl.includes(need), 'THIRD-PARTY sem ' + need);
for (const f of ['docs/software-livre-fsf.md','docs/software-livre-fsf.en.md']) {
  const d = read(f);
  assert.ok(/FSF/.test(d) && /AGPL-3\.0/.test(d) && /UNDP/.test(d), f + ' incompleto');
  assert.ok(/não (é|tem)|not certified|no FSF/.test(d), f + ' sem limite honesto de endosso');
}
const musica = read('assets/musica.js');
assert.ok(musica.includes("host: 'https://www.youtube-nocookie.com'"), 'player sem nocookie');
assert.ok(musica.includes('if (enabled && (consent || interacted)) load()'), 'música sempre com zero terceiro antes do toque (Gustavo 16/12 + pergunta 16)');
const basico = read('assets/basico.js');
assert.ok(basico.includes("createMusic({ enabled: on, consent: prefMusica === 'on',"), 'preferência guardada não chega antes do load');
const api = read('assets/api.js');
assert.ok(api.includes('GNU AGPL-3.0') && api.includes('/blob/main/LICENSE'), 'arquivo-único sem aviso AGPL/fonte');
const local = read('assets/local-ia.js');
assert.ok(local.includes('CC-BY-NC 4.0') && local.includes('não é software livre'), 'NLLB sem aviso de licença');
assert.ok(local.includes('licença comunitária da Meta'), 'Llama sem aviso de licença');
console.log('software-livre-fsf OK');
