// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { cascataNllbQwen, promptRevisaoQwen, validarRevisao,
  CASCATA_META } from '../assets/nllb-qwen-cascata.js';

test('meta nomeia licencas e tamanhos, sem prometer campo', () => {
  assert.equal(CASCATA_META.nllb.licenca, 'CC-BY-NC-4.0');
  assert.equal(CASCATA_META.qwen.licenca, 'Apache-2.0');
  assert.ok(CASCATA_META.nllb.bytesAprox > 0);
  assert.equal(CASCATA_META.campo, 'nao-provado');
});

test('sequencial: rascunha, descarrega NLLB, so entao Qwen revisa', async () => {
  const ordem = [];
  const r = await cascataNllbQwen({
    fonte: '彼は3人と来た。', origem: 'Japanese', destino: 'Brazilian Portuguese',
    rascunhar: async () => { ordem.push('nllb'); return 'Ele veio com 3 pessoas.'; },
    descarregarRascunho: async () => { ordem.push('descarrega'); },
    revisar: async prompt => { ordem.push('qwen');
      assert.match(prompt, /Ele veio com 3 pessoas/);
      assert.match(prompt, /彼は3人と来た/);
      return 'Ele chegou acompanhado de 3 pessoas.'; },
  });
  assert.deepEqual(ordem, ['nllb', 'descarrega', 'qwen']);
  assert.equal(r.texto, 'Ele chegou acompanhado de 3 pessoas.');
  assert.equal(r.quemTrabalhou, 'nllb-rascunho+qwen06-revisao');
});

test('Qwen invalida (perde numero): fallback nomeado fica rascunho NLLB', async () => {
  const r = await cascataNllbQwen({
    fonte: '彼は3人と来た。', destino: 'Brazilian Portuguese',
    rascunhar: async () => 'Ele veio com 3 pessoas.',
    descarregarRascunho: async () => {},
    revisar: async () => 'Ele veio com pessoas.',
  });
  assert.equal(r.texto, 'Ele veio com 3 pessoas.');
  assert.equal(r.quemTrabalhou, 'nllb-rascunho-fallback-revisao-invalida');
});

test('NLLB falha: Qwen sozinha nomeada; Qwen falha: rascunho nomeado', async () => {
  const a = await cascataNllbQwen({ fonte: 'x', destino: 'English',
    rascunhar: async () => { throw new Error('sem gpu'); },
    descarregarRascunho: async () => {},
    revisar: async () => 'only qwen' });
  assert.equal(a.quemTrabalhou, 'qwen06-sozinha-fallback-nllb-falhou');
  const b = await cascataNllbQwen({ fonte: 'x', destino: 'English',
    rascunhar: async () => 'draft', descarregarRascunho: async () => {},
    revisar: async () => { throw new Error('oom'); } });
  assert.equal(b.texto, 'draft');
  assert.equal(b.quemTrabalhou, 'nllb-rascunho-fallback-qwen-falhou');
});

test('validarRevisao rejeita eco, residuo CJK e vazio', () => {
  assert.equal(validarRevisao('', 'a', 'b').ok, false);
  assert.equal(validarRevisao('彼は来た', '彼は来た', 'Ele veio').ok, false);
  assert.equal(validarRevisao('Ele veio 彼は', '彼は来た', 'Ele veio').ok, false);
  assert.equal(validarRevisao('Ele veio.', '彼は来た', 'Ele veio.').ok, true);
  assert.match(promptRevisaoQwen({ fonte: 'a', rascunho: 'b',
    destino: 'English' }), /only the revised translation/i);
});
