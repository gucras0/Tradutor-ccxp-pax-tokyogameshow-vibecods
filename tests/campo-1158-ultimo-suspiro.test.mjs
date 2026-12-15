// 1.1.58 (IA convidada): checkpoint de último suspiro ~300B
// active/clean, throttle 3s, visibility/pagehide, reabrir active =
// aviso + campo no ticket; formatos serializados EPUB→MOBI.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLastBreath, lastBreathRecord, parseLastBreath,
  lastBreathText, logEvent, sanitizeLogEntry, LAST_BREATH_KEY }
  from '../assets/terminal.js';
import { buildTicket } from '../assets/basico.js';
import { createProject, exportEbooksSerialized } from '../assets/api.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const fakeStorage = (initial = {}) => { const m = new Map(Object.entries(initial));
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k), dump: () => Object.fromEntries(m) }; };

// Registro fechado e enxuto: sem texto/chave/arquivo, ~300B.
const rec = lastBreathRecord({ version: '1.1.58', run: 'abc-123',
  status: 'active', step: 'build-mobi', index: 142, total: 380,
  ts: 100000, startedAt: 90000, heapBytes: 123 * 1048576,
  visibility: 'hidden' });
assert.deepEqual(Object.keys(rec),
  ['v','run','st','step','idx','ts','ms','heapMB','vis','sub','page','width','worker']); // 1.1.174 subetapa fina, ainda sem texto/chave/arquivo
assert.equal(rec.idx, '142/380'); assert.equal(rec.heapMB, 123);
assert.ok(JSON.stringify(rec).length < 300, JSON.stringify(rec));
assert.equal(lastBreathRecord({ step: 'sk-segredo livro.pdf' }).step, 'prepare');
assert.equal(parseLastBreath(JSON.stringify(rec)).index, 142);
assert.equal(parseLastBreath('{"st":"active","step":"x"}').step, 'prepare');
assert.equal(parseLastBreath('lixo'), null);

// Throttle 3s na mesma etapa; troca de etapa e flush gravam na hora.
let now = 100000;
const storage = fakeStorage();
const breath = createLastBreath({ storage, version: '1.1.58', runId: 'r1',
  now: () => now, heapBytes: () => 50 * 1048576,
  visibility: () => 'visible' });
assert.equal(breath.sudden, null);
breath.mark('extract', 1, 10);
const first = storage.dump()[LAST_BREATH_KEY];
now += 1000; breath.mark('extract', 2, 10);
assert.equal(storage.dump()[LAST_BREATH_KEY], first, 'throttle segura');
now += 2500; breath.mark('extract', 3, 10);
assert.notEqual(storage.dump()[LAST_BREATH_KEY], first, '3s grava');
breath.mark('translate', 1, 9);
assert.equal(parseLastBreath(storage.dump()[LAST_BREATH_KEY]).step, 'translate');
breath.flush();
assert.equal(parseLastBreath(storage.dump()[LAST_BREATH_KEY]).ts, now);
breath.clean('idle');
assert.equal(parseLastBreath(storage.dump()[LAST_BREATH_KEY]).st, 'clean');

// Reabrir active velho ou da mesma aba = morte sem fechamento limpo.
const dead = JSON.stringify(lastBreathRecord({ version: '1.1.58', run: 'old',
  status: 'active', step: 'build-epub', index: 1, total: 1,
  ts: now - 60000, heapBytes: 200 * 1048576, visibility: 'hidden' }));
const reopened = createLastBreath({ storage: fakeStorage({ [LAST_BREATH_KEY]: dead }),
  version: '1.1.58', runId: 'new', now: () => now });
assert.equal(reopened.sudden.step, 'build-epub');
assert.match(lastBreathText(reopened.sudden, 'pt', now),
  /Último suspiro.*não é prova de OOM.*step=build-epub/);
assert.match(lastBreathText(reopened.sudden, 'en', now), /Last breath.*not proof of OOM.*step=build-epub/);
const sameTab = createLastBreath({ storage: fakeStorage({ [LAST_BREATH_KEY]:
  JSON.stringify({ ...JSON.parse(dead), ts: now - 1000 }) }),
  version: '1.1.58', runId: 'new', sameSessionRun: 'old', now: () => now });
