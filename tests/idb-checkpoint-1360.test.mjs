import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarIdbOp, abrirBancoProgresso, classificarErroIdb,
  decisaoQuotaIdb, resumoCheckpointIdb } from '../assets/idb-checkpoint.js';
// Externa IndexedDB auditada: oncomplete/quota/persist ja existiam;
// furos provados: erro sincrono vazava conexao, upgrade sem guarda,
// quota invalida virava silencio, erro sem motivo nomeado.
// 1) fn que lanca sincrono (ex.: DataCloneError no put): rejeita
// nomeado E fecha o banco (antes: conexao vazava aberta).
let fechou = 0;
const dbFake = { close() { fechou++; },
  transaction() { return { objectStore: () => ({ put() {
    const e = new Error('clone'); e.name = 'DataCloneError'; throw e; } }) }; } };
const op = criarIdbOp({ abrirBanco: async () => dbFake });
await assert.rejects(op('readwrite', st => st.put({ f: () => {} }, 'k')),
  e => e.name === 'DataCloneError');
assert.equal(fechou, 1, 'erro sincrono fecha o banco');
// 2) transaction que lanca (store ausente): idem.
fechou = 0;
const dbSemStore = { close() { fechou++; },
  transaction() { const e = new Error('no store'); e.name = 'NotFoundError'; throw e; } };
await assert.rejects(criarIdbOp({ abrirBanco: async () => dbSemStore })('readonly', st => st.get('k')),
  e => e.name === 'NotFoundError');
assert.equal(fechou, 1);
// 3) sucesso continua resolvendo so no oncomplete, com result.
fechou = 0;
const dbOk = { close() { fechou++; }, transaction() { const tx = {
  objectStore: () => ({ get: () => ({ result: 42 }) }) };
  queueMicrotask(() => tx.oncomplete()); return tx; } };
assert.equal(await criarIdbOp({ abrirBanco: async () => dbOk })('readonly', st => st.get('k')), 42);
assert.equal(fechou, 1);
// 4) abrir sem IndexedDB: erro nomeado, nao TypeError cru.
await assert.rejects(abrirBancoProgresso(undefined),
  e => e.code === 'idb-indisponivel');
// 5) upgrade com store ja existente nao recria (ConstraintError).
let criou = 0;
const impl = { open() { const r = { result: {
  objectStoreNames: { contains: () => true },
  createObjectStore() { criou++; }, close() {} } };
  queueMicrotask(() => { r.onupgradeneeded(); r.onsuccess(); }); return r; } };
await abrirBancoProgresso(impl);
assert.equal(criou, 0, 'store existente nao recria');
// 6) quota: invalido/ausente = nao-medido (null), nunca ok inventado
// nem bloqueio inventado; cheio barra nomeado.
assert.deepEqual(decisaoQuotaIdb(null),
  { ok: true, motivo: null, livreBytes: null, usoPct: null, estado: 'quota-nao-medida' });
assert.equal(decisaoQuotaIdb({ quota: NaN, usage: 5 }).estado, 'quota-nao-medida');
assert.equal(decisaoQuotaIdb({ quota: 104857600, usage: 52428800 }).ok, true);
const cheio = decisaoQuotaIdb({ quota: 104857600, usage: 104333312 });
assert.deepEqual([cheio.ok, cheio.motivo, cheio.livreBytes], [false, 'quota-baixa', 524288]);
// 7) classificacao de erro nomeada p/ log/UI.
assert.equal(classificarErroIdb(Object.assign(new Error('x'), { name: 'QuotaExceededError' })), 'quota-estourada');
assert.equal(classificarErroIdb(Object.assign(new Error('quota: sem espaço'), { code: 'quota' })), 'quota-estourada');
assert.equal(classificarErroIdb(new Error('IndexedDB bloqueado por outra aba')), 'idb-bloqueado');
assert.equal(classificarErroIdb(Object.assign(new Error('x'), { name: 'AbortError' })), 'idb-abortado');
assert.equal(classificarErroIdb(null), 'idb-erro');
// 8) resumo leve do checkpoint: contagens, sem texto das partes.
const resumo = resumoCheckpointIdb({ v: 4, savedAt: 123,
  parts: ['ola', '', 'mundo'], uncertain: [2] });
assert.deepEqual(resumo, { v: 4, savedAt: 123, partes: 3, traduzidas: 2, incertas: 1 });
assert.ok(!JSON.stringify(resumo).includes('ola'));
assert.deepEqual(resumoCheckpointIdb(null),
  { v: null, savedAt: null, partes: 0, traduzidas: 0, incertas: 0 });
// 9) fiacao real no basico: quota e motivo nomeado no caminho vivo.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /decisaoQuotaIdb\(est\)/, 'quota ligada no writeCheckpointRecords');
assert.match(basico, /classificarErroIdb\(e\)/, 'motivo nomeado no erro do checkpoint');
console.log('idb-checkpoint-1360 ok');
