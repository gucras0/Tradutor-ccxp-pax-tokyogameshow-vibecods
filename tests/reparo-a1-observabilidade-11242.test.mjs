// A1 observabilidade do reparo: metadados efêmeros, decisão intacta.
import assert from 'node:assert';
import { createProject, verifyFixLoop } from '../assets/api.js';
import { sanitizeLogEntry, logEvent, createUnifiedLog } from '../assets/terminal.js';

const glossary = [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'SWADE PT-BR', gender: '' }];
const page = 'The Seasoned hero rolls 2d6+2 with the weapon and the armor in this long page of rules text for the table.';
const good = '<!-- página 1 -->\nO herói Experiente rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.';
const bad = 'O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.';
const mk = translation => { const p = createProject({ pages: [page], glossary, pagesPerPart: 1 }); p.parts[0].translation = translation; p.pendingRepair = [1]; return p; };
const reply = text => async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

// Aceito: tentativa + resumo, qa antes/depois, fetches via onAttempt.
{
  const events = []; let attempts = 0;
  const project = mk(bad);
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', fetchImpl: reply(good),
    onAttempt: () => attempts++, onProgress: e => events.push(e) });
  const t = events.find(e => e.phase === 'reparo-tentativa');
  const r = events.find(e => e.phase === 'reparo-resumo');
  assert.ok(t, 'reparo-tentativa ausente'); assert.ok(r, 'reparo-resumo ausente');
  assert.equal(t.despachada, 1); assert.equal(t.candidato, 1); assert.equal(t.aceito, 1);
  assert.ok(t.qaAntes > 0); assert.equal(t.qaDepois, 0); assert.equal(t.motivo, 'qa_reduziu');
  assert.equal(t.fetches, 1); assert.equal(attempts, 1, 'onAttempt do chamador preservado 1x');
  assert.equal(r.partesTentadas, 1); assert.equal(r.aiCalls, 1); assert.equal(r.fetches, 1);
  assert.equal(r.candidatosAvaliados, 1); assert.equal(r.elegiveisNaoTentadas, 0);
  assert.equal(r.verifyFixOk, 1); assert.equal(loop.ok, true);
  // sanitize preserva A1 e não vaza texto/chave
  const s = sanitizeLogEntry('reparo-tentativa', { ...t, what: 'segredo', apiKey: 'x' });
  assert.equal(s.data.qaAntes, t.qaAntes); assert.equal(s.data.motivo, 'qa_reduziu');
  assert.equal(s.data.apiKey, undefined);
  assert.ok(logEvent('pt', 'reparo-tentativa', s.data).includes('qa_reduziu'));
  const log = createUnifiedLog(); log.push('reparo-tentativa', t); log.push('reparo-resumo', r);
  assert.equal(log.list().length, 2);
}
// Rejeitado sem melhoria: evento existe, aceito=0.
{
  const events = []; const project = mk(bad);
  await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', fetchImpl: reply(bad), onProgress: e => events.push(e) });
  const t = events.find(e => e.phase === 'reparo-tentativa');
  assert.ok(t); assert.equal(t.aceito, 0); assert.equal(t.motivo, 'sem_melhoria');
  assert.equal(project.parts[0].translation, bad);
}
// Sem provedor: resumo com motivo, qaDepois ausente, zero despacho.
{
  const events = []; const project = mk(bad);
  await verifyFixLoop(project, { onProgress: e => events.push(e) });
  const r = events.find(e => e.phase === 'reparo-resumo');
  assert.ok(r, 'resumo sem provedor ausente');
  assert.equal(r.motivoRodada, 'sem_provedor'); assert.equal(r.aiCalls, 0); assert.equal(r.fetches, 0);
  assert.ok(r.elegiveisNaoTentadas >= 1);
}
// Abort: resumo em finally, motivo abortado.
{
  const events = []; const project = mk(bad);
  const err = Object.assign(new Error('abortado'), { code: 'aborted' });
  await assert.rejects(verifyFixLoop(project, { provider: 'gemini', apiKey: 'x',
    fetchImpl: async () => { throw err; }, onProgress: e => events.push(e) }));
  const r = events.find(e => e.phase === 'reparo-resumo');
  assert.ok(r, 'resumo abort ausente'); assert.equal(r.motivoRodada, 'abortado');
}
console.log('reparo-a1-observabilidade-11242 ok');
