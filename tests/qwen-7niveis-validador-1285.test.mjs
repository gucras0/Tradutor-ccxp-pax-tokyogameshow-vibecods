// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarRevisao, cascataNllbQwen } from '../assets/nllb-qwen-cascata.js';

test('validador Qwen barra think, metadado e linhas mudadas', () => {
  assert.equal(validarRevisao('<think>pensando</think>Ele veio.', '彼は来た', 'Ele veio.').motivo, 'think-vazado');
  assert.equal(validarRevisao('Ele veio. continuity=1', '彼は来た', 'Ele veio.').motivo, 'metadado-vazado');
  assert.equal(validarRevisao('Ele veio.\nEle ficou.', '彼は来た', 'Ele veio.').motivo, 'linhas-mudaram');
  assert.equal(validarRevisao('Ele veio.', '彼は来た', 'Ele veio.').ok, true);
});

test('validador numeracao, cabe e japones exceto SFX manter', () => {
  // Rascunho numerado: revisao tem que manter a numeracao linha a linha.
  assert.equal(validarRevisao('Ele veio.\nEle ficou.', 'a\nb',
    '1. Ele veio.\n2. Ele ficou.').motivo, 'numeracao-mudou');
  assert.equal(validarRevisao('1. Ele veio.\n2. Ele ficou.', 'a\nb',
    '1. Ele veio.\n2. Ele ficou.').ok, true);
  // Cabe no destino: callback do plano ou teto de caracteres por linha.
  assert.equal(validarRevisao('Ele veio correndo muito.', '彼は来た',
    'Ele veio.', 'Brazilian Portuguese', '',
    { caben: linhas => linhas.every(l => l.length <= 12) }).motivo, 'nao-cabe');
  assert.equal(validarRevisao('Ele veio.', '彼は来た', 'Ele veio.',
    'Brazilian Portuguese', '', { maxCharsPorLinha: 20 }).ok, true);
  // Kana sobrando em balao reprova; onomatopeia manter/desenhada nao.
  assert.equal(validarRevisao('Ele veio ドン', '彼は来た ドン',
    'Ele veio BUM', 'Brazilian Portuguese').motivo, 'residuo-japones');
  assert.equal(validarRevisao('BUM ドン', 'ドン', 'BUM ドン',
    'Brazilian Portuguese', '', { politicaSfx: 'manter' }).ok, true);
  assert.equal(validarRevisao('BUM ドン', 'ドン', 'BUM ドン',
    'Brazilian Portuguese', '',
    { politicaSfx: 'desenhada-legenda-rodape' }).ok, true);
});

test('revisao com metadado cai no rascunho NLLB nomeado', async () => {
  const r = await cascataNllbQwen({ fonte: '彼は来た', destino: 'Brazilian Portuguese',
    rascunhar: async () => 'Ele veio.', descarregarRascunho: async () => {},
    revisar: async () => 'Ele veio. weak=1' });
  assert.equal(r.texto, 'Ele veio.');
  assert.equal(r.quemTrabalhou, 'nllb-rascunho-fallback-revisao-invalida');
  assert.equal(r.motivo, 'metadado-vazado');
});
