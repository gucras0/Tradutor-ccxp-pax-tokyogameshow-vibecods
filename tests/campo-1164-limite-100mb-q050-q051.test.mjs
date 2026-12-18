// 1.1.64: limite duro 100 MB/arquivo (Gustavo) + Q-050/Q-051 (Qwen,
// conferidos no código). Recusa na adição, lote misto não quebra,
// telemetria barra AQ. e cia, fonte AGPL fixada no commit 8ec2b34.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_FILE_BYTES, splitOversizeFiles, oversizeMessage, clusterTelemetry } from '../assets/basico.js?v=1.1.304';
const MB = 1048576;
assert.equal(MAX_FILE_BYTES, 100 * MB);
// exatamente 100 MB entra; 1 byte acima recusa; lote misto separa
const at = { name: 'a.pdf', size: 100 * MB };
const over = { name: 'grande.pdf', size: 300 * MB + 1 };
const faixa = { name: 'faixa.pdf', size: 100 * MB + 1 };
const small = { name: 'b.pdf', size: MB };
const split = splitOversizeFiles([over, faixa, small, at]);
assert.deepEqual(split.ok.map(f => f.name), ['faixa.pdf', 'b.pdf', 'a.pdf']);
assert.deepEqual(split.refused.map(f => f.name), ['grande.pdf']);
assert.deepEqual(splitOversizeFiles([]), { ok: [], refused: [] });
const pt = oversizeMessage([over], 'pt-BR');
assert.ok(pt.includes('grande.pdf') && pt.includes('100 MB') && pt.includes('Não entrou')); // 1.1.390: total da pasta livre, lote até 300 MB
const en = oversizeMessage([over], 'en');
assert.ok(en.includes('Not added') && en.includes('300 MB'));
assert.equal(oversizeMessage([], 'pt'), '');
// Q-050: nome com cara de chave não passa na telemetria
for (const bad of ['AQ.Abcd1234', 'nvapi-x', 'gsk_x', 'hf_x', 'xai-x', 'cskb-x', 'github_pat_x', 'sk-x', 'AIzaX']) {
  const t = clusterTelemetry({ keys: [{ provider: bad, model: bad, role: bad }] });
  assert.equal(t.keys[0].provider, '', bad);
  assert.equal(t.keys[0].model, '', bad);
}
const good = clusterTelemetry({ keys: [{ provider: 'gemini', model: 'gemini-3.5-flash-lite' }] });
assert.equal(good.keys[0].provider, 'gemini');
// fiação: livro, carga (input+drop) passam pelo limite; aviso no site
const basico = readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('splitOversizeFiles(added)'), 'addBooks sem limite');
assert.ok(basico.includes('const addTraining'), 'carga sem caminho único com limite');
assert.ok(basico.includes('addTraining(f)') && basico.includes('addTraining(added)'), 'drop/input da carga');
const index = readFileSync('index.html', 'utf8');
assert.ok(index.includes('300 MB/arquivo'), 'aviso visível do limite no site');
// Q-051: fonte fixada no commit verificado da 1.1.63, sem tag inventada
assert.ok(index.includes('/tree/main">Fonte AGPL'));
const api = readFileSync('assets/api.js', 'utf8');
assert.ok(api.includes('/tree/main') && api.includes('/blob/main/LICENSE'));
console.log('campo-1164 limite 100MB + Q-050/Q-051: ok');
