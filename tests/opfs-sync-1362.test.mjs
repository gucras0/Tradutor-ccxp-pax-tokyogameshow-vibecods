import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Externa OPFS sync auditada: sync handle so no Worker (correto),
// mas proposta tinha furos provados: caminho livre apagava
// checkpoint/modelo do OPFS, abrir duplicado vazava handle,
// ler devolvia buffer maior que bytes lidos, faixa negativa,
// escrita parcial aceita, ping fingia suporte sync, ponte sem
// timeout e lerArquivo inteiro sem teto no G15.
import { validarCaminhoOpfsSync, decisaoQuotaSync,
  criarManipuladorOpfsSync, OPFS_SYNC_MAX_CHUNK }
  from '../assets/opfs-sync-core.js';
import { criarPonteOpfsSync } from '../assets/opfs-sync.js';

// 1) caminho isolado na pasta tradutor-sync, sem fuga.
assert.deepEqual(validarCaminhoOpfsSync('paginas/p1.png'),
  ['tradutor-sync', 'paginas', 'p1.png']);
for (const mau of ['', '/etc', '../tradutor-checkpoint.json',
  'a/../../x', 'a\\b', 'a//b', '.', 'a/./b', 'x'.repeat(201)])
  assert.throws(() => validarCaminhoOpfsSync(mau),
    /caminho-invalido/, mau);

// 2) quota honesta: invalida nao bloqueia nem inventa; cheia barra;
//    sobrescrever mesmo tamanho nao conta duas vezes.
assert.deepEqual(decisaoQuotaSync({ usage: NaN, quota: 'x', need: 10 }),
  { ok: true, motivo: 'quota-nao-medida', livre: null });
assert.equal(decisaoQuotaSync(
  { usage: 90, quota: 100, need: 20, existente: 0 }).ok, false);
assert.equal(decisaoQuotaSync(
  { usage: 90, quota: 100, need: 20, existente: 20 }).ok, true);

// 3) manipulador com OPFS fake: gravar/ler/fechar/apagar de verdade.
function fakeStorage() {
  const arquivos = new Map(); const dirsCriadas = [];
  const dir = prefixo => ({
    getDirectoryHandle: async (nome, opts) => {
      if (!opts?.create && !dirsCriadas.includes(prefixo + nome)) {
        const e = new Error('x'); e.name = 'NotFoundError'; throw e; }
      dirsCriadas.push(prefixo + nome);
      return dir(prefixo + nome + '/'); },
    getFileHandle: async (nome, opts) => {
      const chave = prefixo + nome;
      if (!arquivos.has(chave)) {
        if (!opts?.create) { const e = new Error('x');
          e.name = 'NotFoundError'; throw e; }
        arquivos.set(chave, new Uint8Array(0)); }
      return { createSyncAccessHandle: async () => ({
        getSize: () => arquivos.get(chave).length,
        read: (view, { at }) => { const d = arquivos.get(chave)
          .subarray(at, at + view.length); view.set(d); return d.length; },
        write: (data, { at }) => { // escrita parcial: metade por vez
          const n = Math.max(1, Math.ceil(data.length / 2));
          const atual = arquivos.get(chave);
          const novo = new Uint8Array(Math.max(atual.length, at + n));
          novo.set(atual); novo.set(data.subarray(0, n), at);
          arquivos.set(chave, novo); return n; },
        truncate: size => { const atual = arquivos.get(chave);
          const novo = new Uint8Array(size);
          novo.set(atual.subarray(0, size)); arquivos.set(chave, novo); },
        flush: () => {}, close: () => {} }) }; },
    removeEntry: async nome => { const chave = prefixo + nome;
      if (!arquivos.delete(chave)) { const e = new Error('x');
        e.name = 'NotFoundError'; throw e; } } });
  return { arquivos, dirsCriadas,
    storage: { getDirectory: async () => dir(''),
      estimate: async () => ({ usage: 10, quota: 1000 }) } };
}
const fake = fakeStorage();
const h = criarManipuladorOpfsSync({ storage: fake.storage });
let r = await h({ id: 1, op: 'ping' });
assert.equal(r.ok, true);
assert.equal(r.syncHandle, 'nao-medido', 'ping nao finge suporte sync');
assert.equal(r.livre, 990);
// abrir sem create nao cria pasta nem arquivo
r = await h({ id: 2, op: 'abrir', path: 'nada/x.bin', create: false });
assert.equal(r.ok, false); assert.deepEqual(fake.dirsCriadas, []);
r = await h({ id: 3, op: 'abrir', path: 'paginas/p1.bin', create: true });
assert.equal(r.ok, true); assert.equal(r.size, 0);
r = await h({ id: 4, op: 'abrir', path: 'paginas/p1.bin', create: true });
assert.equal(r.ok, false); assert.equal(r.code, 'handle-ja-aberto');
// escrita parcial completada em loop
const dados = new TextEncoder().encode('tradutor-opfs-sync-ok');
r = await h({ id: 5, op: 'escrever', path: 'paginas/p1.bin',
  at: 0, buffer: dados.buffer, flush: true });
