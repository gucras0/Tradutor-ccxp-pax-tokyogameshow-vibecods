// Rodízio equilibrado de chaves (16/12/2026, ordem do Gustavo:
// "rodiziar chaves em espera, sem queimar lotada"): 429 pausa o
// GRUPO provedor+endpoint+modelo inteiro, reserva de outro grupo
// continua sem esperar, sem reserva espera o Retry-After (2s é
// 2s, sem piso de 30s nem soma dobrada), retoma sem refazer a
// parte pronta. Tela diz "chave X em espera; outra chave em uso"
// ou "todas as chaves aguardando". Mock determinístico, sem rede.
import assert from 'node:assert/strict';
import { createProject, automateTranslation, verifyFixLoop } from '../assets/api.js';

const page = (i, rep = 80) => `Pagina ${i} texto suficiente para traduzir conferir numero ${i}. `.repeat(rep);
const book8 = () => Array.from({ length: 8 }, (_, i) => page(i + 1)); // 3 partes
const err429 = () => ({ ok: false, status: 429,
  headers: { get: h => /retry-after/i.test(h) ? '2' : null },
  json: async () => ({ error: { message: 'limit' } }) });
const gemOk = text => ({ ok: true, status: 200, headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) });
const oaOk = text => ({ ok: true, status: 200, headers: { get: () => null },
  json: async () => ({ choices: [{ message: { content: text }, finish_reason: 'stop' }] }) });
const pronto = 'Parte pronta guardada, nao refazer. ' + 'palavra '.repeat(80);
const mkProject = () => { const pr = createProject({ pages: book8(), glossary: [] });
  assert.equal(pr.parts.length, 3);
  pr.parts[0].translation = pronto; pr.parts[0].status = 'conferida';
  return pr; };

// 1) Grupo pausado + reserva independente: irmã não queima.
{
  const pr = mkProject();
  let gemini = 0, reserva = 0;
  const sleeps = [], progress = [];
  await automateTranslation(pr, { targetLanguage: 'português brasileiro',
    provider: 'gemini', apiKey: 'g1', concurrency: 1, maxFixRounds: 0,
    onProgress: p => progress.push(p),
    keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' },
      { provider: 'openrouter', apiKey: 'o1' }],
    sleepImpl: async ms => { sleeps.push(ms); },
    fetchImpl: async url => {
      if (String(url).includes('googleapis')) { gemini++; return err429(); }
      reserva++; return oaOk('Traduzido pela reserva com texto suficiente. ' + 'palavra '.repeat(80)); } });
  assert.equal(gemini, 1, 'grupo Gemini pausado: irmã não despacha no cooldown');
  assert.equal(reserva, 2, 'reserva independente faz as 2 partes que faltam');
  assert.deepEqual(sleeps.filter(ms => ms > 0), [], 'sem espera: outra chave em uso');
  assert.equal(pr.parts[0].translation, pronto, 'pronta não refeita');
  assert.equal(pr.parts.filter(p => p.translation).length, 3);
  assert.ok(progress.some(p => /chave gemini em espera.*outra chave em uso/.test(p.status || '')),
    'tela não diz chave em espera/outra em uso: ' + JSON.stringify(progress.map(p => p.status)));
  console.log('ok grupo pausado + reserva independente', { gemini, reserva, sleeps });
}

