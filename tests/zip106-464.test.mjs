// ZIP106 campo v463 (3 paginas, 58 baloes, 58 traduzidos, 0 sem
// traducao, Pronto barrado): pagina 3 furigana/fragmentos dentro do
// balao pai viraram item novo pintado/nota (ega o=sorriso dentro da
// fala do sorriso; taiketsu/tsuzu dentro da legenda lateral;
// dai/wa dentro de Capitulo 4/Fim). Residuo de pixel apos limpeza
// era registrado na ancora mas nenhum QC consumia.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaFuriganaFragmento, mangaJapaneseResidueQC,
  planMangaRedraw } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const pai = { text: 'いつもの\n笑顔で\n…!', type: 'fala',
  translation: 'Com o seu sorriso\nde sempre...!',
  bbox: { x0: 186, y0: 858, x1: 337, y1: 1724 } };
t('furigana hiragana dentro do pai com traducao contida e duplicata', () => {
  assert.equal(mangaFuriganaFragmento(pai,
    { text: 'えがお', type: 'legenda', translation: 'sorriso',
      bbox: { x0: 247, y0: 872, x1: 277, y1: 960 } }), true);
  assert.equal(mangaFuriganaFragmento(
    { text: '第4話\n/おわり', type: 'legenda',
      translation: 'Capítulo 4\n/ Fim',
      bbox: { x0: 687, y0: 1594, x1: 761, y1: 1694 } },
    { text: 'だい', type: 'legenda', translation: 'Capítulo',
      bbox: { x0: 699, y0: 1594, x1: 720, y1: 1649 } }), true);
});
t('legenda legitima nao some', () => {
  // fora do pai
  assert.equal(mangaFuriganaFragmento(pai,
    { text: 'えがお', type: 'legenda', translation: 'sorriso',
      bbox: { x0: 800, y0: 100, x1: 830, y1: 188 } }), false);
  // traducao nao contida no pai
  assert.equal(mangaFuriganaFragmento(pai,
    { text: 'ありがとう', type: 'legenda', translation: 'obrigado',
      bbox: { x0: 247, y0: 872, x1: 277, y1: 960 } }), false);
  // fala de verdade nao e furigana
  assert.equal(mangaFuriganaFragmento(pai,
    { text: 'えがお', type: 'fala', translation: 'sorriso',
      bbox: { x0: 247, y0: 872, x1: 277, y1: 960 } }), false);
});
t('duplicata furigana preserva nomeada sem pintar', () => {
  const plan = planMangaRedraw({ text: 'えがお', type: 'legenda',
    translation: 'sorriso', duplicate: true,
    duplicateReason: 'furigana-fragmento-duplicado',
    bbox: { x0: 247, y0: 872, x1: 277, y1: 960 } },
    { pageWidth: 1179, pageHeight: 1724 });
  assert.equal(plan.action, 'preserve');
  assert.equal(plan.reason, 'furigana-fragmento-duplicado');
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(manga.includes('mangaFuriganaFragmento(all[j], all[i])'));
});
t('residuo pixel apos limpeza sem cobertura barra QC nomeado', () => {
  const qc = mangaJapaneseResidueQC([{ text: '跳弾!?', type: 'fala',
    translation: 'Ricochete!?', action: 'paint',
    residuoAposLimpeza: { ok: false, tinta: 900, estado: 'residuo-pixel-apos-limpeza' } }]);
  assert.equal(qc.ok, false);
  assert.equal(qc.sobrou[0].motivo, 'residuo-pixel-apos-limpeza');
  const coberto = mangaJapaneseResidueQC([{ text: '跳弾!?', type: 'fala',
    translation: 'Ricochete!?', action: 'paint', residuoCoberto: true,
    residuoAposLimpeza: { ok: false, tinta: 900 } }]);
  assert.equal(coberto.ok, true);
});
console.log(`zip106-464 ${ok}/${ok}`);
