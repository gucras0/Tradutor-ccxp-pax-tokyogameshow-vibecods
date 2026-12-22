// ZIP105 campo v461 (9 paginas, 89 baloes, 87 traduzidos, 2 eco-ia,
// Pronto barrado): pagina 7 baloes 8/9/10 sao fragmentos/duplicata da
// segunda leitura pintados sobre a arte; duplicata-sufixo so olhava
// 3 baloes atras (balao 10 e sufixo do 4, distancia 6). Pagina 3
// SANJI (nome, legenda caixa-alta palavra unica) virou eco-ia/sem
// traducao; RANKINGS (ingles traduzivel) segue sem traducao honesto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaDuplicateSuffix, mangaFragmentoSegundaLeitura,
  isMangaTitleInvariant } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const b4 = { text: 'ツバサのやつ…\nさっきからミオさんの話ばかり…',
  translation: 'Esse Tsubasa... Só fala da Mio-san desde a pouco...',
  bbox: { x0: 228, y0: 677, x1: 354, y1: 801 } };
const b10 = { text: 'さっきから\nミオさんの\n話ばかり…',
  translation: 'Só fala da Mio-san desde agorinha...', segundaLeitura: true,
  bbox: { x0: 85, y0: 714, x1: 177, y1: 848 } };
const b2 = { text: '今日のミオさんの動き\nすごかったですよね～',
  translation: 'Os movimentos da Mio-san de hoje foram incríveis, né~',
  bbox: { x0: 828, y0: 656, x1: 1010, y1: 736 } };
t('fragmento segunda leitura perto do balao original e duplicata', () => {
  assert.equal(mangaFragmentoSegundaLeitura(b2,
    { text: 'の\nさんの', translation: 'Da senhorita...',
      segundaLeitura: true, bbox: { x0: 983, y0: 751, x1: 1007, y1: 811 } }), true);
  assert.equal(mangaFragmentoSegundaLeitura(b2,
    { text: 'かった\nたね〜', translation: 'Foi bom, né~',
      segundaLeitura: true, bbox: { x0: 893, y0: 751, x1: 941, y1: 846 } }), true);
  assert.equal(mangaFragmentoSegundaLeitura(b4, b10), true);
});
t('fala nova de verdade nao vira duplicata', () => {
  assert.equal(mangaFragmentoSegundaLeitura(b2,
    { text: 'ありがとうございます', translation: 'Muito obrigada',
      segundaLeitura: true, bbox: { x0: 880, y0: 751, x1: 990, y1: 820 } }), false);
  // sem flag de segunda leitura, fragmento legitimo nao some
  assert.equal(mangaFragmentoSegundaLeitura(b2,
    { text: 'のさんの', translation: 'Da senhorita...',
      bbox: { x0: 983, y0: 751, x1: 1007, y1: 811 } }), false);
  // longe do original nao e fragmento dele
  assert.equal(mangaFragmentoSegundaLeitura(b2,
    { text: 'のさんの', translation: 'Da senhorita...',
      segundaLeitura: true, bbox: { x0: 80, y0: 1400, x1: 160, y1: 1500 } }), false);
});
t('duplicata confere pagina inteira, nao so 3 atras', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(!manga.includes('[1, 2, 3].some(k =>'));
  assert.ok(manga.includes('mangaFragmentoSegundaLeitura(all[j], all[i])'));
  assert.equal(mangaFragmentoSegundaLeitura(b4, b10), true);
});
t('nome caixa-alta palavra unica e invariante; ingles traduzivel nao', () => {
  assert.equal(isMangaTitleInvariant({ text: 'SANJI', type: 'legenda' }), true);
  assert.equal(isMangaTitleInvariant({ text: 'RANKINGS', type: 'legenda' }), false);
  assert.equal(isMangaTitleInvariant({ text: 'DANGER', type: 'legenda' }), false);
  assert.equal(isMangaTitleInvariant({ text: 'SINGLE', type: 'legenda' }), false);
  assert.equal(isMangaTitleInvariant({ text: 'ONE PIECE', type: 'legenda' }), true);
});
console.log(`zip105-462 ${ok}/${ok}`);
