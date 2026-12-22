// SPDX-License-Identifier: AGPL-3.0-only
// Campo v478 (parcial42, 21 paginas, destino ingles): 224 baloes,
// 218 traduzidos, 6 eco-ia eram legenda ja em ingles (MAJOR 2nd,
// comics, Presented by...) e o parcial veio do proprio
// qr-forense.svg barrado na prova fisica (formato desconhecido).
import assert from 'node:assert/strict';
const { physicalArtifactProof } = await import('../assets/gate.js');
const { isMangaInvariantForTarget } =
  await import('../assets/manga-invariante.js');
const { planMangaRedraw } = await import('../assets/manga.js');

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1 prova fisica SVG: qr-forense legitimo passa, script nao
const svg = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">' +
  '<rect width="10" height="10" fill="#fff"/></svg>');
ok(physicalArtifactProof({ name: 'qr-forense.svg', data: svg }).ok,
  'svg legitimo provado');
assert.throws(() => physicalArtifactProof({ name: 'x.svg',
  data: new TextEncoder().encode('<svg><script>alert(1)</script></svg>') }),
  /barrado/, 'svg com script barrado'); n++;
assert.throws(() => physicalArtifactProof({ name: 'x.svg',
  data: new TextEncoder().encode('nao e svg') }),
  /barrado/, 'svg sem marcador barrado'); n++;

// 2 legenda ja na lingua de destino (ingles) e invariante, nao eco
ok(typeof isMangaInvariantForTarget === 'function', 'funcao existe');
for (const t of ['MAJOR 2nd', 'comics',
    'Tsumiki Ogami & the Strange Everyday Life.',
    'Presented by Shinta Harekawa', 'Shippo to Gekirin'])
  ok(isMangaInvariantForTarget({ type: 'legenda', text: t }, 'inglês'),
    `ja em ingles: ${t}`);
// destino portugues: ingles traduzivel continua traduzindo
ok(!isMangaInvariantForTarget({ type: 'legenda', text: 'comics' },
  'português brasileiro'), 'pt nao isenta comics');
ok(!isMangaInvariantForTarget({ type: 'legenda',
  text: 'Presented by Shinta Harekawa' }, 'português'),
  'pt nao isenta frase inglesa');
// japones nunca e invariante por destino ingles
ok(!isMangaInvariantForTarget({ type: 'legenda', text: '最新刊' },
  'inglês'), 'japones traduz');
// fala nao entra na isencao (so legenda/titulo)
ok(!isMangaInvariantForTarget({ type: 'fala',
  text: 'Presented by Shinta Harekawa' }, 'inglês'),
  'fala fora da isencao');

// 3 plano preserva legenda ja em ingles no destino ingles
const plano = planMangaRedraw(
  { type: 'legenda', text: 'Presented by Shinta Harekawa',
    translation: 'Presented by Shinta Harekawa',
    bbox: { x0: 10, y0: 10, x1: 300, y1: 60 } },
  { pageWidth: 1000, pageHeight: 1400, targetLanguage: 'inglês' });
ok(plano.action === 'preserve' &&
  plano.reason === 'ja-na-lingua-destino-preservado',
  'plano preserva ja-na-lingua-destino');

console.log(`parcial42-campo-479: ${n}/${n} verde`);
