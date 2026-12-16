import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, automateTranslation, buildPrompt, promptComposition } from '../assets/api.js';
import { createTrailingSaver, partsForCheckpoint } from '../assets/basico.js';
import { sinaisDoLog, progressoTicketGuardado } from '../assets/sensores-ticket.js';
import { stageOf, logEvent } from '../assets/terminal.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const dst = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
const ok = text => ({ ok: true, status: 200, headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) });
const err = (status, retryAfter = null) => ({ ok: false, status,
  headers: { get: n => n.toLowerCase() === 'retry-after' ? retryAfter : null },
  json: async () => ({ error: { message: status === 429 ? 'rate limit' : 'high demand' } }) });
const mk = (total, ready) => {
  const pr = createProject({ pages: [src], glossary: [] });
  pr.parts = Array.from({ length: total }, (_, i) => ({ index: i, start: i + 1, end: i + 1,
    source: `<!-- página ${i + 1} -->\nChapter ${i + 1}. ${src}`,
    translation: i < ready ? `<!-- página ${i + 1} -->\nCapítulo ${i + 1}. ${dst}` : '',
    status: i < ready ? 'conferida' : 'pendente', report: '' }));
  pr.pages = Array.from({ length: total }, () => src);
  return pr;
};

// #74: 81/88 prontas, 7 faltantes lotam nas 3 primeiras ondas e
// liberam na seguinte. Retoma sozinho, só chama as 7, nunca regasta 81.
{
  const pr = mk(88, 81); let calls = 0; const waits = [];
  const fetchImpl = async () => { calls++; return calls <= 21 ? err(503) : ok(`<!-- página 82 -->\n${dst}`); };
  await automateTranslation(pr, {targetLanguage:'português brasileiro', provider: 'gemini', apiKey: 'x',
    keyPool: [{ provider: 'gemini', apiKey: 'x' }], fetchImpl, maxFixRounds: 0,
    concurrency: 7, sleepImpl: async () => {},
    onProgress: p => { if (p.phase === 'esperando-limite') waits.push(p); } });
  assert.equal(pr.parts.filter(p => p.translation).length, 88, 'não fechou 88/88 sozinho');
  assert.equal(calls, 28, 'regastou pronta ou não retentou só as 7: ' + calls);
  assert.ok(waits.length && waits.every(p => p.waitMs > 0), 'espera sem contagem visível');
}

// #74 Retry-After: provedor pediu 120s; onda não zera cooldown nem
// redispacha em 20/45s queimando as tentativas.
{
  const pr = mk(2, 1); let calls = 0; const waits = [];
  const fetchImpl = async () => { calls++; return calls === 1 ? err(429, '120') : ok(`<!-- página 2 -->\n${dst}`); };
  await automateTranslation(pr, {targetLanguage:'português brasileiro', provider: 'gemini', apiKey: 'x',
    keyPool: [{ provider: 'gemini', apiKey: 'x' }], fetchImpl, maxFixRounds: 0,
    sleepImpl: async () => {},
    onProgress: p => { if (p.phase === 'esperando-limite') waits.push(p); } });
  assert.ok(waits.some(p => p.waitMs >= 120000), 'Retry-After 120 ignorado: ' + JSON.stringify(waits.map(p => p.waitMs)));
  assert.ok(waits.some(p => p.statusCode === 429), 'sinal de espera sem status 429');
}

// #74 portão chave única: várias pendentes esperando cooldown têm
// sinal esperando-limite, não silêncio com partesVoo=0.
{
  const pr = mk(88, 81); let calls = 0; const waits = [];
  const fetchImpl = async () => { calls++; return calls <= 7 ? err(429) : ok(`<!-- página 82 -->\n${dst}`); };
  await automateTranslation(pr, {targetLanguage:'português brasileiro', provider: 'gemini', apiKey: 'x',
    keyPool: [{ provider: 'gemini', apiKey: 'x' }], fetchImpl, maxFixRounds: 0,
    concurrency: 7, sleepImpl: async () => {},
    onProgress: p => { if (p.phase === 'esperando-limite') waits.push(p); } });
  assert.ok(waits.length, 'espera do portão silenciosa');
  assert.equal(pr.parts.filter(p => p.translation).length, 88);
}

// Checkpoint/Cópia: parte pronta em memória (inclusive com problema
// trecho longo) entra no guardado; só cópia exata/marcador-só fica fora.
{
  const projectParts = Array.from({ length: 88 }, (_, i) => ({
    source: `<!-- página ${i + 1} -->\n${src.repeat(4)}`,
    translation: i < 81 ? `<!-- página ${i + 1} -->\n${dst}` : '',
    report: i >= 51 && i < 81 ? 'Trecho longo sem traduzir: 20% da parte idêntico ao original.' : '' }));
  const saved = Array.from({ length: 88 }, (_, i) => i < 51 ? `<!-- página ${i + 1} -->\n${dst}` : '');
  const merged = partsForCheckpoint(saved, projectParts);
  assert.equal(merged.filter(t => t.replace(/<!--[^>]*-->/g, '').trim()).length, 81,
    'checkpoint/Cópia perdeu prontas em memória: 81 virou guardado menor');
}

