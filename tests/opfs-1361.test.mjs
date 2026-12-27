import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opfsStatus } from '../assets/local-ia.js';
import { opfsCheckpoint, opfsClear } from '../assets/basico.js';
// Externa OPFS auditada: Qwen/Hy ja orquestram OPFS (streaming
// retomavel), checkpoint grava e apagar limpa. Furos provados:
// status sem livre/persistido/motivo, checkpoint sem quota e sem
// abort em erro de escrita, clear de arquivo ausente = falso.
// 1) status honesto completo.
const navOk = { storage: { getDirectory: async () => ({}),
  estimate: async () => ({ usage: 30, quota: 100 }),
  persisted: async () => true } };
assert.deepEqual(await opfsStatus(navOk),
  { available: true, usage: 30, quota: 100, livre: 70,
    persisted: true, motivo: null });
// 2) estimate invalido/ausente: null nomeado, nunca numero inventado.
const navSemEst = { storage: { getDirectory: async () => ({}),
  estimate: async () => ({ usage: NaN, quota: 'x' }) } };
const st = await opfsStatus(navSemEst);
assert.deepEqual([st.available, st.usage, st.quota, st.livre, st.persisted],
  [true, null, null, null, null]);
assert.deepEqual(await opfsStatus({}),
  { available: false, usage: null, quota: null, livre: null,
    persisted: null, motivo: 'sem-opfs' });
// 3) checkpoint com quota insuficiente nao cria arquivo.
let criou = 0;
const navCheio = { storage: { getDirectory: async () => ({
    getFileHandle: async () => { criou++; throw new Error('nao devia'); } }),
  estimate: async () => ({ usage: 99, quota: 100 }) } };
assert.equal(await opfsCheckpoint(['texto grande '.repeat(50)], navCheio), false);
assert.equal(criou, 0, 'quota insuficiente barra antes de criar');
// 4) erro de escrita aborta o writable (nao deixa lock).
let abortou = 0;
const navErro = { storage: { getDirectory: async () => ({
    getFileHandle: async () => ({ createWritable: async () => ({
      write: async () => { const e = new Error('quota');
        e.name = 'QuotaExceededError'; throw e; },
      abort: async () => { abortou++; }, close: async () => {} }) }) }),
  estimate: async () => ({ usage: 0, quota: 1000000 }) } };
assert.equal(await opfsCheckpoint(['a'], navErro), false);
assert.equal(abortou, 1, 'erro de escrita aborta');
// 5) missao segue zero remanencia; sucesso segue gravando.
let gravado = '';
const navGrava = { storage: { getDirectory: async () => ({
    getFileHandle: async () => ({ createWritable: async () => ({
      write: async s => { gravado = s; }, close: async () => {} }) }) }),
  estimate: async () => ({ usage: 0, quota: 1000000 }) } };
assert.equal(await opfsCheckpoint(['a'], navGrava, { mission: true }), false);
assert.equal(gravado, '');
assert.equal(await opfsCheckpoint(['a'], navGrava), true);
assert.match(gravado, /"parts":\["a"\]/);
// 6) clear: arquivo ausente ja esta limpo (true), sem OPFS false.
const navAusente = { storage: { getDirectory: async () => ({
  removeEntry: async () => { const e = new Error('x');
    e.name = 'NotFoundError'; throw e; } }) } };
assert.equal(await opfsClear(navAusente), true, 'ausente = limpo');
assert.equal(await opfsClear(null), false);
// 7) fiacao: progresso NLLB nomeia livre/persistido do status.
const localIa = readFileSync(new URL('../assets/local-ia.js', import.meta.url), 'utf8');
assert.match(localIa, /opfs\.livre/, 'livre ligado no progresso');
assert.match(localIa, /opfs\.persisted/, 'persistido ligado no progresso');
console.log('opfs-1361 ok');
