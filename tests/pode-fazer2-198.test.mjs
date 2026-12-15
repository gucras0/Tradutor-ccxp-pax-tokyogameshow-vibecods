import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { consolidateAudit } from '../assets/basico.js';
import { gateParts } from '../assets/gate.js';
import { exportDocument } from '../assets/exportar.js';
import { buildBookDocument } from '../assets/api.js';

const en = 'Hello world. The blue door is open.';
const gn = "Maitei mundora. Pe rokẽ hovy ojepe'a.";

// F6: rota normal (API) sem part.evidence prévio não pode sair
// evidenceOk=0 com gate fechado — auditoria reconstrói evidência
// com hashes/QA/gate, sem texto nem chave.
const project = {
  targetLanguage: 'guarani', sourceLanguage: 'inglês', glossary: [],
  pages: [en], verifyFix: { ok: true }, suspectParts: [], pendingRepair: [],
  metrics: { attempted: 1, firstPassOk: 1, repairCalls: 0, wallMs: 10,
    parts: 1, criticalParts: 0, narrativeParts: 1, noteTerms: [] },
  parts: [{ source: en, translation: gn, origin: 'mt', start: 1, end: 1 }],
};
project.gateRecords = gateParts(project.parts, { targetLanguage: 'guarani' });
const audit = consolidateAudit([project]);
assert.equal(audit.metrics.evidenceOk, 1, 'evidência da rota normal conta ok');
assert.equal(audit.metrics.evidenceSuspect, 0);
assert.equal(project.parts[0].evidence?.gateVerdict, 'ACEITA');
assert.ok(project.parts[0].evidence?.sourceHash, 'hash de entrada presente');
assert.ok(project.parts[0].evidence?.translationHash, 'hash de saída presente');
assert.equal(project.parts[0].evidence?.qa?.ok, true, 'QA da rodada presente');
assert.equal(project.parts[0].evidence?.swarmVerdict, null, 'Swarm null honesto');

// F2/REQ-22: exportDocument direto sob o mesmo gate.
const doc = buildBookDocument(project);
const html = exportDocument(doc, 'html', { language: 'gn' });
assert.ok(new TextDecoder().decode(html.data).includes('Maitei'), 'doc bom exporta');
const badProject = { ...project, suspectParts: [1],
  parts: [{ source: en, translation: en, origin: 'mt', start: 1, end: 1 }] };
badProject.gateRecords = gateParts(badProject.parts, { targetLanguage: 'guarani' });
assert.throws(() => exportDocument(buildBookDocument(badProject), 'html'),
  /gate|suspeita|barrada/i, 'exportDocument direto barra suspeita');

// F2/REQ-21: magic-gate ligado à rota de produção (exportBookFormats),
// não só testado isolado.
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, /from '\.\/magic-gate\.js\?v=/, 'api importa magic-gate');
assert.match(api, /assertMagicGate\(project/, 'exportação de entrega chama magic-gate');

// F1: requisitos vivos nomeiam REQ-21/REQ-22 e cobertura com número.
const req = readFileSync(new URL('../docs/requisitos-vivos.md', import.meta.url), 'utf8');
assert.match(req, /REQ-21/, 'REQ-21 magic-gate nomeado');
assert.match(req, /REQ-22/, 'REQ-22 exportDocument nomeado');
assert.match(req, /Cobertura medida.*\d+\/\d+/, 'cobertura com número, não só NÃO MEDIDA');
console.log('pode-fazer2-198 ok');
