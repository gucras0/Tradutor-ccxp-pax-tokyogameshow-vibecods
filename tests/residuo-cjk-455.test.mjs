// v455 residuo CJK respeita a lingua de destino (print 21/12 21:48,
// teste do programador externo auditado no clone). Campo NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { camadaDiplomatica, summarizeMangaAudit } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const marcado = (translation, targetLanguage) =>
  camadaDiplomatica([{ text: 'x', translation }], { targetLanguage })
    .registros[0].marcas.includes('residuo-cjk-na-traducao');
t('residuo CJK respeita a lingua de destino', () => {
  for (const [txt, alvo] of [['行くぞ', 'japonês'], ['我们走吧', 'chinês'],
    ['가자', 'coreano'], ['行くぞ', 'jpn'], ['我们走吧', 'zho'],
    ['가자', 'kor'], ['我们走吧', 'cmn'], ['我们走吧', 'yue'],
    ['行くぞ', 'ja'], ['我们走吧', 'chinês simplificado']])
    assert.equal(marcado(txt, alvo), false, alvo);
  for (const [txt, alvo] of [['가자', 'japonês'], ['行くぞ', 'chinês'],
    ['가자', 'chinês'], ['行くぞ', 'coreano'],
    ['行くぞ', 'português brasileiro'], ['行くぞ', '']])
    assert.equal(marcado(txt, alvo), true, alvo + ' ' + txt);
});
t('auditoria repassa a lingua de destino', () => {
  const pageBubbles = [[{ text: 'Go', translation: '行くぞ' }]];
  const a = summarizeMangaAudit({ stats: { pages: 1 }, pageBubbles,
    targetLanguage: 'japonês' });
  assert.deepEqual(a.metricas.camadaDiplomatica.registros[0].marcas, []);
  assert.equal(a.metricas.camadaDiplomatica.linguaDestino, 'japonês');
  const s = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(s, /summarizeMangaAudit\(\{[^}]*targetLanguage: options\.targetLanguage/);
});
t('sem destino mantem marca antiga, portugues limpo sem marca', () => {
  assert.equal(marcado('ドン', undefined), true);
  assert.equal(marcado('Vamos!', 'português brasileiro'), false);
});
console.log(`residuo-cjk-455 ${ok}/3`);
