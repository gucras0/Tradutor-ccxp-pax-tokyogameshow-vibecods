// Ticket #15 (1.1.74): extração já era cache (869ms/287 págs), mas o
// ticket dizia 0 parte pronta com translate 44/75, súmula de 23362s
// somando sessões de dias, e etapa restaurada replayada como ativa.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sessionSummary, buildTicket } from '../assets/basico.js';
import { stageLabel } from '../assets/terminal.js';

// súmula = sessão atual, desde o último open
const ev = [
  { t: 0, type: 'open', label: 'v1.1.72' },
  { t: 1000, type: 'click' }, { t: 2000, type: 'click' },
  { t: 23362000, type: 'open', label: 'v1.1.74' },
  { t: 23363000, type: 'click' },
  { t: 23365000, type: 'stage', label: 'Traduzindo…' },
];
const sum = sessionSummary(ev, { partsDone: 44 });
assert.equal(sum.durationSec, 3, 'duração não soma dias: ' + sum.text);
assert.equal(sum.clicks, 1);
assert.equal(sum.partsDone, 44);
assert.ok(sum.text.includes('44 parte(s) prontas'));
// sem open: comportamento antigo (tudo)
assert.equal(sessionSummary([{t:0,type:'click'},{t:9000,type:'stage',label:'x'}]).durationSec, 9);
// ticket carrega partes guardadas passadas
const t = buildTicket({ version: '1.1.76', events: ev, partsDone: 44, stage: 'Guardado (não está rodando): Extraindo o texto do livro…' });
assert.ok(t.body.includes('44 parte(s) prontas'));
assert.ok(!t.body.includes('23362s'));
// etapa restaurada rotulada, EN também
assert.equal(stageLabel('en', 'Guardado (não está rodando): Extraindo o texto do livro…'),
  'Saved (not running): Extracting the book text…');
// fiação: partsDone usa savedInfoNow, restore rotula, save não empilha
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(src.includes('savedInfoNow().parts'), 'partsDone do guardado');
assert.ok(src.includes('restoredStageLabel(form.stage, form.detail)'), 'restore rotulado (LIC-209: etapa transitória vira instrução Retomar/Baixar; #197 nomeia a página)');
const { restoredStageLabel } = await import('../assets/sensores-ticket.js');
assert.equal(restoredStageLabel(restoredStageLabel('Traduzindo…')),
  'Guardado (não está rodando): tradução interrompida; aperte Retomar.');
console.log('ticket15: súmula da sessão, partes guardadas e etapa restaurada honestos');
