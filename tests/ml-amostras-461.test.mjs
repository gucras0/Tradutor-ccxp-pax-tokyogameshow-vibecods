// ML amostras 21/12: 132 ZIPs, 4928 ancoras; 254 notas com
// motivo generico tipografia-nao-coube-ou-fundo-variado misturavam
// causas diferentes. ZIP 23:45 v458 (3 paginas, 56 baloes, 56
// traduzidos, 0 sem traducao, Pronto barrado): legenda 1 kana
// pagina 2 baloes 12/15 virou nota+residuo+JBC com motivo generico.
// Correcao: causa medida nomeada separada, sem afrouxar pintura.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaPaintRejectReasonDecision } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
t('nao coube e fundo variado sao causas separadas', () => {
  assert.equal(mangaPaintRejectReasonDecision({ fitFalhou: true }),
    'tipografia-nao-coube');
  assert.equal(mangaPaintRejectReasonDecision({ fundoVariado: 3 }),
    'fundo-variado-sobre-arte');
  assert.equal(mangaPaintRejectReasonDecision({ sobreposicao: 2 }),
    'texto-sobre-pintura-vizinha');
  assert.equal(mangaPaintRejectReasonDecision({ semLimpeza: 1 }),
    'sem-limpeza-sem-pintura');
});
t('causa especifica medida vence generico', () => {
  assert.equal(mangaPaintRejectReasonDecision(
    { fitFalhou: true, borda: 2 }), 'texto-cruza-borda-balao');
  assert.equal(mangaPaintRejectReasonDecision(
    { fitFalhou: true, letreiro: 1 }), 'texto-fora-do-letreiro');
  assert.equal(mangaPaintRejectReasonDecision({}), 
    'pintura-recusada-sem-causa-medida');
});
t('drawBubble conta rejeicoes e nao usa motivo generico', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(manga.includes('mangaPaintRejectReasonDecision({'));
  assert.ok(!manga.includes(
    "||\n            'tipografia-nao-coube-ou-fundo-variado'"));
});
console.log(`ml-amostras-461 ${ok}/${ok}`);
