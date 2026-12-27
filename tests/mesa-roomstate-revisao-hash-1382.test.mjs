import test from 'node:test'; import assert from 'node:assert/strict';
import { criarAdaptadorMesa, hashEstadoMesa, validarEnvelopeMesa }
  from '../assets/mesa-trystero.js';
// Terra (MIT, app React inteiro) e NetplayJS (ISC, netcode de tick +
// servidor de sinalizacao) auditados: nao substituem o Trystero ja
// ligado (roles/makeState/firewall). O que faltava provado era
// RoomState com revisao + hash + reconexao sobre o transporte atual.
const rolesFake = opts => ({ rolesOpts: opts || {} });
function salaFalsa(roomId) {
  const acoes = {}; let estadoCb = null;
  const sala = { acoes, valorEstado: null, saiu: false,
    makeState(nome, init, cfg) { sala.cfgEstado = cfg;
      return { set(v) { sala.valorEstado = v; },
        onChange(cb) { estadoCb = cb; return () => {}; } }; },
    disparaEstado(v, meta) { return estadoCb(v, meta); },
    makeAction(nome, cfg) { const a = { cfg, enviados: [], cb: null,
      onMessage(cb) { a.cb = cb; return () => {}; },
      async send(d, alvo) { a.enviados.push([d, alvo]); } };
      acoes[nome] = a; return a; },
    onUserJoin(cb) { sala.joinCb = cb; return () => {}; },
    onUserLeave(cb) { sala.leaveCb = cb; return () => {}; },
    onError(cb) { sala.errCb = cb; return () => {}; },
    async getSelf() { return { roomId, userId: 'u1' }; },
    async leave() { sala.saiu = true; } };
  return sala;
}
test('hash canonico: ordem de chaves nao muda, conteudo muda', async () => {
  const a = await hashEstadoMesa([{ t: 'peao', x: 1, y: 2 }]);
  const b = await hashEstadoMesa([{ y: 2, x: 1, t: 'peao' }]);
  const c = await hashEstadoMesa([{ t: 'peao', x: 2, y: 2 }]);
  assert.match(a, /^[0-9a-f]{64}$/); assert.equal(a, b); assert.notEqual(a, c);
});
test('envelope exige schema, revisao inteira e hash confere', async () => {
  const obj = [{ t: 'peao', x: 1, y: 2 }];
  const hash = await hashEstadoMesa(obj);
  assert.equal((await validarEnvelopeMesa(
    { schema: 1, revisao: 3, hash, obj })).ok, true);
  assert.equal((await validarEnvelopeMesa(
    { schema: 1, revisao: 3, hash: '0'.repeat(64), obj })).ok, false);
  assert.equal((await validarEnvelopeMesa(
    { schema: 2, revisao: 3, hash, obj })).ok, false);
  assert.equal((await validarEnvelopeMesa(
    { schema: 1, revisao: 1.5, hash, obj })).ok, false);
  assert.equal((await validarEnvelopeMesa(obj)).ok, false);
});
test('Mestre publica revisao crescente; jogador recusa velha e hash errado', async () => {
  const salaM = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  const mestre = await criarAdaptadorMesa({ codigo: 'mesa-abc123',
    papel: 'mestre', joinRoom: () => salaM, roles: rolesFake,
    aoReceberEstado: () => true, aoEvento: () => {} });
  await mestre.enviarEstado([{ t: 'peao', x: 1, y: 2 }]);
  const env1 = salaM.valorEstado;
  assert.equal(env1.schema, 1); assert.equal(env1.revisao, 1);
  assert.equal(env1.hash, await hashEstadoMesa(env1.obj));
  await mestre.enviarEstado([{ t: 'peao', x: 5, y: 2 }]);
  const env2 = salaM.valorEstado;
  assert.equal(env2.revisao, 2); assert.notEqual(env2.hash, env1.hash);
  assert.equal(mestre.prova().revisao, 2); assert.equal(mestre.prova().hash, env2.hash); assert.equal(mestre.prova().pares, 0);

  const salaJ = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  let recebido = null; const eventos = [];
  const jogador = await criarAdaptadorMesa({
    codigo: 'mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT', papel: 'jogador',
    joinRoom: () => salaJ, roles: rolesFake,
    aoReceberEstado: d => { recebido = d; return true; },
    aoEvento: t => eventos.push(t) });
  await salaJ.disparaEstado(env2, { userId: 'mestre1' });
  assert.deepEqual(recebido, env2.obj);
  assert.equal(jogador.prova().revisao, 2); assert.equal(jogador.prova().hash, env2.hash);
  // replay velho nao volta a mesa para tras
  recebido = null;
  await salaJ.disparaEstado(env1, { userId: 'mestre1' });
  assert.equal(recebido, null);
  assert.ok(eventos.some(t => /revisao velha/.test(t)));
  // hash adulterado nao aplica
  await salaJ.disparaEstado({ ...env2, revisao: 3, hash: 'f'.repeat(64) },
    { userId: 'mestre1' });
  assert.equal(recebido, null);
  assert.ok(eventos.some(t => /hash/.test(t)));
});
test('proposta com base velha e recusada e Mestre reenvia snapshot', async () => {
  const salaM = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  let recebido = null; const eventos = [];
  const mestre = await criarAdaptadorMesa({ codigo: 'mesa-abc123',
    papel: 'mestre', joinRoom: () => salaM, roles: rolesFake,
    aoReceberEstado: d => { recebido = d; return true; },
    aoEvento: t => eventos.push(t) });
  await mestre.enviarEstado([{ t: 'peao', x: 1, y: 2 }]);
  // proposta baseada na revisao 0 (velha): nao aplica, snapshot reenviado
  salaM.valorEstado = null;
  await salaM.acoes.proposta.cb({ tipo: 'proposta', baseRevisao: 0,
    obj: [{ t: 'peao', x: 9, y: 9 }] }, { userId: 'jogador1' });
  assert.equal(recebido, null);
  assert.equal(salaM.valorEstado.revisao, 1);
  assert.ok(eventos.some(t => /base velha/.test(t)));
  // proposta na revisao atual: aplica e vira revisao 2
  await salaM.acoes.proposta.cb({ tipo: 'proposta', baseRevisao: 1,
    obj: [{ t: 'peao', x: 9, y: 9 }] }, { userId: 'jogador1' });
  assert.deepEqual(recebido, [{ t: 'peao', x: 9, y: 9 }]);
  assert.equal(salaM.valorEstado.revisao, 2);
});
test('reconexao: quem entra depois recebe snapshot atual do Mestre', async () => {
  const salaM = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  const mestre = await criarAdaptadorMesa({ codigo: 'mesa-abc123',
    papel: 'mestre', joinRoom: () => salaM, roles: rolesFake,
    aoReceberEstado: () => true, aoEvento: () => {} });
  await mestre.enviarEstado([{ t: 'ficha', x: 3, y: 4 }]);
  salaM.valorEstado = null;
  await salaM.joinCb({ userId: 'jogador-que-voltou' });
  assert.equal(salaM.valorEstado.revisao, 1);
  assert.deepEqual(salaM.valorEstado.obj, [{ t: 'ficha', x: 3, y: 4 }]);
  assert.equal(mestre.prova().pares, 1);
});
console.log('mesa roomstate revisao hash ok');
