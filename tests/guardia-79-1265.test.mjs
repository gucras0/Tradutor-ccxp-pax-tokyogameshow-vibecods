import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { guardiaoLiberarFecharParada, checkpointLote512,
  pararSeguroObservadora } from '../assets/manga-page-pipeline.js';

// Guardia 7-9 auditada: array vazio nao prova liberado; ordem real
// checkpoint confirmado -> unload aguardado e confirmado ->
// janela close/release -> contexto. Fechar so Gustavo decide;
// parada segura nao fecha ticket. Memoria/medicao: null.
const cp = checkpointLote512({ escopo: 'obra-sintetica', total: 512,
  indice: 8, janelaResidente: 1, confirmado: true });
const geo = { largura: 800, altura: 1200, regioes: [] };

test('liberar: ordem checkpoint, unload confirmado, janela, contexto', async () => {
  const ordem = [];
  const janela = { carregada: true,
    imagens: [{ close() { ordem.push('janela'); } }] };
  const contexto = { ativo: true };
  const r = await guardiaoLiberarFecharParada({ comando: 'liberar',
    janela, contexto, checkpoint: cp, ...geo,
    descarregarMotor: async () => { ordem.push('motor');
      return { confirmado: true, estado: 'descarregado' }; } });
  assert.deepEqual(ordem, ['motor', 'janela']);
  assert.equal(r.liberado, true);
  assert.equal(r.motorDesligado, true);
  assert.equal(r.janelaVazia, true);
  assert.equal(r.contextoLimpo, true);
  assert.equal(contexto.ativo, false);
  assert.equal(r.paradaSegura, true);
  assert.equal(r.fechamentoPermitido, false);
  assert.equal(r.memoriaLiberadaMB, null);
  assert.equal(r.medido, null);
});

test('liberar: sem checkpoint ou unload nao confirmado, nada some', async () => {
  for (const [checkpoint, descarga, motivo] of [
    [null, { confirmado: true }, 'liberar-sem-checkpoint-confirmado'],
    [cp, { confirmado: false, erro: 'worker nao respondeu' },
      'descarregar-motor-nao-confirmado'],
    [cp, null, 'descarregar-motor-ausente']]) {
    const janela = { carregada: true, imagens: [{ close() {} }] };
    const contexto = { ativo: true };
    const r = await guardiaoLiberarFecharParada({ comando: 'liberar',
      janela, contexto, checkpoint, ...geo,
      descarregarMotor: descarga ? async () => descarga : null });
    assert.equal(r.liberado, false);
    assert.equal(r.motivo, motivo);
    assert.equal(r.paradaSegura, false);
    assert.equal(janela.imagens.length, 1);
    assert.equal(contexto.ativo, true);
  }
  // Array ja vazio, sozinho, nao e prova de liberacao.
  const vazio = await guardiaoLiberarFecharParada({ comando: 'liberar',
    janela: { carregada: false, imagens: [] }, contexto: { ativo: false },
    checkpoint: null, ...geo, descarregarMotor: null });
  assert.equal(vazio.liberado, false);
  assert.equal(vazio.paradaSegura, false);
});

test('fechar: so Gustavo, ticket aberto, decisao fechar', async () => {
  const base = { comando: 'fechar', checkpoint: cp, ...geo,
    janela: { imagens: [] }, contexto: { ativo: false },
    descarregarMotor: async () => ({ confirmado: true }) };
  const ia = await guardiaoLiberarFecharParada(
    { ...base, ator: 'ia', decisao: 'fechar', ticketAberto: true });
  assert.equal(ia.fechamentoPermitido, false);
  assert.equal(ia.decisaoRespeitada, true);
  const g = await guardiaoLiberarFecharParada(
    { ...base, ator: 'gustavo', decisao: 'fechar', ticketAberto: true });
  assert.equal(g.fechamentoPermitido, true);
  const semDecisao = await guardiaoLiberarFecharParada(
    { ...base, ator: 'gustavo', decisao: 'continuar', ticketAberto: true });
  assert.equal(semDecisao.fechamentoPermitido, false);
  const jaFechado = await guardiaoLiberarFecharParada(
    { ...base, ator: 'gustavo', decisao: 'fechar', ticketAberto: false });
  assert.equal(jaFechado.fechamentoPermitido, false);
});

test('pararSeguro: unload nao confirmado nao vira parado', async () => {
  const janela = { carregada: true, imagens: [{ close() {} }] };
  const r = await pararSeguroObservadora({ comando: 'parar', janela,
    escopo: 'obra-sintetica', total: 512, indice: 8,
    gravarCheckpoint: async () => true,
    descarregarMotor: async () => ({ confirmado: false,
      erro: 'timeout' }) });
  assert.equal(r.ok, false);
  assert.equal(r.parado, false);
  assert.equal(r.motorDescarregado, false);
  assert.equal(r.motivo, 'descarregar-motor-nao-confirmado');
});

test('diario entrada guardia 7-9', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Guardiã níveis 7–9'));
  assert.ok(d.includes('array vazio'));
});
