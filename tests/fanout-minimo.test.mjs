import assert from 'node:assert/strict';
import { runFanout, detectShortCopy } from '../assets/fanout.js';

// Cópia curta de 35 caracteres: detectável no novo teste (sem piso 80)
const src35 = 'Hello world. The blue door is open.';
assert.equal(src35.length, 35);
assert.ok(detectShortCopy(src35, src35), 'cópia de 35 deve ser detectada');
assert.equal(detectShortCopy(src35, "Maitei mundora. Pe oga rokẽ hovy ojepe'a."), null);
assert.equal(detectShortCopy('123 456', '123 456'), null, 'só dígitos = neutro');

// 1 evento, 2 workers independentes mock, divergência preservada
const event = { id: 'UF-1', source: src35, translation: src35, targetLanguage: 'gn' };
const seen = [];
const workers = [
  { id: 'w-fato', role: 'fato', run: async (ev) => { seen.push(ev); ev.source = 'MUTADO'; return { observation: 'cópia idêntica de 35 caracteres', issues: ['copia-curta'], usage: { known: 10 } }; } },
  { id: 'w-adversaria', role: 'adversaria', run: async (ev) => { seen.push(ev); return { observation: 'pode ser citação legítima', issues: [], usage: null }; } },
];
const r = await runFanout(event, workers);
assert.equal(r.eventId, 'UF-1');
assert.equal(r.workers.length, 2);
assert.equal(seen[1].source, src35, 'worker B não recebe mutação nem saída de A');
assert.equal(event.source, src35, 'evento original intacto');
assert.equal(r.divergences.length, 1, 'divergência preservada, sem maioria');
assert.equal(r.divergences[0].unresolved, true);
assert.equal(r.usage.known, 10);
assert.equal(r.usage.unknown, 1, 'usage ausente = NÃO MEDIDO, nunca zero');
assert.equal(r.status, 'divergencia-preservada');
console.log('fanout-minimo OK');
