// 1.1.172 OpenAI aplicável hoje: marcador persistente de subetapa do
// OCR (antes de cada estágio), tempos render/reconhecimento separados
// e confirmação "Worker encerrado" no log. Sem mudar o básico.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ocrPagesWith } from '../assets/manga.js';
import { createLastBreath, parseLastBreath, lastBreathText, logEvent, sanitizeLogEntry } from '../assets/terminal.js';

const events = [];
const [r] = await ocrPagesWith([7], {
  width: 1600,
  renderPage: async () => ({ width: 10, height: 10 }),
  recognize: async () => ({ text: 'pagina de teste' }),
  onProgress: p => events.push(p) });
assert.deepEqual(events.map(e => e.phase), ['cache', 'renderizando', 'reconhecendo', 'pronta']);
assert.ok(events.every(e => e.width === 1600 && e.lane === 0 && e.page === 7));
assert.ok(Number.isFinite(r.renderMs) && Number.isFinite(r.recognizeMs));
const pronta = events.at(-1);
assert.ok(Number.isFinite(pronta.renderMs) && Number.isFinite(pronta.recognizeMs));

// Marcador grava subetapa/página/largura/worker e sobrevive ao parse
// (é o que reabrir a aba lê depois de uma morte sem código final).
const store = new Map();
const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
let t = 1000;
const breath = createLastBreath({ storage, version: '1.1.172', runId: 'r1', now: () => t, heapBytes: () => 11 * 1048576 });
breath.mark('extract', 1, 1, { force: true, sub: 'renderizando', page: 7, width: 1600, worker: 0 });
t = 4000;
breath.mark('extract', 1, 1, { force: true, sub: 'reconhecendo', page: 7, width: 1600, worker: 0 });
const saved = parseLastBreath(store.get('tradutor-ultimo-suspiro'));
assert.equal(saved.step, 'extract'); assert.equal(saved.sub, 'reconhecendo');
assert.equal(saved.page, 7); assert.equal(saved.width, 1600); assert.equal(saved.worker, 0);
assert.match(lastBreathText(saved, 'pt', 5000), /step=extract\/reconhecendo idx=1\/1 page=7 width=1600px worker=0/);
// Subetapa fora da lista não entra (sem texto livre no marcador).
breath.mark('extract', 1, 1, { force: true, sub: 'qualquer-coisa' });
assert.equal(parseLastBreath(store.get('tradutor-ultimo-suspiro')).sub, '');

// Log: tempos por estágio, largura/worker na etapa, Worker encerrado.
const page = sanitizeLogEntry('ocr-page', { what: 'local', page: 7, ms: 900, renderMs: 300, recognizeMs: 600, chars: 15, cached: 0 });
assert.match(logEvent('pt', 'ocr-page', page.data), /renderMs=300 preprocessoMs=0 reconhecerMs=600/);
const stage = sanitizeLogEntry('ocr-stage', { what: 'local', page: 7, phase: 'preprocessando', width: 1600, lane: 0 });
assert.match(logEvent('pt', 'ocr-stage', stage.data), /etapa=preprocessando largura=1600px worker=0/);
const worker = sanitizeLogEntry('ocr-worker', { phase: 'encerrado', workers: 1 });
assert.match(logEvent('pt', 'ocr-worker', worker.data), /Worker encerrado \(OCR\) x1/);

// Fiação: basico marca o marcador no evento de etapa e manga emite
// preprocessando + confirmação depois do terminate.
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /markBreath\('extract', e\.index/);
const manga = readFileSync('assets/manga.js', 'utf8');
assert.match(manga, /phase: 'preprocessando'/);
assert.match(manga, /type: 'ocr-worker', phase: 'encerrado'/);
console.log('marcador-estagio-11162 ok');
