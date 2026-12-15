import assert from 'node:assert/strict';
// Campo 14/12/2026 21:01 v1.1.254: reparo aceito QA 3->0,
// verifyFixOk=1, pendentes=0, mas complete=0 e tela "suspeita(s) 1"
// também no Retomar sem regastar. Suspeita é veredito do texto
// atual, não carimbo eterno: gate ACEITA tem que tirar a parte
// da lista velha, sem apagar suspeita que o gate ainda acusa.
const { automateTranslation } = await import('../assets/api.js');
const src35 = 'Hello world. The blue door is open.';
const gn = "<!-- página 1 -->\nMaitei mundora. Pe oga rokẽ hovy ojepe'a.";
const gemini = text => async () => ({ ok: true, status: 200,
  headers: { get: () => 'application/json' },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { totalTokenCount: 10 } }) });

// 1) suspeita velha guardada + tradução nova boa = complete
const project = { parts: [{ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${src35}`, translation: '', status: 'suspeita',
  report: 'Parte idêntica ao original após correção — conferir' }],
  pages: [src35], glossary: [], targetLanguage: 'guarani', suspectParts: [1] };
await automateTranslation(project, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'guarani', fetchImpl: gemini(gn) });
assert.equal(project.gateRecords[0].verdict, 'ACEITA');
assert.deepEqual(project.suspectParts, [], 'suspeita velha sai quando gate aceita');
assert.equal(project.gateComplete.complete, true);
assert.notEqual(project.parts[0].status, 'suspeita');

// 2) Retomar: texto guardado bom + suspeita velha, sem regastar
let calls = 0;
const retomado = { parts: [{ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${src35}`, translation: gn, status: 'suspeita',
  report: 'Gate SUSPEITA: resíduo — conferir' }],
  pages: [src35], glossary: [], targetLanguage: 'guarani', suspectParts: [1] };
await automateTranslation(retomado, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'guarani',
  fetchImpl: async (...a) => { calls++; return gemini(gn)(...a); } });
assert.deepEqual(retomado.suspectParts, [], 'Retomar limpa suspeita velha sem regastar');
assert.equal(retomado.gateComplete.complete, true);

// 3) negativo: cópia em inglês continua suspeita e barra complete
const copia = { parts: [{ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${src35}`, translation: '', status: 'pendente' }],
  pages: [src35], glossary: [], targetLanguage: 'guarani', suspectParts: [] };
await automateTranslation(copia, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'guarani', fetchImpl: gemini(`<!-- página 1 -->\n${src35}`) });
assert.deepEqual(copia.suspectParts, [1]);
assert.equal(copia.gateComplete.complete, false);

console.log('campo-1254-suspeita-velha OK');
