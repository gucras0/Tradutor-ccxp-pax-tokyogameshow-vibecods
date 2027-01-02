// P0 adversarial (so upscale-ia.js): campo 1370x2000 projetava
// 3840x5606 = 21,5MP acima do teto 16MP; tile 13,9s x 63 tiles
// projeta 14,6min/pagina; bloco 6/6 paginas com upscale pulado
// nao e sucesso de upscale. Sintetico, sem campo, sem fechar ticket.
import assert from 'node:assert/strict';
import { UPSCALE_IA, UPSCALE_TETO_PIXELS_SAIDA, planoUpscaleRapido,
  statusUpscalePagina, resumoUpscaleBloco, decisaoBenchmarkUpscale,
  validarHashModeloUpscale } from '../assets/upscale-ia.js';

// --- Teto MP de saida vale por padrao, nao so se chamador pedir ---
assert.equal(UPSCALE_TETO_PIXELS_SAIDA, 16_000_000);
const campo = planoUpscaleRapido(1370, 2000);
assert.ok(campo.saidaW * campo.saidaH <= 16_000_000,
  `saida ${campo.saidaW}x${campo.saidaH} acima do teto 16MP`);
assert.ok(campo.saidaW > 1370 && campo.saidaH > 2000, 'amplia, sem downscale');
assert.ok(campo.escalaFinal > 1 && campo.saidaW < 3840,
  'teto 16MP barra o 4K nominal, sem fingir 3840');
assert.equal(campo.dentroDoTeto, true);
assert.equal(campo.tetoPixels, 16_000_000);
assert.match(campo.causa, /teto.*16mp/i, 'causa do teto nomeada');
// Ataque: chamador pede escala absurda, teto continua mandando.
const ataque = planoUpscaleRapido(1370, 2000, 99);
assert.ok(ataque.saidaW * ataque.saidaH <= 16_000_000, 'escalaMaxima nao fura teto');
// Ataque: escalaMaxima < 1 nunca vira downscale disfarcado.
assert.ok(planoUpscaleRapido(1370, 2000, 0.5).escalaFinal >= 1);
// Pagina pequena segue x4 integral (comportamento ja provado).
const pequena = planoUpscaleRapido(626, 900);
assert.equal(pequena.escalaFinal, 4);
assert.equal(pequena.saidaW, 2504); assert.equal(pequena.saidaH, 3600);
// Original ja acima do teto: nao reduz (scale nunca downscale),
// mas declara fora do teto em vez de fingir saida valida.
const gigante = planoUpscaleRapido(3000, 6000);
assert.equal(gigante.escalaFinal, 1);
assert.equal(gigante.dentroDoTeto, false);
assert.match(gigante.causa, /acima.*teto|teto.*16mp/i);
assert.equal(planoUpscaleRapido(0, 0).dentroDoTeto, false);

// --- Status honesto: pulado/parcial/sem backend/hash != sucesso ---
const legitimo = { requested: true, eligible: true, started: true,
  executed: true, completed: true, skipped: false, failed: false,
  partial: false, backendExecutado: 'wasm', tiles: 63, tilesConcluidos: 63,
  modeloSha256: UPSCALE_IA.sha256, entradaW: 1370, entradaH: 2000,
  saidaW: campo.saidaW, saidaH: campo.saidaH };
const ok = statusUpscalePagina(legitimo);
assert.equal(ok.estado, 'concluido'); assert.equal(ok.sucesso, true);
assert.equal(ok.needsReview, false);

const pulado = statusUpscalePagina({ requested: true, eligible: true,
  started: false, executed: false, completed: false, skipped: true,
  failed: false, partial: false, reason: 'upscale-lento-nao-repetido' });
assert.equal(pulado.estado, 'pulado'); assert.equal(pulado.sucesso, false);
assert.equal(pulado.needsReview, true, 'pulado elegivel barra Pronto');

// Ataque: parcial 62/63 alegando completed.
const parcial = statusUpscalePagina({ ...legitimo, partial: true,
  tilesConcluidos: 62 });
assert.equal(parcial.estado, 'parcial'); assert.equal(parcial.sucesso, false);
assert.ok(parcial.inconsistencias.length > 0, 'alegacao falsa nomeada');
// Ataque: completed sem backend executado.
const semBackend = statusUpscalePagina({ ...legitimo, backendExecutado: null });
assert.equal(semBackend.estado, 'backend-nao-executado');
assert.equal(semBackend.sucesso, false);
assert.equal(statusUpscalePagina({ ...legitimo,
  backendExecutado: 'nao-nomeado' }).sucesso, false);
// Ataque: hash divergente ou ausente alegando completed.
assert.equal(statusUpscalePagina({ ...legitimo,
  modeloSha256: '0'.repeat(64) }).estado, 'hash-divergente');
assert.equal(statusUpscalePagina({ ...legitimo,
  modeloSha256: null }).sucesso, false, 'sem prova de hash nao conclui');
