import assert from 'node:assert/strict';
import { createProject, automateTranslation, assertTargetLanguage,
  translationChainIdentity } from '../assets/api.js';

// LIC-139: destino ausente nunca vira português brasileiro calado
// numa chamada real de tradução.
assert.throws(() => assertTargetLanguage(''), /targetLanguage ausente/);
assert.equal(assertTargetLanguage(' guarani '), 'guarani');

let fetches = 0;
const semDestino = createProject({ pages: ['Hello world. The blue door is open.'] });
await assert.rejects(
  automateTranslation(semDestino, { provider: 'gemini', apiKey: 'x',
    fetchImpl: async () => { fetches++; throw new Error('não devia chamar'); } }),
  /targetLanguage ausente/);
assert.equal(fetches, 0, 'sem destino, zero chamada e zero fichinha');

// Prova de identidade: hashes por fronteira, sem devolver texto/prompt.
const copia = createProject({ pages: ['The dragon attacks the village.'] });
copia.targetLanguage = 'guarani';
copia.parts[0].translation = 'The dragon attacks the village.';
const provaCopia = await translationChainIdentity(copia,
  { sourceLanguage: 'inglês', targetLanguage: 'guarani',
    pdfBytes: new TextEncoder().encode('%PDF-falso') });
assert.equal(provaCopia.parts[0].translationEqualsSource, true);
assert.ok(provaCopia.parts[0].qaIssues > 0, 'QA acusa a cópia');
assert.match(provaCopia.parts[0].sourceHash, /^[0-9a-f]{64}$/);
assert.match(provaCopia.parts[0].promptHash, /^[0-9a-f]{64}$/);
assert.equal(provaCopia.parts[0].sourceTextHash, provaCopia.parts[0].translationTextHash);
assert.ok(provaCopia.documentHash);
assert.match(provaCopia.pdfHash, /^[0-9a-f]{64}$/);
assert.equal(JSON.stringify(provaCopia).includes('dragon'), false,
  'prova carrega hash e metadado, não o livro');

const boa = createProject({ pages: ['Hello world. The blue door is open.'] });
boa.targetLanguage = 'guarani';
boa.parts[0].translation = "<!-- página 1 -->\nMaitei mundora. Pe oga rokẽ hovy ojepe'a.";
const provaBoa = await translationChainIdentity(boa,
  { sourceLanguage: 'inglês', targetLanguage: 'guarani' });
assert.equal(provaBoa.parts[0].translationEqualsSource, false);
assert.equal(provaBoa.parts[0].qaIssues, 0);
assert.notEqual(provaBoa.parts[0].sourceHash, provaBoa.parts[0].translationHash);
assert.equal(provaBoa.pdfHash, null, 'sem PDF, hash ausente nunca inventado');

console.log('gpt-cadeia-identidade-139: ok');
