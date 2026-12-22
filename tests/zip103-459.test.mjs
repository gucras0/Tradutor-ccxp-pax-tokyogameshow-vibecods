// ZIP103 v458 (5 paginas, 100 baloes, 0 sem traducao, Gemini
// trabalhou, Smol 360 escolhido nao usado): segunda leitura HTTP
// 503 nas paginas 1/3/5 nao girava chave (so 429/quota/auth);
// fragmento de 1 kana pequeno em legenda com confianca 95 da visao
// escapou da regra de fragmento, virou nota + residuo + JBC; os 10
// fragmentos preservados foram contados como CJK sem traducao.
// Externo auditado: dbBoxes teto/pequenas sumiam calados, ordem
// ocidental, sem unclip/score. Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaFragmentoOcrDecision, planMangaRedraw,
  mangaLeituraCompletaQC } from '../assets/manga.js';
import { dbBoxes, ordenarLeitura, PERFIL_G15 } from '../assets/ocr-ia-leve.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const W = 1179, H = 1724;
t('fragmento 1 kana pequeno legenda conf95 preserva nomeado, sem nota', () => {
  const b = { type: 'legenda', text: 'ォ', translation: 'o', confidence: 95,
    bbox: { x0: 203, y0: 1591, x1: 251, y1: 1714 } };
  assert.equal(mangaFragmentoOcrDecision(b).fragmento, true);
  const p = planMangaRedraw(b, { pageWidth: W, pageHeight: H });
  assert.equal(p.action, 'preserve');
  assert.equal(p.reason, 'fragmento-ocr-preservado-nomeado');
});
t('fala de verdade 1 kanji com interior refinado nao vira fragmento', () => {
  const b = { type: 'fala', text: '私', translation: 'Eu', confidence: 95,
    refinedBox: true, bbox: { x0: 100, y0: 100, x1: 300, y1: 400 } };
  assert.equal(mangaFragmentoOcrDecision(b).fragmento, false);
});
t('fragmentos preservados nomeados a parte, sem chamar de sem traducao', () => {
  const qc = mangaLeituraCompletaQC({ fragmentosPreservados: 10 });
  assert.equal(qc.ok, false);
  assert.ok(qc.falhas[0].includes('fragmento(s) preservado(s) nomeado(s)'));
  assert.ok(!qc.falhas[0].includes('sem tradução correspondente'));
});
t('segunda leitura 503 gira chave igual limite, sem martelar', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(manga.includes('const limiteSegunda = e2?.status === 429 ||'));
  assert.ok(manga.includes('(e2?.status >= 500)'));
  assert.ok(manga.includes("e2?.code === 'server'"));
  assert.ok(manga.includes('stats.visionServerErrors'));
});
t('dbBoxes teto registra cortadas e pequenas, nada some calado', () => {
  const rel = {};
  const p = new Float32Array(40 * 10);
  for (const x0 of [1, 14, 27])
    for (let y = 2; y < 8; y++) for (let x = x0; x < x0 + 8; x++) p[y * 40 + x] = 0.9;
  p[0] = 0.9; // componente pequena descartada nomeada
  const caixas = dbBoxes(p, 40, 10, { maxBoxes: 2, relatorio: rel });
  assert.equal(caixas.length, 2);
  assert.equal(rel.truncado, true);
  assert.equal(rel.cortadas.length, 1);
  assert.ok(rel.pequenasDescartadas >= 1);
});
t('dbBoxes unclip alarga, score e vertical nomeados', () => {
  const prob = new Float32Array(50 * 50);
  for (let y = 20; y < 30; y++) for (let x = 20; x < 30; x++) prob[y * 50 + x] = 0.9;
  const [c] = dbBoxes(prob, 50, 50, { unclip: 1.5 });
  assert.equal(c.x0, 16); assert.equal(c.x1, 34);
  assert.ok(c.score > 0.8 && c.fraco === false && c.vertical === false);
});
t('ordem manga: coluna da direita primeiro, faixa de cima antes', () => {
  const a = { x0: 10, y0: 5, x1: 18, y1: 45 }, b = { x0: 30, y0: 5, x1: 38, y1: 45 };
  const c = { x0: 10, y0: 60, x1: 38, y1: 70 };
  assert.deepEqual(ordenarLeitura([a, c, b], 'manga'), [b, a, c]);
  assert.deepEqual(ordenarLeitura([a, c, b], 'ocidental'), [a, b, c]);
  assert.equal(PERFIL_G15.ordem, 'manga');
  assert.equal(PERFIL_G15.maxBoxes, 80);
});
console.log(`zip103-459 ${ok}/${ok}`);
