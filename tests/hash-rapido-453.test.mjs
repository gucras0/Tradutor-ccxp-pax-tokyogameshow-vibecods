// v453 hash rapido E seguro (Gustavo 21/12 20:48): demorando
// conferir, correcao dele sem negligenciar seguranca e sem
// reutilizar cego. Manifesto de pedacos nasce so de conferencia
// inteira contra o pino; depois confere TODOS os bytes com SHA
// nativo. Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PEDACO_HASH_BYTES, conferirPinadoEMontarManifesto,
  conferirManifestoPedacos, manifestoValido, textoProgressoHash }
  from '../assets/hash-rapido-seguro.js';
import { decidirHashHy, marcadorHyConferido } from '../assets/estacao.js';

let ok = 0; const t = async (nome, fn) => { await fn(); ok++; console.log('ok', nome); };
// Arquivo sintetico >2 pedacos, conteudo deterministico.
const total = PEDACO_HASH_BYTES * 2 + 12345;
const bytes = new Uint8Array(total);
for (let i = 0; i < total; i += 4096) bytes[i] = (i / 4096) % 251;
const arquivo = new Blob([bytes]);
const pinado = createHash('sha256').update(bytes).digest('hex');
const pinos = { q4Bytes: total, q4Sha256: pinado, revision: 'rev453' };
let manifesto = null;

await t('passada unica: hash pinado bate e manifesto nasce', async () => {
  const progresso = [];
  const r = await conferirPinadoEMontarManifesto(arquivo,
    { onProgresso: l => progresso.push(l) });
  assert.equal(r.hash, pinado);
  manifesto = r.manifesto;
  assert.equal(manifesto.hashes.length, 3);
  assert.ok(manifestoValido(manifesto, pinos));
  assert.equal(progresso.at(-1), total);
});
await t('conferencia rapida le todos os bytes e aprova integro', async () => {
  const progresso = [];
  const conf = await conferirManifestoPedacos(arquivo, manifesto,
    { onProgresso: l => progresso.push(l) });
  assert.equal(conf.ok, true);
  assert.equal(conf.lidos, total);
  assert.equal(progresso.at(-1), total);
});
await t('um byte trocado no meio: diverge, nomeia pedaco, nao aprova', async () => {
  const adulterado = new Uint8Array(bytes);
  adulterado[PEDACO_HASH_BYTES + 10] ^= 0xff;
  const conf = await conferirManifestoPedacos(
    new Blob([adulterado]), manifesto);
  assert.equal(conf.ok, false);
  assert.equal(conf.motivo, 'pedaco-divergiu');
  assert.equal(conf.pedaco, 1);
});
await t('manifesto adulterado: raiz diverge, nao aprova', async () => {
  const falso = { ...manifesto,
    hashes: manifesto.hashes.map(() => 'a'.repeat(64)) };
  const conf = await conferirManifestoPedacos(arquivo, falso);
  assert.equal(conf.ok, false);
  assert.equal(conf.motivo, 'manifesto-raiz-divergiu');
});
await t('marcador sem manifesto NAO pula cego: confere inteiro', () => {
  const arq = { name: 'hy-mt3-1.8b-q4_k_m.gguf', size: total, lastModified: 1 };
  const marcador = marcadorHyConferido(arq, pinos);
  assert.equal(decidirHashHy({ arquivo: arq, marcador, pinos }),
    'conferir-hash-e-gravar-marcador');
});
await t('marcador com manifesto valido: confere pedacos nativo', () => {
  const arq = { name: 'hy-mt3-1.8b-q4_k_m.gguf', size: total, lastModified: 999 };
  const marcador = marcadorHyConferido(arq, pinos, undefined, manifesto);
  assert.equal(decidirHashHy({ arquivo: arq, marcador, pinos }),
    'conferir-pedacos-nativo');
});
await t('manifesto invalido ou pino trocado: volta ao inteiro/recusa', () => {
  const arq = { name: 'hy-mt3-1.8b-q4_k_m.gguf', size: total, lastModified: 1 };
  const quebrado = marcadorHyConferido(arq, pinos, undefined,
    { ...manifesto, hashes: manifesto.hashes.slice(1) });
  assert.equal(decidirHashHy({ arquivo: arq, marcador: quebrado, pinos }),
    'conferir-hash-e-gravar-marcador');
  const outroPino = marcadorHyConferido(arq,
    { ...pinos, q4Sha256: 'b'.repeat(64) }, undefined, manifesto);
  assert.equal(decidirHashHy({ arquivo: arq, marcador: outroPino, pinos }),
    'recusar-arquivo-alterado');
});
await t('progresso visivel: % MB timer nas duas fases', () => {
  const a = textoProgressoHash({ lidos: total / 2, total,
    decorridoMs: 65000, fase: 'conferindo-pedacos' });
  assert.match(a, /50%/); assert.match(a, /MB/);
  assert.match(a, /timer 1min05s/); assert.match(a, /Parar visivel/);
  assert.match(textoProgressoHash({ lidos: 1, total,
    fase: 'conferindo-hash' }), /pinado inteiro/);
});
await t('worker ligado: pedacos, manifesto, freio, sem pulo cego', () => {
  const w = readFileSync(new URL('../assets/hy-mt3-worker.js',
    import.meta.url), 'utf8');
  assert.match(w, /conferirManifestoPedacos/);
  assert.match(w, /conferirPinadoEMontarManifesto/);
  assert.match(w, /progressoComFreio/);
  assert.doesNotMatch(w, /reusar-sem-reler-hash|sem reler o SHA/);
  const m = readFileSync(new URL('../assets/modelo-local.js',
    import.meta.url), 'utf8');
  assert.match(m, /textoProgressoHash/);
  assert.match(m, /conferindo-pedacos/);
});
console.log('hash-rapido-453', ok + '/' + ok);