// 2) Sem reserva: todas aguardam o Retry-After e retomam.
{
  const pr = mkProject();
  const events = [], progress = [];
  let gemini = 0;
  await automateTranslation(pr, { targetLanguage: 'português brasileiro',
    provider: 'gemini', apiKey: 'g1', concurrency: 1, maxFixRounds: 0,
    keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' }],
    onProgress: p => progress.push(p),
    sleepImpl: async ms => { events.push(['sleep', ms]); },
    fetchImpl: async (url, init) => {
      gemini++; events.push(['fetch', gemini]);
      if (gemini === 1) return err429();
      return gemOk('Traduzido depois da espera com texto suficiente. ' + 'palavra '.repeat(80)); } });
  const waitedBeforeSecond = events.slice(0, events.findIndex(e => e[0] === 'fetch' && e[1] === 2))
    .filter(e => e[0] === 'sleep').reduce((n, e) => n + e[1], 0);
  assert.equal(gemini, 3, '1 lotada + 2 partes depois da espera');
  assert.ok(waitedBeforeSecond >= 1900 && waitedBeforeSecond <= 3000,
    `Retry-After 2s manda, sem piso 30s nem dobra: esperou ${waitedBeforeSecond}ms`);
  assert.equal(pr.parts[0].translation, pronto, 'pronta não refeita');
  assert.equal(pr.parts.filter(p => p.translation).length, 3);
  assert.ok(progress.some(p => /todas as chaves aguardando/.test(p.status || '')),
    'tela não diz todas aguardando: ' + JSON.stringify(progress.map(p => p.status)));
  console.log('ok Retry-After manda, sem travar', { gemini, waitedBeforeSecond, events });
}

// 3) Sem keyPool: grupo pausado também na cadeia primária→reservas.
{
  const pr = mkProject();
  let gemini = 0, reserva = 0;
  await automateTranslation(pr, { targetLanguage: 'português brasileiro',
    provider: 'gemini', apiKey: 'g1', concurrency: 1, maxFixRounds: 0,
    alternates: [{ provider: 'gemini', apiKey: 'g2' }, { provider: 'openrouter', apiKey: 'o1' }],
    sleepImpl: async () => {},
    fetchImpl: async url => {
      if (String(url).includes('googleapis')) { gemini++; return err429(); }
      reserva++; return oaOk('Traduzido pela reserva com texto suficiente. ' + 'palavra '.repeat(80)); } });
  assert.equal(gemini, 1, 'sem pool: irmã do grupo pausado não despacha');
  assert.equal(reserva, 2);
  assert.equal(pr.parts[0].translation, pronto, 'pronta não refeita');
  assert.equal(pr.parts.filter(p => p.translation).length, 3);
  console.log('ok sem pool grupo pausado', { gemini, reserva });
}

// 4) Reparo: reserva independente assume sem espera, irmã não queima
// (callback stub esfria só a chave que falhou de propósito:
// verifyFixLoop tem que pausar o grupo sozinho).
{
  const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
  const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
  const good = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
  const project = { parts: [{ source: `<!-- página 1 -->\n${src}`,
    translation: bad, start: 1, end: 1, status: 'com problema' }],
    pages: [src], glossary: [], targetLanguage: 'português brasileiro' };
  let gemini = 0, reserva = 0;
  const sleeps = [], progress = [];
  const keyStats = [0, 1, 2].map(() => ({ disabled: false, cooldownUntil: 0, inflight: 0, aimd: 2 }));
  await verifyFixLoop(project, { provider: 'gemini', apiKey: 'g1',
    targetLanguage: 'português brasileiro',
    keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' },
      { provider: 'openrouter', apiKey: 'o1' }],
    keyStats,
    sleepImpl: async ms => { sleeps.push(ms); },
    onProgress: p => progress.push(p),
    onKeyFailure: f => { if (keyStats[f.poolIndex])
      keyStats[f.poolIndex].cooldownUntil = Date.now() + 30000; },
    fetchImpl: async url => {
      if (String(url).includes('googleapis')) { gemini++; return err429(); }
      reserva++; return oaOk(`<!-- página 1 -->\n${good}`); } });
  assert.equal(gemini, 1, 'reparo: irmã do grupo lotado não despacha');
  assert.equal(reserva, 1, 'reparo: reserva independente corrige');
  assert.deepEqual(sleeps.filter(ms => ms > 0), [], 'reparo sem espera com reserva viva');
  assert.match(project.parts[0].translation, /dragão antigo/);
  assert.ok(progress.some(p => /chave gemini em espera.*outra chave em uso no reparo/.test(p.status || '')),
    'tela do reparo não diz chave em espera/outra em uso');
  console.log('ok reparo reserva sem espera', { gemini, reserva, sleeps });
}
console.log('chaves-espera-equilibrado-321 ok');
