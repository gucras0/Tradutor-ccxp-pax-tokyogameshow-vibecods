import assert from 'node:assert/strict';
import { qaTranslation, antonymIssues } from '../assets/api.js';
import { restoredStageLabel } from '../assets/sensores-ticket.js';

// Campo v1.1.267: "door is open" virou oñemboty (fechada) e QA aprovou.
const bad = qaTranslation({start:1,end:1,
  source:'Hello world. The blue door is open.',
  translation:'<!-- página 1 -->\nMaitei ko yvy ape ári. Pe rokẽ hũ oñemboty.'}, [], {targetLanguage:'guarani'});
assert.equal(bad.ok, false, JSON.stringify(bad.issues));
assert.ok(bad.issues.some(i=>/antônimo|inversão/i.test(i)), bad.issues.join('\n'));
assert.equal(antonymIssues('The door is open.','Pe rokẽ ojepe\'a.').length, 0);
assert.ok(antonymIssues('A porta está fechada.','The door is open.').length >= 1);
assert.equal(antonymIssues('A porta está aberta e depois fechada.','The door is open and later closed.').length, 0);

// Ticket #115: etapa transitória guardada não pode parecer geração ativa.
assert.equal(restoredStageLabel('Gerando MOBI…'), 'Guardado (não está rodando): última etapa registrada foi gerar arquivo; aperte Retomar ou Baixar.');
assert.equal(restoredStageLabel('Traduzindo…'), 'Guardado (não está rodando): tradução interrompida; aperte Retomar.');
assert.equal(restoredStageLabel('Tradução conferida — baixe o PDF'), 'Guardado (não está rodando): Tradução conferida — baixe o PDF');
console.log('tickets-209 ok');