assert.equal(r.bytes, dados.length);
r = await h({ id: 6, op: 'ler', path: 'paginas/p1.bin', at: 0, length: 999 });
assert.equal(r.bytes, dados.length);
assert.equal(r.buffer.byteLength, dados.length, 'buffer so bytes lidos');
assert.equal(new TextDecoder().decode(r.buffer), 'tradutor-opfs-sync-ok');
// faixa invalida e chunk acima do teto barram nomeados
r = await h({ id: 7, op: 'ler', path: 'paginas/p1.bin', at: -1 });
assert.equal(r.code, 'faixa-invalida');
r = await h({ id: 8, op: 'escrever', path: 'paginas/p1.bin', at: 0,
  buffer: new ArrayBuffer(OPFS_SYNC_MAX_CHUNK + 1) });
assert.equal(r.code, 'chunk-grande-demais');
r = await h({ id: 9, op: 'ping' });
assert.equal(r.syncHandle, 'provado-nesta-sessao');
await h({ id: 10, op: 'fechar', path: 'paginas/p1.bin' });
r = await h({ id: 11, op: 'apagar', path: 'paginas/p1.bin' });
assert.equal(r.ok, true);
r = await h({ id: 12, op: 'apagar', path: 'paginas/p1.bin' });
assert.equal(r.ok, true); assert.equal(r.jaAusente, true);
// caminho de fuga barra no manipulador tambem
r = await h({ id: 13, op: 'apagar', path: '../tradutor-checkpoint.json' });
assert.equal(r.ok, false); assert.equal(r.code, 'caminho-invalido');

// 4) ponte: timeout nomeado, gravar/ler em chunks, teto de leitura.
function fakeWorkerFactory(manipulador) {
  return () => { const w = { onmessage: null, onerror: null,
    postMessage: msg => { manipulador(msg).then(resp =>
      w.onmessage?.({ data: resp })); },
    terminate: () => {} }; return w; };
}
const fake2 = fakeStorage();
const ponte = criarPonteOpfsSync({
  workerFactory: fakeWorkerFactory(
    criarManipuladorOpfsSync({ storage: fake2.storage })),
  timeoutMs: 1000 });
const gravado = await ponte.gravarArquivo('teste/ping.bin', dados);
assert.equal(gravado.ok, true); assert.equal(gravado.bytes, dados.length);
const lido = await ponte.lerArquivo('teste/ping.bin');
assert.equal(new TextDecoder().decode(lido.buffer),
  'tradutor-opfs-sync-ok');
const grande = await ponte.lerArquivo('teste/ping.bin', { maxBytes: 4 });
assert.equal(grande.ok, false);
assert.equal(grande.motivo, 'arquivo-grande-demais');
ponte.terminarWorker();
const ponteMorta = criarPonteOpfsSync({
  workerFactory: () => ({ postMessage: () => {}, terminate: () => {} }),
  timeoutMs: 20 });
await assert.rejects(ponteMorta.ping(), /opfs-sync-timeout/);

// 5) fiacao: worker fino importa o core; sw pre-cacheia os tres.
const worker = readFileSync(
  new URL('../assets/opfs-sync-worker.js', import.meta.url), 'utf8');
assert.match(worker, /opfs-sync-core\.js\?v=/);
assert.match(worker, /createSyncAccessHandle|criarManipuladorOpfsSync/);
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
for (const m of ['opfs-sync', 'opfs-sync-core', 'opfs-sync-worker'])
  assert.ok(sw.includes(`'${m}'`), m + ' no pre-cache');
console.log('opfs-sync-1362 ok');
