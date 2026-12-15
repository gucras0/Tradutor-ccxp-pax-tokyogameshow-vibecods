import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { gateParts, completeByVerdict, exportDecision } from '../assets/gate.js';
import { qaTranslation } from '../assets/api.js';
import { finalizeLocalProject } from '../assets/basico.js';
import * as api from '../assets/api.js';

// ZIP29 campo v1.1.297: azul virou hũ (preto) e gateComplete=1.
const src = 'Hello world. The blue door is open.';
const bad = "Maitei ko yvy ape ári. Pe rokẽ hũ ojepe'a.";
const good = "Maitei ko yvy ape ári. Pe rokẽ hovy ojepe'a.";
const gn = (source, translation) => semanticContrastCheck({
  source, translation, sourceLanguage: 'english', targetLanguage: 'guarani' });

assert.ok(gn(src, bad).some(i => /cor trocada \(blue/.test(i)), gn(src, bad));
assert.deepEqual(gn(src, good), []);
assert.ok(gn('The black door is closed.', "Pe rokẽ hovy oñemboty.").length);
assert.deepEqual(gn('The black door is closed.', "Pe rokẽ hũ oñemboty."), []);
assert.ok(gn('The door is open.', "Pe rokẽ oñemboty.").some(i => /antônimo/.test(i)));
assert.deepEqual(gn('The door is open.', "Pe rokẽ ojepe'a."), []);
// pt continua
assert.ok(semanticContrastCheck({ source: 'The blue door is open.',
  translation: 'A porta preta está aberta.', sourceLanguage: 'en', targetLanguage: 'pt' }).length);

// QA da parte acusa e gate barra complete/export
const part = { source: src, translation: `<!-- página 1 -->\n${bad}`, start: 1, end: 1 };
const qa = qaTranslation(part, [], { targetLanguage: 'guarani', sourceLanguage: 'english' });
assert.equal(qa.ok, false, qa.issues);
const records = gateParts([part], { targetLanguage: 'guarani',
  sourceLanguage: 'english', qaIssuesByIndex: [qa.issues] });
assert.equal(records[0].verdict, 'SUSPEITA');
assert.equal(completeByVerdict(records).complete, false);
assert.equal(exportDecision(records).allowed, false);

// Retomar de parte antiga suspeita: finalize local reabre só ela
const project = { targetLanguage: 'guarani', sourceLanguage: 'english', glossary: [],
  parts: [part, { source: 'Hello world.', translation: '<!-- página 2 -->\nMaitei mundora.', start: 2, end: 2 }] };
finalizeLocalProject(api, project, { language: 'guarani' });
assert.deepEqual(project.suspectParts, [1]);
assert.deepEqual(project.pendingRepair, [1]);
assert.equal(project.verifyFix.ok, false);
assert.equal(project.parts[1].status, 'conferida');
console.log('zip29-cor-guarani-273 ok');