// Ataque: saida acima do teto alegando completed (3840x5606 campo).
assert.equal(statusUpscalePagina({ ...legitimo,
  saidaW: 3840, saidaH: 5606 }).sucesso, false);
// Ataque: completed sem executed/started.
assert.equal(statusUpscalePagina({ ...legitimo,
  executed: false }).sucesso, false);
assert.equal(statusUpscalePagina({ ...legitimo, failed: true }).sucesso, false);
// Sem necessidade (ja 4K) nao e falha nem sucesso de upscale.
const semNec = statusUpscalePagina({ requested: true, eligible: false,
  started: false, executed: false, completed: false, skipped: true,
  failed: false, partial: false, reason: 'ja-4k-ou-sem-largura' });
assert.equal(semNec.estado, 'sem-necessidade');
assert.equal(semNec.sucesso, false); assert.equal(semNec.needsReview, false);
// Elegivel e nem comecou: pendente nomeado, nunca sucesso silencioso.
assert.equal(statusUpscalePagina({ requested: true, eligible: true })
  .estado, 'pendente-nao-iniciado');

// --- Contadores separados: pagina 6/6 != upscale 6/6 ---
const blocoPulado = resumoUpscaleBloco(Array.from({ length: 6 }, () => ({
  paginaConcluida: true,
  upscale: { requested: true, eligible: true, skipped: true,
    reason: 'upscale-lento-nao-repetido' } })));
assert.equal(blocoPulado.paginas, 6);
assert.equal(blocoPulado.paginasConcluidas, 6);
assert.equal(blocoPulado.upscaleConcluidos, 0);
assert.equal(blocoPulado.upscalePulados, 6);
assert.equal(blocoPulado.sucessoPaginas, true);
assert.equal(blocoPulado.sucessoUpscale, false, '6/6 pagina nao mascara upscale');
assert.equal(blocoPulado.needsReview, true);
assert.match(blocoPulado.rotulo, /paginas=6\/6/);
assert.match(blocoPulado.rotulo, /upscaleConcluidos=0\/6/);
const blocoOk = resumoUpscaleBloco([
  { paginaConcluida: true, upscale: legitimo },
  { paginaConcluida: true, upscale: legitimo }]);
assert.equal(blocoOk.upscaleConcluidos, 2);
assert.equal(blocoOk.sucessoUpscale, true);
const blocoMisto = resumoUpscaleBloco([
  { paginaConcluida: true, upscale: legitimo },
  { paginaConcluida: true, upscale: { ...legitimo, partial: true,
    tilesConcluidos: 62 } }]);
assert.equal(blocoMisto.sucessoUpscale, false);
assert.equal(blocoMisto.upscaleParciais, 1);

// --- Benchmark/fallback: tile 13,9s projeta 14,6min, aborta nomeado ---
const lento = decisaoBenchmarkUpscale({ msTile: 13900, tiles: 63,
  backendExecutado: 'wasm' });
assert.equal(lento.projecaoMs, 875700);
assert.ok(Math.abs(lento.projecaoMin - 14.6) < 0.05, 'projecao 14,6min');
assert.equal(lento.decisao, 'abortar-lento-fallback-original');
assert.equal(lento.fallback, 'original');
assert.equal(lento.registrarBackendLento, 'wasm',
  'backend lento registrado p/ nao repetir nas proximas paginas');
assert.equal(lento.needsReview, true); assert.equal(lento.sucesso, false);
// Tiles derivados das dimensoes do campo batem com o medido (63).
assert.equal(decisaoBenchmarkUpscale({ msTile: 13900, largura: 1370,
  altura: 2000, backendExecutado: 'wasm' }).tiles, 63);
assert.equal(decisaoBenchmarkUpscale({ msTile: 100, tiles: 63,
  backendExecutado: 'webgpu' }).decisao, 'continuar');
// Sem medicao nao inventa projecao nem decide sucesso.
const semMedida = decisaoBenchmarkUpscale({ tiles: 63,
  backendExecutado: 'wasm' });
assert.equal(semMedida.decisao, 'nao-medido');
assert.equal(semMedida.projecaoMs, null);
assert.equal(decisaoBenchmarkUpscale({ msTile: 100, tiles: 63 })
  .decisao, 'backend-nao-executado');

// --- Hash do modelo: confere, diverge, ausente, bytes ---
assert.equal(validarHashModeloUpscale(UPSCALE_IA.sha256.toUpperCase()).ok, true);
assert.equal(validarHashModeloUpscale('0'.repeat(64)).estado, 'hash-divergente');
assert.equal(validarHashModeloUpscale(null).estado, 'hash-ausente');
assert.equal(validarHashModeloUpscale(UPSCALE_IA.sha256,
  UPSCALE_IA.bytes + 1).ok, false, 'bytes divergentes recusam');

console.log('upscale-adversarial-p0-165 ok');
