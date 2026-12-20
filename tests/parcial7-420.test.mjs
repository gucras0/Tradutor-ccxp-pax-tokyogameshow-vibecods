import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyMangaBubbleType, fitMangaSpeechExactAnchor,
  mangaAnchorOverlap } from '../assets/manga.js';

// Parcial7 v419: 14 baloes, fala 9 nota+residuo, legenda 13
// "80ジレルバ!" nota+residuo. 13 e som desenhado em katakana com
// lixo OCR numerico na frente: onomatopeia asterisco+rodape JBC,
// nao legenda em nota. Fala 9: segunda chance ancora exata vale
// tambem com interior refinado quando o fit estrito falha.
test('parcial7 balao13 katakana com lixo numerico e onomatopeia', () => {
  assert.equal(classifyMangaBubbleType(
    { type: 'legenda', text: '80ジレルバ!', translation: 'Bzzzt!' }),
    'onomatopeia');
  assert.equal(classifyMangaBubbleType(
    { type: 'legenda', text: '80 anos depois', translation: '80 anos depois' }),
    'legenda');
});

test('parcial7 fala9 ancora exata mesmo refinada', () => {
  const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(src, /if \(!fitted && shape && letteringAnchor\)/);
  const anchor = { x: 354.6, y: 701.96, width: 372.8, height: 346.08 };
  const fit = fitMangaSpeechExactAnchor(anchor,
    'Princesa Shuli… Os Tenryuubitos violam a dignidade humana ……!!',
    1179, 1724, [], (t, s) => t.length * s * 0.58, { anchor });
  assert.ok(fit, 'sem fit ancora parcial7');
  assert.ok(mangaAnchorOverlap(fit.textRect, anchor) >= 0.5);
});

import { estadoDownloadModelo, registroParaleloCascata } from '../assets/modelo-local.js';
// Gustavo: Hy-MT3 nao baixou, nao sabe se SmolLM2 baixou nem se
// trabalhou em paralelo. Estado por modelo com bytes/progresso/
// pronto/erro e registro nomeado de quem trabalhou na cascata.
test('estado download por modelo bytes progresso pronto erro', () => {
  const b = estadoDownloadModelo('SmolLM2 360M', { estado: 'baixando', baixados: 104857600, total: 220200960 });
  assert.match(b.texto, /SmolLM2 360M/); assert.match(b.texto, /100 MB/); assert.match(b.texto, /\(47%\)/); // Coin v420: 100 casa MB, porcentagem exata 47
  assert.match(estadoDownloadModelo('Tencent Hy-MT3', { estado: 'nao-baixado' }).texto, /não baixou.*0 bytes/i);
  assert.match(estadoDownloadModelo('SmolLM2 360M', { estado: 'pronto', total: 220200960 }).texto, /pronto/i);
  assert.match(estadoDownloadModelo('Tencent Hy-MT3', { estado: 'erro', erro: 'sem endpoint' }).texto, /erro.*sem endpoint/i);
});
test('paralelo cascata nomeia quem trabalhou', () => {
  const r = registroParaleloCascata([
    { nome: 'Tencent Hy-MT3', estado: 'erro-nomeado' },
    { nome: 'SmolLM2 360M', estado: 'rodando' },
    { nome: 'local-balao', estado: 'esperando' }]);
  assert.match(r, /Tencent Hy-MT3: erro-nomeado/);
  assert.match(r, /SmolLM2 360M: rodando/);
  assert.match(r, /paralelo/i);
});

import { listaModelosDisponiveis } from '../assets/modelo-local.js';
test('lista visivel modelos disponiveis tamanho estado', () => {
  const lista = listaModelosDisponiveis();
  assert.match(lista[0], /Tencent Hy-MT3/);
  assert.ok(lista.some(l => /SmolLM2/.test(l) && /MB/.test(l) && /não baixou|pronto|baixando|erro/i.test(l)));
  const src = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
  assert.match(src, /modelo-local-lista/);
  assert.match(src, /Modelos disponíveis/);
});

import { thermalBatchPlan, nextThermalBatch } from '../assets/scheduler.js';
import { autoPauseDecision } from '../assets/manga.js';
// Gustavo aquecendo: verificar nao superaquecer antes de publicar.
// Carga simulada lote/pausa/longTasks/tempo pagina; temperatura
// NAO MEDIDA no navegador, sem promessa sem medir no G15.
test('carga termica lote pausa automatica longTasks', () => {
  const plano = thermalBatchPlan({ deviceMemoryGB: 4, cores: 8, userAgent: 'Android' });
  assert.ok(plano.batchSize <= 10); assert.ok(plano.pauseMs >= 1500);
  assert.equal(plano.temperature, null);
  const lento = nextThermalBatch(plano, { pages: 10, elapsedMs: 30000, baselineMsPerPage: 800 });
  assert.ok(lento.batchSize < plano.batchSize); assert.ok(lento.pauseMs > plano.pauseMs);
  assert.equal(lento.state, 'respiro-termico'); assert.equal(lento.temperature, null);
  const pausa = autoPauseDecision([{ longTaskMs: 1600 }, { longTaskMs: 2000 }, { longTaskMs: 1700 }]);
  assert.equal(pausa.pause, true); assert.equal(pausa.reason, 'tarefas-longas');
  const ok = autoPauseDecision([{ ms: 800 }, { ms: 820 }, { ms: 810 }, { ms: 830 }, { ms: 800 }, { ms: 815 }, { ms: 825 }]);
  assert.equal(ok.pause, false);
});
