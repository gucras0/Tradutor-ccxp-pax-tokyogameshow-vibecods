import assert from 'node:assert';
import { shouldSendStats, statsOptedOut, setStatsOptOut, autoSaveOff, setAutoSaveOff, pruneCounters } from '../assets/privacidade.js';
import { sanitizeStatEvent, recordStatEvents } from '../assets/estatisticas.js';
import { readFileSync } from 'node:fs';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
const st = mem();
assert.equal(shouldSendStats({ storage: st, nav: {} }), true);
setStatsOptOut(st, true); assert.equal(statsOptedOut(st), true);
assert.equal(shouldSendStats({ storage: st, nav: {} }), false);
setStatsOptOut(st, false); assert.equal(shouldSendStats({ storage: st, nav: {} }), true);
assert.equal(shouldSendStats({ storage: st, nav: { globalPrivacyControl: true } }), false);
assert.equal(shouldSendStats({ storage: st, nav: { doNotTrack: '1' } }), false);
setAutoSaveOff(st, true); assert.equal(autoSaveOff(st), true);

// Minimização: aparelho só na visita; língua não vira nome próprio.
assert.equal(sanitizeStatEvent({ event: 'comecou', aparelho: 'celular' }).aparelho, undefined);
assert.equal(sanitizeStatEvent({ event: 'visita', aparelho: 'celular' }).aparelho, 'celular');
assert.equal(sanitizeStatEvent({ event: 'comecou', origem: 'fulano@exemplo.com', destino: 'português' }).origem, undefined);
assert.equal(sanitizeStatEvent({ event: 'comecou', origem: 'inglês', destino: 'guarani' }).destino, 'guarani');
assert.equal(sanitizeStatEvent({ event: 'comecou', tipo: 'aprender' }).tipo, 'aprender');
assert.equal(sanitizeStatEvent({ event: 'visita', nome: 'x', ip: '1.2.3.4' }).nome, undefined);

// Retenção: contador diário velho sai, total fica.
const counters = { 'dia:2020-01-01:visita': 5, 'dia:2026-12-01:visita': 3, 'ev:visita': 8 };
assert.equal(pruneCounters(counters, new Date('2026-12-07T12:00:00Z')), 1);
assert.equal(counters['ev:visita'], 8);
const kv = { doc: null, async get() { return this.doc; }, async put(k, v) { this.doc = v; }, async list() { return { keys: [], list_complete: true }; } };
await recordStatEvents(kv, [sanitizeStatEvent({ event: 'visita', aparelho: 'celular' }, 'BR')], new Date('2026-12-07T12:00:00Z'));
assert.match(kv.doc, /pais:BR/);

// Site: interruptores, direitos e exportar sem estouro no Android.
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
for (const t of ['Não enviar estatística', 'Não guardar sozinho neste aparelho', 'Exportar tudo deste aparelho', 'Apagar tudo deste aparelho', 'formats-table', 'Exportar o livro em:'])
  assert.ok(app.includes(t), t);
for (const t of ['.formats-table', '.format-option input[type=checkbox]{width:24px', '@media(max-width:560px)', 'overflow-wrap:anywhere', 'min-height:48px'])
  assert.ok(css.includes(t), t);
assert.ok(!app.includes('localStorage.setItem(\'apiKey\''), 'chave nunca guardada');
console.log('privacidade.test.mjs OK');
