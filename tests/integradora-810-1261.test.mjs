// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cascataNllbQwen, montarPromptRevisaoQwen,
  planoRetryRevisaoQwen, validarRevisao }
  from '../assets/nllb-qwen-cascata.js';

test('prompt: fonte intacta, glossario relevante, tokens estimados nao chars', () => {
  const fonte = '彼は3人と来た。';
  const r = montarPromptRevisaoQwen({ fonte, rascunho: 'Ele veio com 3 pessoas.',
    glossario: '彼 = ele; 宇宙船 = nave espacial' });
  assert.equal(r.cabe, true);
  assert.match(r.prompt, /彼は3人と来た/);
  assert.match(r.prompt, /彼 = ele/);
  assert.doesNotMatch(r.prompt, /nave espacial/);
  assert.equal(r.fonteIntacta, true);
  assert.equal(r.tokensMedidos, null);
  assert.ok(r.promptTokensEstimados < r.prompt.length);
  assert.equal(r.cachePrefixo, 'prefixo-estavel-sem-prova-kv');
});

test('prompt: contexto estourado nao corta fonte nem chama Qwen', () => {
  const fonte = 'あ'.repeat(900);
  const r = montarPromptRevisaoQwen({ fonte, rascunho: 'rascunho' });
  assert.equal(r.cabe, false);
  assert.equal(r.prompt, null);
  assert.equal(r.motivo, 'contexto-estourado-sem-corte');
  assert.equal(r.fonteIntacta, true);
});

test('validador deterministico confere glossario presente na fonte', () => {
  assert.deepEqual(
    validarRevisao('Ele chegou com 3 pessoas.', '彼は3人と来た。',
      'Ele veio com 3 pessoas.', 'Brazilian Portuguese', '彼 = ele'),
    { ok: true, motivo: 'ok' });
  assert.equal(validarRevisao('Chegou com 3 pessoas.', '彼は3人と来た。',
    'Ele veio com 3 pessoas.', 'Brazilian Portuguese', '彼 = ele').motivo,
    'glossario-perdido:ele');
});

test('retry: so invalido, teto de duas tentativas', () => {
  assert.equal(planoRetryRevisaoQwen({ ok: true }, 1).retry, false);
  assert.equal(planoRetryRevisaoQwen({ ok: false, motivo: 'vazia' }, 1).retry, true);
  assert.equal(planoRetryRevisaoQwen({ ok: false, motivo: 'vazia' }, 2).retry, false);
});

test('cascata: invalida ganha um retry reforcado e valida', async () => {
  const prompts = [];
  const r = await cascataNllbQwen({ fonte: '彼は3人と来た。',
    destino: 'Brazilian Portuguese', glossario: '彼 = ele',
    rascunhar: async () => 'Ele veio com 3 pessoas.',
    descarregarRascunho: async () => ({ confirmado: true }),
    revisar: async prompt => { prompts.push(prompt);
      return prompts.length === 1 ? 'Chegou com pessoas.'
        : 'Ele chegou com 3 pessoas.'; } });
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /glossario-perdido|numero-perdido/);
  assert.equal(r.texto, 'Ele chegou com 3 pessoas.');
  assert.equal(r.tentativasQwen, 2);
  assert.equal(r.retryQwen, 1);
});

test('cascata: valida nao repete; invalida duas vezes para no teto', async () => {
  let validas = 0;
  await cascataNllbQwen({ fonte: '彼は来た。', rascunhar: async () => 'Ele veio.',
    descarregarRascunho: async () => ({ confirmado: true }),
    revisar: async () => { validas++; return 'Ele chegou.'; } });
  assert.equal(validas, 1);
  let invalidas = 0;
  const r = await cascataNllbQwen({ fonte: '彼は3人と来た。',
    rascunhar: async () => 'Ele veio com 3 pessoas.',
    descarregarRascunho: async () => ({ confirmado: true }),
    revisar: async () => { invalidas++; return 'Chegou.'; } });
  assert.equal(invalidas, 2);
  assert.equal(r.texto, 'Ele veio com 3 pessoas.');
  assert.equal(r.tentativasQwen, 2);
});

test('diario registra integradora 8-10', async () => {
  const d = await readFile(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.match(d, /Integradora níveis 8–10/);
});
