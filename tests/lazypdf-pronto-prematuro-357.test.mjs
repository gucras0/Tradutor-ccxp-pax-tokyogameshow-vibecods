// lazyPdf (auditoria ChatGPT 17/12/2026): tradução completa com
// deferPdf não é Pronto antes de o PDF existir e passar pela
// última porta; download/ZIP não entregam PDF inválido/vazio.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { downloadOnDemand, materializeSequentially, nextStep }
  from '../assets/basico.js';
import { finalReadyDecision } from '../assets/gate.js';

const pdf = new TextEncoder().encode('%PDF-1.7 lazy valido');
const hooks = events => ({
  createUrl: () => { events.push('url'); return 'blob:fake'; },
  revokeUrl: () => {}, trigger: (u, n) => events.push('trigger:' + n),
  yieldFn: async () => {}, schedule: () => {} });

// PDF inválido sob demanda: nem URL, nem download.
{
  const events = [];
  await assert.rejects(downloadOnDemand(
    { name: 'livro.pdf', type: 'application/pdf',
      make: async () => new TextEncoder().encode('nao-pdf') },
    hooks(events)), /prova física \(pdf\)/);
  assert.deepEqual(events, [], 'PDF inválido não baixa');
}
// Artefato vazio sob demanda: idem.
{
  const events = [];
  await assert.rejects(downloadOnDemand(
    { name: 'livro.pdf', type: 'application/pdf',
      make: async () => new Uint8Array() },
    hooks(events)), /vazio|inválido/);
  assert.deepEqual(events, [], 'artefato vazio não baixa');
}
// PDF válido sob demanda: baixa uma vez.
{
  const events = [];
  const r = await downloadOnDemand(
    { name: 'livro.pdf', type: 'application/pdf',
      make: async () => pdf }, hooks(events));
  assert.equal(r.bytes, pdf.length);
  assert.deepEqual(events, ['url', 'trigger:livro.pdf']);
}
// ZIP sequencial: PDF inválido vira falha nomeada, fora do ZIP.
{
  const files = await materializeSequentially([
    { name: 'x.pdf', make: async () => new Uint8Array([1]) },
    { name: 'y.txt', make: async () => new TextEncoder().encode('ok') },
  ], { yieldFn: async () => {} });
  assert.deepEqual(files.map(f => f.name), ['y.txt']);
  assert.match(files.failures.join(' '), /x\.pdf.*prova física/);
}
// deferPdf: sem artefato gerado, decisão final não é Pronto e a
// frase diz que o arquivo ainda não foi gerado.
{
  const d = finalReadyDecision({ outs: [
    { name: 'livro.pdf', make: async () => pdf }], failures: [] });
  assert.equal(d.ready, false);
  assert.deepEqual(d.reasons, ['artefato ainda não gerado']);
  assert.doesNotMatch(nextStep({ done: true }), /Pronto/);
  assert.match(nextStep({ done: true }), /ainda não gerado/);
}
// Estrutural: lazyPdf passa pela mesma última porta antes de
// anunciar/retornar; nenhuma frase parcial se chama Pronto.
const basico = await readFile(
  new URL('../assets/basico.js', import.meta.url), 'utf8');
const lazy = basico.slice(basico.indexOf('const lazyPdf'),
  basico.indexOf('const lazyText'));
assert.match(lazy, /assertDeliveredExportFiles\(\[\{ name: fileName, data: bytes \}\], 1\)/,
  'lazyPdf confere o artefato na última porta');
assert.ok(lazy.indexOf('assertDeliveredExportFiles') <
  lazy.indexOf("exportedPdfReady(project, bytes)"),
  'conferência antes do anúncio de PDF pronto');
assert.doesNotMatch(basico, /PDF parcial pronto|Parcial pronto:/,
  'parcial não se chama Pronto');
assert.doesNotMatch(basico, /suffix: ' \(pronto\)'/,
  'saída guardada após Parar não nasce rotulada pronta');
assert.match(basico, /arquivo ainda não gerado; baixa aí embaixo/,
  'fila sob demanda diz que o arquivo ainda não existe');
console.log('lazypdf-pronto-prematuro-357 OK');
