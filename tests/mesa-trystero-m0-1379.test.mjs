import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarCodigoSala, criarAdaptadorMesa, APP_ID_MESA }
  from '../assets/mesa-trystero.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Trystero MIT (dmotz/trystero): joinRoom({appId}, sala),
// makeAction(nome). Adaptador M0 sem copiar codigo da biblioteca:
// carrega so por acao explicita, estado validado antes de aplicar.
test('codigo de sala fechado', () => {
  assert.equal(validarCodigoSala('mesa-abc123').ok, true);
  assert.equal(validarCodigoSala('x').ok, false);
  assert.equal(validarCodigoSala('com espaco!').ok, false);
  assert.ok(APP_ID_MESA.length > 8);
});
function salaFalsa() {
  const acoes = {};
  return { acoes, onPeerJoin: null, onPeerLeave: null, saiu: false,
    makeAction(nome) { const a = { enviados: [], onMessage: null,
      send(d, alvo) { a.enviados.push([d, alvo]); } };
      acoes[nome] = a; return a; },
    leave() { this.saiu = true; } };
}
test('adaptador hospeda, envia estado e recebe validado', async () => {
  const sala = salaFalsa(); let recebido = null, evento = '';
  const ad = await criarAdaptadorMesa({ codigo: 'mesa-abc123',
    papel: 'mestre', joinRoom: (cfg, nome) => {
      assert.equal(cfg.appId, APP_ID_MESA); assert.equal(nome, 'mesa-abc123');
      return sala; },
    aoReceberEstado: d => { recebido = d; return true; },
    aoEvento: t => { evento = t; } });
  ad.enviarEstado([{ t: 'peao', x: 1, y: 2 }]);
  assert.equal(sala.acoes.estado.enviados.length, 1);
  sala.acoes.estado.onMessage({ tipo: 'estado', obj: [{ t: 'peao' }] },
    { peerId: 'p1' });
  assert.deepEqual(recebido, [{ t: 'peao' }]);
  sala.acoes.estado.onMessage({ tipo: 'estado', obj: 'lixo' }, { peerId: 'p1' });
  assert.match(evento, /recusado/);
  sala.onPeerJoin('p2'); assert.match(evento, /entrou/);
  ad.sair(); assert.equal(sala.saiu, true);
});
test('mesa-livre liga M0 sem quebrar um aparelho', () => {
  const s = read('mesa-livre.html');
  assert.match(s, /id="mCodigo"/); assert.match(s, /id="mHospedar"/);
  assert.match(s, /id="mEntrar"/); assert.match(s, /mesa-trystero\.js/);
  assert.match(s, /__mesaAplicar/);
  assert.doesNotMatch(s, /sem multiplayer online/);
});
console.log('mesa trystero m0 ok');
