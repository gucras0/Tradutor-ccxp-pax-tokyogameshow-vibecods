// Qwen lote 1: leitura cdn/p2p/exportar/qualidade/musica + LICENSE.
// Defeitos achados e corrigidos: P2P sem gate de egress; fonte
// OpenDyslexic externa barrada pela CSP. SRI fora do cdn.js é lacuna
// declarada (versão fixada, opt-in), não fingida como coberta.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8');
const { p2pShareAllowed, encodeSignal, decodeSignal, chunkMessage, joinChunks } =
  await import('../assets/p2p.js');
assert.equal(p2pShareAllowed({}), true);
assert.equal(p2pShareAllowed({ missionOn: true }), false);
assert.equal(p2pShareAllowed({ restricted: true }), false);
assert.equal(p2pShareAllowed({ localOnly: true }), false);
assert.deepEqual(decodeSignal(encodeSignal({ type: 'offer', sdp: 'x' })), { type: 'offer', sdp: 'x' });
assert.equal(joinChunks(chunkMessage('glossário '.repeat(5000))), 'glossário '.repeat(5000));
const p2p = read('assets/p2p.js'), basico = read('assets/basico.js');
assert.ok(p2p.includes('iceServers: []'), 'P2P sem STUN/TURN de terceiro');
assert.ok(p2p.includes('canShare'), 'gate de egress no envio P2P');
assert.ok(basico.includes('canShare: () => !missionOn'), 'Modo Missão barra P2P');
const a11y = read('assets/acessibilidade.js');
assert.ok(!a11y.includes("link.href='https://fonts.cdnfonts.com"), 'sem fonte externa barrada pela CSP');
const cdn = read('assets/cdn.js');
assert.ok(cdn.includes('verifySri') && cdn.includes('sha384-'), 'SRI no cdn.js');
assert.ok(!cdn.includes('/+esm'), 'sem +esm dinâmico');
const lic = read('LICENSE');
assert.ok(lic.includes('GNU AFFERO GENERAL PUBLIC LICENSE'), 'LICENSE AGPL íntegra');
const reemit = read('docs/agpl-reemissao-lote1.md');
for (let i = 1; i <= 14; i++)
  assert.ok(reemit.includes('AGPL-' + String(i).padStart(2, '0')), 'AGPL-' + i + ' reemitido');
const musica = read('assets/musica.js');
assert.ok(musica.includes('youtube-nocookie.com'), 'player nocookie');
assert.ok(musica.includes('if (enabled && (consent || interacted)) load()'), 'música sempre com zero terceiro antes do toque (Gustavo 16/12 + pergunta 16)');
console.log('qwen-lote1-leitura OK');
