import assert from 'node:assert/strict';
import { buildEvidence, canonicalReason, failureSignatures,
  mergeNegativeMemory, negativeMemoryDecision, evidenceIndex }
  from '../assets/evidence.js';
import { consolidateAudit, progressBackup, parseProgressBackup }
  from '../assets/basico.js';
import { gateParts } from '../assets/gate.js';

// LIC-207 F5: canonização de reasons (texto livre não é chave).
assert.equal(canonicalReason('QA: Número 3 faltando!'),
  canonicalReason('qa: numero 17 faltando'));
assert.notEqual(canonicalReason('QA: número faltando'),
  canonicalReason('gate: SUSPEITA — cópia do original'));

// Duas assinaturas: classe reconhece a mesma falha em outra parte/
// modelo; exata só no caso idêntico. schemaVersion fora do hash.
const evA = buildEvidence({ source: 'Hello world.', translation: 'Hello world.',
  engine: 'gemini', model: 'm1', sourceLanguage: 'inglês',
  targetLanguage: 'guarani' },
  { qa: { ok: false, issues: ['número 3 faltando'] },
    gateRecord: { verdict: 'SUSPEITA', reasons: ['cópia'] } });
const evB = buildEvidence({ source: 'Outra frase aqui.', translation: 'Outra frase aqui.',
  engine: 'nvidia', model: 'm2', sourceLanguage: 'inglês',
  targetLanguage: 'guarani' },
  { qa: { ok: false, issues: ['Número 99 faltando'] },
    gateRecord: { verdict: 'SUSPEITA', reasons: ['cópia'] } });
const sigA = failureSignatures(evA), sigB = failureSignatures(evB);
assert.equal(sigA.classSig, sigB.classSig, 'classe reconhece repetição');
assert.notEqual(sigA.exactSig, sigB.exactSig, 'exata distingue caso');
assert.equal(failureSignatures(evA, { schemaVersion: 2 }).exactSig,
  sigA.exactSig, 'schemaVersion fora do hash (registro, não hash)');

// Memória negativa: repetida na mesma versão barra regasto;
// retry legítimo pós-correção (versão nova) não é barrado.
let mem = mergeNegativeMemory([], [evA], { version: '1.1.267', ts: 1 });
assert.equal(mem.length, 1);
assert.equal(negativeMemoryDecision(mem, evA, { version: '1.1.267' }),
  'repetida-mesma-versao');
assert.equal(negativeMemoryDecision(mem, evA, { version: '1.1.279' }),
  'retry-legitimo');
assert.equal(negativeMemoryDecision(mem, evB, { version: '1.1.267' }),
  'classe-conhecida');
mem = mergeNegativeMemory(mem, [evA], { version: '1.1.267', ts: 2 });
assert.equal(mem.length, 1, 'anel dedup por exata');
assert.equal(mem[0].count, 2);
assert.ok(!JSON.stringify(mem).includes('Hello'), 'sem texto na memória');

// F6: índice único, entradaId sem nome do livro, buraco nomeado.
const project = { targetLanguage: 'guarani', sourceLanguage: 'inglês',
  fileName: 'livro-secreto.pdf', verifyFix: { ok: true },
  suspectParts: [], pendingRepair: [],
  metrics: { attempted: 1, firstPassOk: 1, repairCalls: 0, wallMs: 5,
    parts: 1, criticalParts: 0, narrativeParts: 1, noteTerms: [],
    keyStats: [{ provider: 'gemini', calls: 1 }] },
  parts: [{ source: 'Hello world. The blue door is open.',
    translation: "Maitei mundora. Pe rokẽ hovy ojepe'a.",
    origin: 'mt', start: 1, end: 1 }] };
project.gateRecords = gateParts(project.parts, { targetLanguage: 'guarani' });
const idx = evidenceIndex(project, { version: '1.1.267' });
assert.equal(idx.length, 1);
assert.ok(!JSON.stringify(idx).includes('livro-secreto'),
  'entradaId não vaza nome do livro');
const stages = Object.fromEntries(idx[0].stages.map(s => [s.stage, s.status]));
for (const s of ['entrada', 'despacho', 'respondedor', 'usage', 'resultado',
  'qa', 'reparo', 'checkpoint', 'exportacao', 'validacao', 'pronto'])
  assert.ok(s in stages, `estágio ${s} nomeado`);
assert.equal(stages.usage, 'nao-provado', 'sem usage = buraco honesto');
assert.equal(stages.exportacao, 'nao-provado');
assert.equal(idx[0].complete, false, 'buraco não vira completo');

// Auditoria consome F5/F6; Cópia carrega memória negativa sem texto.
const audit = consolidateAudit([project]);
assert.equal(audit.metrics.evidenceIndexRows, 1);
assert.ok(audit.metrics.evidenceIndexHoles >= 1);
const copia = progressBackup({ parts: {}, negativeMemory: mem });
const volta = parseProgressBackup(JSON.stringify(copia));
assert.equal(volta.negativeMemory.length, 1, 'Cópia persiste F5');
assert.ok(!JSON.stringify(copia).includes('Hello'));
console.log('continuar-f5f6-207 ok');