// Saver: gravação lenta não enfileira N checkpoints do livro inteiro;
// no máximo a atual + uma trailing com o estado mais novo.
{
  let runs = 0, release;
  const saver = createTrailingSaver(async () => { runs++;
    if (runs === 1) await new Promise(r => { release = r; }); },
    { intervalMs: 1, now: () => Date.now() });
  const first = saver.request(true);
  await new Promise(r => setTimeout(r, 5));
  const pending = [saver.request(false), saver.request(false), saver.request(true), saver.request(false)];
  release(); await first; await Promise.all(pending);
  assert.ok(runs <= 2, 'saver enfileirou checkpoints: ' + runs);
}

// Sensores: log renderizado real conta 429/503/longTasks.
{
  const log = [
    logEvent('pt', 'wait-limit', { waitMs: 34000, attempt: 1, statusCode: 429 }),
    logEvent('pt', 'api-error', { part: 82, total: 88, status: 503, code: 'server', ms: 10 }),
    logEvent('pt', 'longtask', { pages: 520, ms: 68117, maxMs: 2241 }),
  ].join('\n');
  const s = sinaisDoLog(log);
  assert.ok(s.erros429 >= 1, '429 zerado no sensor: ' + log);
  assert.ok(s.erros5xx >= 1, '503 zerado no sensor');
  assert.equal(s.longTasks, 520, 'longTasks não lê a contagem renderizada');
  assert.equal(s.ultimoSinal, 'provedor');
}
assert.equal(stageOf('A IA está lotada — retomando sozinho…', 'todas as chaves lotadas (429/503)'), 'traduzindo',
  'chip cai pra extraindo durante lotada');

// Montar durante rodada não compete pela mesma quota; apagar/remover
// confirma também quando só a meta diz que há pronto.
const basico = read('assets/basico.js');
assert.match(basico, /buildPlan: async[\s\S]{0,300}if \(running\)/,
  'Montar minha tela compete com tradução em curso');
assert.match(basico, /readyParts[\s\S]{0,400}confirm\(decision0\.message\)|confirm\(decision0\.message\)[\s\S]{0,400}readyParts/,
  'remover sem confirmar quando meta tem pronto e array está menor');
assert.match(basico, /partsForCheckpoint\(savedParts\.get\(currentJobKey\)/,
  'Cópia progresso não inclui prontas em memória');
// Perplexity/Qwen: invariante fecha e sensor vivo conta tentativas;
// dump sanitizado do store = chaves do record, sem chave/livro.
{
  const inv = progressoTicketGuardado({ guardadas: { parts: 81, pages: 277 },
    info: { parts: 81 }, sessaoParts: 81, total: 88, totalPages: 301, voo: 0,
    reparoGuardado: 2, suspeitasGuardadas: 1 });
  assert.equal(inv.invarianteSoma, 88); assert.equal(inv.invarianteOk, 1);
  assert.equal(inv.partesPendentes, 4); assert.equal(inv.pendentesExplicitas, 3);
  const log = logEvent('pt', 'dispatch', { part: 82, total: 88, provider: 'gemini', model: 'm' })
    + '\n' + logEvent('pt', 'api-dispatch', { part: 82, total: 88, provider: 'gemini', chars: 10 });
  // LIC-263: dispatch + api-dispatch são a mesma tentativa; sensor
  // conta 1 canônica, sem inflar (google06-263). Morto seria 0.
  assert.equal(sinaisDoLog(log).tentativasTotais, 1, 'sensor de tentativas morto ou inflado');
  assert.match(basico, /return \{ v: 4, jobKey, savedAt: Date\.now\(\), parts, uncertain:/,
    'record do checkpoint sem forma fechada');
  assert.match(basico, /writeCheckpointRecords/, 'checkpoint sem escrita transacional');
}
// Supercomputador/tokens: resposta tardia pós-Parar descartada;
// composição do prompt local em chars, sem chamada extra.
{
  const pr = mk(1, 0); const ctl = new AbortController();
  const fetchImpl = async () => { ctl.abort(); return ok(`<!-- página 1 -->\n${dst}`); };
  await assert.rejects(automateTranslation(pr, {targetLanguage:'português brasileiro', provider: 'gemini', apiKey: 'x',
    keyPool: [{ provider: 'gemini', apiKey: 'x' }], fetchImpl, maxFixRounds: 0,
    signal: ctl.signal, sleepImpl: async () => {} }), /cancelada|aborted/i);
  assert.equal(pr.parts[0].translation, '', 'resposta tardia virou DONE');
  const prompt = buildPrompt({ source: `<!-- página 1 -->\n${src}` },
    [{ original: 'knight', translation: 'cavaleiro' }], { shadowContext: 'antes '.repeat(20) });
  const c = promptComposition(prompt);
  assert.equal(c.totalChars, prompt.length);
  assert.ok(c.trechoChars > 0 && c.glossarioChars > 0 && c.contextoChars > 0 && c.marcadoresChars > 0);
  assert.ok(c.instrucaoPct + c.glossarioPct + c.contextoPct + c.trechoPct >= 99);
}
console.log('tickets73-74-lotada-checkpoint-11215 ok');
