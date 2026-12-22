import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  contextoEstrutural, qcContinuidade, contratoProvider,
  aplicarMascarado, orcamentoTermico, checkpointReconstrucao
} from '../assets/manga-reconstrucao-geometrica.js';
import { cleanMangaLetteringRegions } from '../assets/manga.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const W = 40, H = 40, px = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4, v = x % 5 === 0 ? 30 : 220;
  px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255;
}
const mask = new Uint8Array(W * H);
for (let y = 15; y < 25; y++) for (let x = 15; x < 25; x++) mask[y * W + x] = 1;

// 1 contexto estrutural: fora da mascara, histograma, confianca nomeada
const ctx = contextoEstrutural(px, W, H, mask);
ok(ctx.estado === 'medido', 'contexto medido');
ok(ctx.contextoPixels > 0 && ctx.direcaoHistograma.length === 12, 'histograma');
ok(Number.isFinite(ctx.anguloDominante), 'angulo dominante');
ok(['alta', 'media', 'baixa'].includes(ctx.confianca), 'confianca nomeada');
ok(ctx.contornoAmostras > 0, 'contorno amostrado');
// 2 sem contexto: nao inventa angulo
const full = new Uint8Array(W * H).fill(1);
const sem = contextoEstrutural(px, W, H, full);
ok(sem.estado === 'NAO-MEDIDO' && sem.anguloDominante === null, 'sem contexto nao inventa');
// 3 continuidade: igual pontua, mancha absurda cai, sem amostra nao mede
ok(qcContinuidade(px, px, mask, W, H).score === 1, 'continuidade igual');
const mancha = new Uint8ClampedArray(px);
for (let p = 0; p < W * H; p++) if (mask[p]) { mancha[p*4]=255; mancha[p*4+1]=0; mancha[p*4+2]=0; }
ok(qcContinuidade(px, mancha, mask, W, H).score < 1, 'mancha cai');
ok(qcContinuidade(px, px, full, W, H).estado === 'NAO-MEDIDO', 'sem borda nao mede');
// 4 contrato provider: fora da mascara rejeita antes de aplicar
const dentro = new Uint8ClampedArray(px); dentro[(20 * W + 20) * 4] = 9;
ok(contratoProvider(px, dentro, mask, W, H).ok === true, 'provider dentro ok');
const fora = new Uint8ClampedArray(dentro); fora[0] = 9;
const rej = contratoProvider(px, fora, mask, W, H);
ok(rej.ok === false && rej.motivo === 'provider-alterou-fora-da-mascara' && rej.foraMascaraAlterados === 1, 'provider fora rejeitado');
ok(contratoProvider(px, new Uint8ClampedArray(4), mask, W, H).ok === false, 'dimensao rejeitada');
// 5 aplicar mascarado: dupla protecao, original intacto
const aplicado = aplicarMascarado(px, fora, mask);
ok(aplicado[0] === px[0] && aplicado[(20 * W + 20) * 4] === 9, 'so dentro muda');
ok(px[(20 * W + 20) * 4] !== 9, 'original intacto');
// 6 orcamento: 512 fila, 1 por vez, quente reduz, overflow nomeado
assert.deepEqual(orcamentoTermico({ fila: 512, calor: 'frio' }),
  { fila: 512, overflow: 0, concorrencia: 1, chamadas: 6, pendentes: 506, calor: 'frio' }); n++;
ok(orcamentoTermico({ fila: 512, calor: 'quente' }).chamadas === 1, 'quente 1');
ok(orcamentoTermico({ fila: 600, calor: 'morno' }).overflow === 88, 'overflow nomeado');
// 7 checkpoint: sem escopo bloqueia (colisao entre livros), pixels nunca
ok(checkpointReconstrucao({ jobs: [{ id: 'a' }], evidencias: [] }).estado === 'bloqueado-sem-escopo', 'sem escopo bloqueia');
const cp = checkpointReconstrucao({ escopo: 'livro-x-p1', jobs: [{ id: 'a' }, { id: 'b' }],
  evidencias: [{ id: 'a', status: 'validated' }] });
ok(cp.confirmados.join() === 'a' && cp.pendentes.join() === 'b' && cp.pixelsPersistidos === false && cp.refazerRender === true, 'checkpoint honesto');
// 8 fiacao real: limpeza existente carrega geometria+continuidade
const pg = new Uint8ClampedArray(60 * 60 * 4);
for (let i = 0; i < 60 * 60; i++) pg.set([250, 250, 250, 255], i * 4);
for (let y = 25; y < 35; y++) for (let x = 28; x < 32; x++) pg.set([10, 10, 10, 255], (y * 60 + x) * 4);
const reg = cleanMangaLetteringRegions(pg, 60, 60, [{ x: 15, y: 15, width: 30, height: 30 }]);
ok(reg?.reconstrucao?.geometria?.estado === 'medido', 'geometria ligada na limpeza');
ok(reg.reconstrucao.continuidade && 'score' in reg.reconstrucao.continuidade, 'continuidade ligada');
ok(reg.reconstrucao.medicao.foraMascaraAlterados === 0, 'fora mascara zero');
// 9 sem rede/provider no modulo novo
const src = readFileSync(new URL('../assets/manga-reconstrucao-geometrica.js', import.meta.url), 'utf8');
ok(!/fetch\(|XMLHttpRequest|localStorage/.test(src), 'sem rede nem storage');
console.log(`reconstrucao-geometrica-474: ${n}/${n} ok`);
