import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { passagemEntreMotores, fecharFluxoCascata }
  from '../assets/nllb-qwen-cascata.js';

test('passagem: checkpoint confirmado antes de descarregar NLLB', async () => {
  const ordem = [];
  const r = await passagemEntreMotores({
    gravarCheckpoint: async () => { ordem.push('checkpoint'); return true; },
    descarregarAnterior: async () => { ordem.push('unload'); return { confirmado: true }; } });
  assert.deepEqual(ordem, ['checkpoint', 'unload']);
  assert.equal(r.ok, true); assert.equal(r.unicoMotor, true);
  assert.equal(r.motorAnteriorDescarregado, true);
});

test('passagem: checkpoint nao confirmado nao descarrega nem sobe Qwen', async () => {
  let unload = 0;
  const r = await passagemEntreMotores({
    gravarCheckpoint: async () => false,
    descarregarAnterior: async () => { unload++; return { confirmado: true }; } });
  assert.equal(unload, 0); assert.equal(r.ok, false);
  assert.equal(r.motivo, 'checkpoint-entre-motores-nao-confirmado');
});

test('passagem: unload nao confirmado nao finge liberado', async () => {
  const r = await passagemEntreMotores({
    gravarCheckpoint: async () => true,
    descarregarAnterior: async () => ({ confirmado: false, erro: 'dispose-falhou' }) });
  assert.equal(r.ok, false);
  assert.equal(r.motorAnteriorDescarregado, false);
  assert.equal(r.motivo, 'descarregar-nllb-nao-confirmado');
});

test('fechar fluxo: checkpoint, unload confirmado, so entao janela', async () => {
  const janela = { carregada: true, imagens: [{ close() {} }] };
  const r = await fecharFluxoCascata({ janela,
    gravarCheckpoint: async () => true,
    descarregarMotor: async () => ({ confirmado: true }) });
  assert.equal(r.ok, true); assert.equal(r.parado, true);
  assert.equal(r.janelaDescarregada, true);
  assert.equal(r.memoriaLiberadaMB, null);
  assert.deepEqual(janela.imagens, []);
  const janela2 = { carregada: true, imagens: [1] };
  const r2 = await fecharFluxoCascata({ janela: janela2,
    gravarCheckpoint: async () => true,
    descarregarMotor: async () => ({ confirmado: false }) });
  assert.equal(r2.ok, false); assert.deepEqual(janela2.imagens, [1]);
});

test('produto: unload NLLB devolve confirmacao e rascunho vira checkpoint', async () => {
  const local = await readFile(new URL('../assets/local-ia.js', import.meta.url), 'utf8');
  const cascata = await readFile(new URL('../assets/nllb-qwen-cascata.js', import.meta.url), 'utf8');
  assert.match(local, /confirmado:false/);
  assert.match(cascata, /nllb-rascunho-checkpoint-entre-motores/);
  assert.match(cascata, /descargaNllb\?\.confirmado===false/);
});

test('diario registra integradora 5-7', async () => {
  const d = await readFile(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.match(d, /Integradora níveis 5–7/);
});
