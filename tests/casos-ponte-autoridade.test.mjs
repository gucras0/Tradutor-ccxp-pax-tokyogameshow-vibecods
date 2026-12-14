// Ponte casos revisados -> glossário oficial (Swarm 14/12/2026):
// consumidor não existia; caso revisado vira entrada com procedência,
// rascunho/contestado/conflito nunca alimentam autoridade, IA não promove.
import assert from 'node:assert';
import { reviewedCasesToGlossary } from '../assets/casos-falante.js';
import { createLiveGlossary } from '../assets/live-glossary.js';

const cases = [
  { id:'fixture-001', from:'en', to:'gn', src:'TERM-X aparece.', ref:'TERMO-REVISADO ojehu.',
    glossary:{ 'TERM-X':'TERMO-REVISADO' }, revisadoPor:'SPEAKER-X', revisadoEm:'2026-12-14' },
  { id:'rascunho-1', from:'en', to:'gn', src:'TERM-Y', ref:'Y', glossary:{ 'TERM-Y':'Y-IA' } },
  { id:'contestado-1', from:'en', to:'gn', src:'TERM-Z', ref:'Z', glossary:{ 'TERM-Z':'Z-1' },
    revisadoPor:'SPEAKER-Y', revisadoEm:'2026-12-14', contestado:true },
  { id:'conflito-a', from:'en', to:'gn', src:'TERM-W', ref:'W1', glossary:{ 'TERM-W':'W-UM' },
    revisadoPor:'SPEAKER-X', revisadoEm:'2026-12-14' },
  { id:'conflito-b', from:'en', to:'gn', src:'TERM-W', ref:'W2', glossary:{ 'TERM-W':'W-DOIS' },
    revisadoPor:'SPEAKER-Y', revisadoEm:'2026-12-14' },
  { id:'outra-lingua', from:'en', to:'pt', src:'TERM-X', ref:'X', glossary:{ 'TERM-X':'X-PT' },
    revisadoPor:'SPEAKER-X', revisadoEm:'2026-12-14' },
];
const { entries, contested } = reviewedCasesToGlossary(cases, { to:'gn' });
assert.equal(entries.length, 1);
assert.equal(entries[0].original, 'TERM-X');
assert.equal(entries[0].translation, 'TERMO-REVISADO');
assert.equal(entries[0].state, 'reviewed'); // reviewed != reference: sem promoção automática
assert.equal(entries[0].caseId, 'fixture-001');
assert.equal(entries[0].reviewer, 'SPEAKER-X');
assert.ok(contested.some(c => c.original === 'TERM-W'));

// Consumidor real: entra como oficial no glossário vivo; observação da
// sessão (IA) não substitui o termo revisado.
const live = createLiveGlossary(entries);
assert.equal(live.observe('TERM-X', 'OUTRO-DA-IA', 1), false);
const merged = live.mergedGlossary(entries);
assert.equal(merged.find(e => e.original === 'TERM-X').translation, 'TERMO-REVISADO');
assert.equal(merged.find(e => e.original === 'TERM-X').caseId, 'fixture-001');
console.log('ok casos-ponte-autoridade');
