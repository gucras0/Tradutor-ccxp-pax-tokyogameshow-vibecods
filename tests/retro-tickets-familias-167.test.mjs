import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractedCacheKey, APP_VERSION } from '../assets/basico.js';
import { completenessDecision } from '../assets/ocr-rota.js';
import { exportDocument, estadoExportacao } from '../assets/exportar.js';

// Retro tickets: famílias, não tickets individuais. Lacunas reais:
// boot fallback velho, evidence com versão velha inventada, cache de
// extração sem versão do app, export sem estado formal, invariante
// prontas+faltam=total não nomeada.
const boot = readFileSync(new URL('../assets/boot.js', import.meta.url), 'utf8');
assert.ok(!boot.includes("'1.2.167'"), 'boot sem fallback de versão velha');
assert.match(boot, /APP_VERSION/, 'startup confere export essencial');
assert.match(boot, /integridade|não carregou/i, 'startup nomeia falha de integridade');

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(!/appVersion \|\| '1\.2\.167'/.test(manga),
  'evidence sem versão velha inventada quando appVersion ausente');

const key = extractedCacheKey({ name: 'livro.pdf', size: 10, lastModified: 1 }, 'abc-def');
assert.ok(key.includes(APP_VERSION), 'cache de extração amarrado à versão do app: ' + key);
assert.notEqual(
  extractedCacheKey({ name: 'livro.pdf', size: 10, lastModified: 1 }, 'abc-def'),
  extractedCacheKey({ name: 'livro.pdf', size: 10, lastModified: 1 }, 'xyz-def'),
  'fingerprint diferente, chave diferente');

const comp = completenessDecision({ saved: ['texto pronto aqui', ''], totalParts: 2 });
assert.equal(comp.snapshot.invarianteOk, true, 'prontas+faltam=total nomeado');
assert.equal(comp.prontas + comp.faltam, comp.totalParts);

assert.equal(estadoExportacao({}), 'EXPORT_PENDING');
assert.equal(estadoExportacao({ rodando: true }), 'EXPORT_RUNNING');
assert.equal(estadoExportacao({ pronto: true, bytes: 10 }), 'EXPORT_READY');
assert.equal(estadoExportacao({ erro: 'falhou' }), 'EXPORT_FAILED');
assert.equal(estadoExportacao({ guardado: true }), 'EXPORT_GUARDED');
assert.equal(estadoExportacao({ pronto: true, bytes: 0 }), 'EXPORT_FAILED',
  'pronto sem bytes não é ready');

const doc = { title: 'Teste', pages: [{ number: 1, blocks: [] }],
  parts: [{ source: 'hello world this is a test',
  translation: 'ola mundo isto e um teste' }], targetLanguage: 'portugues',
  sourceLanguage: 'ingles', totalParts: 1 };
const out = exportDocument(doc, 'txt', { parts: doc.parts, totalParts: 1,
  targetLanguage: 'portugues', sourceLanguage: 'ingles',
  verifyFix: { ok: true },
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }] });
assert.equal(out.estado, 'EXPORT_READY');
assert.equal(out.bytes, out.data.length);
console.log('retro-tickets-familias-167 ok');
