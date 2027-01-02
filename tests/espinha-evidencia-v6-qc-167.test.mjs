import assert from 'node:assert';
import fs from 'node:fs';
const p = await import('../assets/manga-page-pipeline.js');
const m = await import('../assets/manga.js');

// V6 causal: QC+checkpoint sozinhos nao sao pronto; falta etapa nomeada.
const soQc = p.tracePaginaV6({ falhas: 0,
  fasesConcluidas: ['QC1', 'checkpoint'], checkpointConcluido: true });
assert.equal(soQc.pronto, false);
assert.ok(soQc.etapasFaltantes.includes('detect'));
assert.ok(soQc.etapasFaltantes.includes('letter1'));
// depois sem antes nao conclui; erro nomeado no evento.
const inst = p.criarInstrumentacaoV6({ pagina: 1, runId: 't' });
inst.depois('QC1');
assert.deepEqual(inst.fasesConcluidas(), []);
assert.match(inst.eventos().at(-1).erro, /depois-sem-antes/);
// depois duplicado nao conclui duas vezes nem apaga a primeira.
inst.antes('QC1'); inst.depois('QC1'); inst.depois('QC1');
assert.deepEqual(inst.fasesConcluidas(), ['QC1']);
assert.match(inst.eventos().at(-1).erro, /depois-duplicado/);
// completo de verdade segue pronto, sem faltantes.
const completo = p.tracePaginaV6({ falhas: 0,
  fasesConcluidas: p.ETAPAS_V6, checkpointConcluido: true });
assert.equal(completo.pronto, true);
assert.deepEqual(completo.etapasFaltantes, []);

// QC fatiado: telemetria de chunk medida, resultado identico ao sync.
const W = 200, H = 200, d = new Uint8ClampedArray(W * H * 4).fill(255);
for (let y = 40; y < 80; y++) for (let x = 40; x < 70; x++) {
  const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 0; }
let relogio = 0; const telemetria = {};
const asyncRes = await m.mangaPixelResidueQCAsync(d, W, H,
  { linhasPorPedaco: 10, ceder: async () => {},
    agora: () => (relogio += 5), telemetriaQc: telemetria });
assert.deepEqual(asyncRes, m.mangaPixelResidueQC(d, W, H, {}));
assert.ok(telemetria.chunks >= 10, 'chunks ' + telemetria.chunks);
assert.equal(telemetria.yieldCount, telemetria.chunks);
assert.ok(telemetria.maxChunkMs >= telemetria.meanChunkMs);
assert.ok(telemetria.meanChunkMs > 0);
assert.equal(telemetria.abortCount, 0);
assert.equal(telemetria.viaYield, 'ceder-injetado');
// Abort conta e nao promove resultado.
const ctl = new AbortController(); const telAbort = {}; let cedidas = 0;
await assert.rejects(() => m.mangaPixelResidueQCAsync(d, W, H, {
  signal: ctl.signal, linhasPorPedaco: 10, telemetriaQc: telAbort,
  ceder: async () => { if (++cedidas === 2) ctl.abort(); } }),
  e => e?.code === 'ERR_QC_ABORTADO');
assert.equal(telAbort.abortCount, 1);
// Producao fia telemetria nas tres chamadas QC e loga QC_FATIADO.
const src = fs.readFileSync('assets/manga.js', 'utf8');
assert.ok((src.match(/telemetriaQc/g) || []).length >= 4);
assert.ok(src.includes('QC_FATIADO pagina='));
console.log('espinha-evidencia-v6-qc-167 ok');