assert.ok(sameTab.sudden, 'reload da mesma aba avisa mesmo fresco');

// Active fresco de outra aba: não rouba, não alarma, não sobrescreve.
const foreignStorage = fakeStorage({ [LAST_BREATH_KEY]:
  JSON.stringify({ ...JSON.parse(dead), ts: now - 1000 }) });
const foreign = createLastBreath({ storage: foreignStorage,
  version: '1.1.58', runId: 'new', now: () => now });
assert.equal(foreign.sudden, null); assert.equal(foreign.blocked, true);
foreign.mark('translate', 1, 2, { force: true }); foreign.clean('idle');
assert.equal(parseLastBreath(foreignStorage.dump()[LAST_BREATH_KEY]).run, 'old');
now += 20000; foreign.mark('translate', 1, 2, { force: true });
assert.equal(parseLastBreath(foreignStorage.dump()[LAST_BREATH_KEY]).run, 'new',
  'registro velho libera a vez');

// Modo Missão: enabled()=false nunca grava.
const missionStorage = fakeStorage();
const mission = createLastBreath({ storage: missionStorage,
  version: '1.1.58', runId: 'm', enabled: () => false });
mission.mark('translate', 1, 2, { force: true }); mission.clean('idle');
assert.deepEqual(missionStorage.dump(), {});

// Log fechado + campo no ticket, sem vazar nada além de metadados.
const entry = sanitizeLogEntry('last-breath',
  { step: 'build-mobi', part: 1, total: 1, heapMB: 123, vis: 'hidden',
    ageSec: 60, what: 'sk-segredo livro.pdf' });
assert.equal(entry.data.step, 'build-mobi'); assert.equal(entry.data.heapMB, 123);
assert.match(logEvent('pt', 'last-breath', entry.data, 0),
  /último suspiro: build-mobi 1\/1 · heap 123MB · hidden · 60s/);
const ticket = buildTicket({ version: '1.1.58', stage: 'x',
  lastBreath: reopened.sudden, lang: 'pt' });
assert.match(ticket.body, /Último suspiro.*step=build-epub.*heapMB=200/);
assert.ok(!ticket.body.includes('sk-'));

// Formatos serializados: EPUB inteiro antes do MOBI, respiro entre.
const project = createProject({ pages: ['# Chapter\n\nThe blue door is open and the hero walks through it slowly.'], pdfName: 'livro.pdf' });
project.targetLanguage = 'português brasileiro';
project.parts[0].translation = '<!-- página 1 -->\n# Capítulo\n\nA porta azul está aberta e o herói atravessa devagar.';
project.gateRecords = [{ index: 1, verdict: 'ACEITA', reasons: [] }]; project.verifyFix = { ok: true }; // LIC-144
const order = [];
const books = await exportEbooksSerialized(project,
  { baseName: 'livro-traduzido', language: 'português brasileiro',
    onFormat: f => order.push('start:' + f),
    yieldFn: async () => order.push('yield') });
assert.deepEqual(order, ['start:epub', 'yield', 'start:mobi', 'yield']);
assert.deepEqual(books.map(b => b.name),
  ['livro-traduzido.epub', 'livro-traduzido.mobi']);

// Fiação na UI: visibility/pagehide, aviso, ticket, serializado.
const basico = read('assets/basico.js');
assert.match(basico, /createLastBreath\(/);
assert.match(basico, /ultimo-suspiro-aviso/);
assert.match(basico, /addEventListener\('pagehide'.*breath\.flush/);
assert.match(basico, /visibilitychange[\s\S]*?breath\.flush/); // 1.1.61: handler multilinha wake lock
assert.match(basico, /lastBreath: suddenDeath/);
assert.match(basico, /lazyEbook/); // 1.1.61: sob demanda substitui serializado na UI
assert.match(basico, /markBreath\('build-' \+ format/);
assert.match(basico, /breath\.clear\(\); suddenDeath = null/); // Modo Missão
assert.ok(!basico.includes('api.exportEbooks('), 'sem geração paralela/solta');
console.log('campo-1158 ultimo-suspiro + formatos serializados ok');
