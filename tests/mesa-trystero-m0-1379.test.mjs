import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarCodigoSala, criarAdaptadorMesa, APP_ID_MESA, hashEstadoMesa }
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
  const sala = { acoes, saiu: false, valorEstado: null,
    makeState(nome, init, cfg) { return {
      set(v) { sala.valorEstado = v; },
      onChange(cb) { sala.estadoCb = cb; return () => {}; } }; },
    makeAction(nome, cfg) { const a = { cfg, enviados: [], cb: null,
      onMessage(cb) { a.cb = cb; return () => {}; },
      async send(d, alvo) { a.enviados.push([d, alvo]); } };
      acoes[nome] = a; return a; },
    onUserJoin(cb) { sala.joinCb = cb; return () => {}; },
    onUserLeave(cb) { sala.leaveCb = cb; return () => {}; },
    onError(cb) { return () => {}; },
    async getSelf() { return { roomId: 'mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT' }; },
    async leave() { sala.saiu = true; } };
  return sala;
}
const rolesFake = opts => ({ rolesOpts: opts || {} });
test('adaptador hospeda, envia estado e recebe validado', async () => {
  const sala = salaFalsa(); let recebido = null, evento = '';
  const ad = await criarAdaptadorMesa({ codigo: 'mesa-abc123',
    papel: 'mestre', roles: rolesFake, joinRoom: (cfg, nome) => {
      assert.equal(cfg.appId, APP_ID_MESA); assert.equal(nome, 'mesa-abc123');
      return sala; },
    aoReceberEstado: d => { recebido = d; return true; },
    aoEvento: t => { evento = t; } });
  await ad.enviarEstado([{ t: 'peao', x: 1, y: 2 }]);
  assert.deepEqual(sala.valorEstado.obj, [{ t: 'peao', x: 1, y: 2 }]); assert.equal(sala.valorEstado.revisao, 1);
  await sala.estadoCb({ schema: 1, revisao: 2,
    hash: await hashEstadoMesa([{ t: 'peao', x: 1, y: 2 }]),
    obj: [{ t: 'peao', x: 1, y: 2 }] }, { userId: 'p1' });
  assert.deepEqual(recebido, [{ t: 'peao', x: 1, y: 2 }]);
  await sala.estadoCb('lixo', { userId: 'p1' });
  assert.match(evento, /recusado/);
  await sala.joinCb({ userId: 'p2' }); assert.match(evento, /entrou/);
  await ad.sair(); assert.equal(sala.saiu, true);
});
test('mesa-livre liga M0 sem quebrar um aparelho', () => {
  const s = read('mesa-livre.html');
  assert.match(s, /id="mCodigo"/); assert.match(s, /id="mHospedar"/);
  assert.match(s, /id="mEntrar"/); assert.match(s, /mesa-trystero\.js/);
  assert.match(s, /__mesaAplicar/);
  assert.doesNotMatch(s, /sem multiplayer online/);
});
console.log('mesa trystero m0 ok');
