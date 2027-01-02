// P0 adversarial externa: upscale pulado/falho/parcial nunca
// vira sucesso; teto MP vale na sessao; OCR fragmentado/zero nao
// vira leitura boa nem pagina limpa. Sintetico, sem campo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planoDiagramacaoProfissional, mangaUpscaleResumoBloco,
  mangaOcrEstadoPagina } from '../assets/manga.js';
import { planoUpscaleRapido } from '../assets/upscale-ia.js';

const plano = planoDiagramacaoProfissional({ width: 1370, height: 2000, professional: true });
assert.ok(plano.larguraFinal * plano.alturaFinal <= 16_000_000,
  `saida ${plano.larguraFinal}x${plano.alturaFinal} acima do teto`);
const rapido = planoUpscaleRapido(1370, 2000, plano.fator);
assert.ok(rapido.saidaW * rapido.saidaH <= 16_000_000, 'sessao respeita teto');
assert.ok(rapido.escalaFinal > 1, 'sem downscale disfarcado');

const pulado = { requested: true, eligible: true, started: false,
  executed: false, completed: false, skipped: true, failed: false,
  partial: false, reason: 'upscale-lento-nao-repetido' };
const bloco = mangaUpscaleResumoBloco([pulado, pulado, pulado, pulado, pulado, pulado]);
assert.equal(bloco.paginas, 6);
assert.equal(bloco.concluidos, 0, '6/6 pagina nao e 6/6 upscale');
assert.equal(bloco.pulados, 6);
assert.equal(bloco.sucessoUpscale, false);
const parcial = mangaUpscaleResumoBloco([{ requested: true, eligible: true,
  started: true, executed: true, completed: false, skipped: false,
  failed: true, partial: true, tiles: 63, tilesConcluidos: 62 }]);
assert.equal(parcial.parciais, 1);
assert.equal(parcial.concluidos, 0);
const semNecessidade = mangaUpscaleResumoBloco([{ requested: true,
  eligible: false, started: false, executed: false, completed: false,
  skipped: true, failed: false, partial: false, reason: 'ja-4k' }]);
assert.equal(semNecessidade.semNecessidade, 1);
assert.equal(semNecessidade.pulados, 0);

assert.equal(mangaOcrEstadoPagina({ detectadas: 131, fracas: 126,
  recuperadas: 54, backendExecutado: 'pp-ocr' }).estado, 'fragmentado-needs-review');
const zero = mangaOcrEstadoPagina({ detectadas: 0, fracas: 0,
  backendExecutado: 'pp-ocr' });
assert.equal(zero.estado, 'denominador-zero-nao-medido');
assert.equal(zero.paginaLimpa, false);
assert.equal(mangaOcrEstadoPagina({ detectadas: 5, fracas: 0,
  backendExecutado: null }).estado, 'backend-nao-executado');

const mg = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(mg, /upscaleConcluidos=/, 'log separa contador upscale');
assert.match(mg, /needsReview: !\(est\?\.completed/, 'falha upscale nao conta sucesso fila');
console.log('upscale-ocr-adversarial-p0-165 ok');
