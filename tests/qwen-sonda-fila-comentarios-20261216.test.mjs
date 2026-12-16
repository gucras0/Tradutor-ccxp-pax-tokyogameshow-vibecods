// Qwen 16/12/2026: sonda não manda chave a terceiros sem consentimento;
// fila não pula livro diferente com mesmo nome/tamanho; comentários não
// contradizem o comportamento executado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keyProbeCandidates, keyProbeNotice, probeUnknownKey } from '../assets/providers.js';
import { queueFingerprint, queueId, queuePlan, queueStore } from '../assets/fila.js';
import { pickKeyIndex } from '../assets/api.js';

const ambiguous = 'sk-' + 'Ab3'.repeat(16);
let calls = 0;
const fetchImpl = async url => {
  calls++;
  return { ok: String(url).includes('moonshot') };
};
assert.equal(await probeUnknownKey(ambiguous, { fetchImpl }), null,
  'sem consentimento explícito, sonda não sai do aparelho');
assert.equal(calls, 0, 'sem consentimento, zero fetch com a chave');
const notice = keyProbeNotice(keyProbeCandidates(ambiguous));
for (const name of ['OpenAI', 'DeepSeek', 'Qwen', 'Kimi', 'Tencent'])
  assert.match(notice, new RegExp(name), `aviso nomeia ${name}`);
assert.match(notice, /GET.*\/models/i, 'aviso diz que só lista modelos');
assert.match(notice, /nenhum livro|sem livro/i, 'aviso diz que livro não vai');
assert.equal(await probeUnknownKey(ambiguous, { fetchImpl, consent: true }), 'kimi',
  'com consentimento, para na primeira empresa que aceita');
assert.ok(calls > 0 && calls <= 5, 'sonda consentida é limitada às candidatas');

const fileA = new File(['conteudo A'.repeat(4000)], 'mesmo.pdf', { type: 'application/pdf' });
const fileB = new File(['conteudo B'.repeat(4000)], 'mesmo.pdf', { type: 'application/pdf' });
assert.equal(fileA.size, fileB.size);
const [fpA, fpB, fpA2] = await Promise.all([
  queueFingerprint([fileA]), queueFingerprint([fileB]), queueFingerprint([fileA]),
]);
assert.ok(fpA && fpB, 'impressão de conteúdo existe');
assert.notEqual(fpA, fpB, 'conteúdo diferente gera impressão diferente');
assert.equal(fpA, fpA2, 'mesmo conteúdo gera a mesma impressão');
assert.notEqual(
  queueId('livro', fileA.name, fileA.size, fpA),
  queueId('livro', fileB.name, fileB.size, fpB),
  'mesmo nome/tamanho, conteúdo diferente: ids diferentes');
assert.equal(
  queueId('livro', "Avaꞌi.pdf", 10, fpA),
  queueId('livro', "ava'i.pdf", 10, fpA),
  'título normaliza NFC/caixa/puso só na identidade');

const ambiguousPlan = queuePlan(
  [{ id: 'x', title: 'um' }, { id: 'x', title: 'dois' }],
  new Set(['x']));
assert.equal(ambiguousPlan.skipped.length, 0,
  'id duplicado no lote é ambíguo: nunca pula como pronto');
assert.equal(ambiguousPlan.pending.length, 2);
assert.equal(ambiguousPlan.ambiguous.length, 2, 'ambiguidade é nomeada');
await assert.rejects(() => queueStore.clear(), /confirma/i,
  'limpar registro da fila exige confirmação explícita');

assert.equal(pickKeyIndex(
  [{ provider: 'gemini' }, { provider: 'gemini' }],
  [
    { disabled: false, cooldownUntil: Date.now() + 60000, inflight: 0, aimd: 2 },
    { disabled: false, cooldownUntil: 0, inflight: 2, aimd: 2 },
  ]), -1, 'pool todo saturado/cooldown: -1, não martela');

const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const providers = readFileSync(new URL('../assets/providers.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.doesNotMatch(api, /saturada\/lotada só entra se nenhuma elegível/);
assert.doesNotMatch(api, /sucesso sobe o limite da\s*\n\/\/ chave devagar \(\+1\/limite\)/);
assert.doesNotMatch(api, /Sem ligar, teto 4 de sempre/);
assert.doesNotMatch(providers, /detecção é local, sem sondar\s*\n\/\/ empresa nenhuma/);
assert.match(basico, /keyProbeNotice/, 'tela mostra destinos antes de sondar');
assert.match(basico, /consent:\s*true/, 'tela só sonda depois do consentimento');
console.log('qwen sonda/fila/comentários OK');
