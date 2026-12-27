import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarCodigoSala, validarEstadoMesaRemoto, criarAdaptadorMesa, hashEstadoMesa,
  TRYSTERO_VERSAO, TRYSTERO_URL } from '../assets/mesa-trystero.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Trystero 0.27.0 MIT fixado: roles selfAsAdmin, makeState admin,
// proposta do jogador, firewall antes de aplicar. Campo 2 aparelhos
// segue NAO PROVADO; este teste e estrutural com sala falsa.
test('versao fixada e codigo com identidade do Mestre', () => {
  assert.equal(TRYSTERO_VERSAO, '0.27.0');
  assert.equal(TRYSTERO_URL, 'https://esm.run/trystero@0.27.0');
  const base = validarCodigoSala('mesa-abc123');
  assert.equal(base.ok, true); assert.equal(base.mestreId, null);
  const full = validarCodigoSala('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  assert.equal(full.ok, true);
  assert.equal(full.mestreId, '9fX2kLm8pQr7vBn3wZy4xT');
  assert.equal(validarCodigoSala('mesa-abc123~curto').ok, false);
});
test('firewall recusa geometria invalida e campo proibido', () => {
  assert.equal(validarEstadoMesaRemoto([{ t: 'peao', x: 1, y: 2 }]).ok, true);
  assert.equal(validarEstadoMesaRemoto([{ t: 'peao', x: NaN, y: 2 }]).ok, false);
  assert.equal(validarEstadoMesaRemoto([{ t: 'peao', x: 1e9, y: 2 }]).ok, false);
  assert.equal(validarEstadoMesaRemoto([{ t: 'codigo', x: 1, y: 2 }]).ok, false);
  assert.equal(validarEstadoMesaRemoto([{ t: 'peao', x: 1, y: 2, bookText: 'x' }]).ok, false);
  assert.equal(validarEstadoMesaRemoto('lixo').ok, false);
  assert.equal(validarEstadoMesaRemoto([{ t: 'imagem', x: 1, y: 2, w: 10, h: 10,
    src: 'data:image/svg+xml;base64,PHNjcmlwdD4=' }]).ok, false);
  assert.equal(validarEstadoMesaRemoto([{ t: 'imagem', x: 1, y: 2, w: 10, h: 10,
    src: 'data:image/png;base64,iVBORw0KGgo=' }]).ok, true);
  assert.equal(validarEstadoMesaRemoto(Array(513).fill({ t: 'peao', x: 1, y: 2 })).ok, false);
});
function salaFalsa(roomId) {
  const acoes = {}; let estadoCb = null;
  const sala = { acoes, saiu: false, cfgEstado: null, valorEstado: null,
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
const rolesFake = opts => ({ rolesOpts: opts || {} });
test('Mestre hospeda com roles e publica makeState admin', async () => {
  const sala = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  let cfgJoin = null, nomeJoin = null, recebido = null;
  const ad = await criarAdaptadorMesa({ codigo: 'mesa-abc123', papel: 'mestre',
    joinRoom: (cfg, nome) => { cfgJoin = cfg; nomeJoin = nome; return sala; },
    roles: rolesFake,
    aoReceberEstado: d => { recebido = d; return true; },
    aoEvento: () => {} });
  assert.equal(nomeJoin, 'mesa-abc123');
  assert.deepEqual(cfgJoin.use[0].rolesOpts, { selfAsAdmin: true });
  assert.equal(cfgJoin.maxUsers, 6);
  assert.deepEqual(sala.cfgEstado.roles, ['admin']);
  assert.equal(sala.cfgEstado.maxBytes, 65536);
  assert.equal(ad.codigoCompleto, 'mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  await ad.enviarEstado([{ t: 'peao', x: 1, y: 2 }]);
  assert.deepEqual(sala.valorEstado.obj, [{ t: 'peao', x: 1, y: 2 }]); assert.equal(sala.valorEstado.revisao, 1);
  // proposta do jogador: Mestre valida, aplica e republica
  await sala.acoes.proposta.cb({ tipo: 'proposta', baseRevisao: 1, obj: [{ t: 'peao', x: 9, y: 9 }] },
    { userId: 'jogador1' });
  assert.deepEqual(recebido, [{ t: 'peao', x: 9, y: 9 }]);
  assert.deepEqual(sala.valorEstado.obj, [{ t: 'peao', x: 9, y: 9 }]); assert.equal(sala.valorEstado.revisao, 2);
  // proposta invalida nao aplica nem republica
  recebido = null;
  await sala.acoes.proposta.cb({ tipo: 'proposta', baseRevisao: 2, obj: [{ t: 'peao', x: NaN, y: 1 }] },
    { userId: 'jogador1' });
  assert.equal(recebido, null);
  await ad.sair(); assert.equal(sala.saiu, true);
});
test('jogador exige codigo completo e envia proposta', async () => {
  await assert.rejects(criarAdaptadorMesa({ codigo: 'mesa-abc123',
    papel: 'jogador', joinRoom: () => salaFalsa('x'), roles: rolesFake }),
    /codigo-sem-identidade-do-mestre/);
  const sala = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  let recebido = null, cfgJoin = null;
  const ad = await criarAdaptadorMesa({
    codigo: 'mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT', papel: 'jogador',
    joinRoom: cfg => { cfgJoin = cfg; return sala; }, roles: rolesFake,
    aoReceberEstado: d => { recebido = d; return true; }, aoEvento: () => {} });
  assert.deepEqual(cfgJoin.use[0].rolesOpts, {});
  const envFicha = { schema: 1, revisao: 1,
    hash: await hashEstadoMesa([{ t: 'ficha', x: 3, y: 4 }]),
    obj: [{ t: 'ficha', x: 3, y: 4 }] };
  await sala.disparaEstado(envFicha, { userId: 'mestre1' });
  assert.deepEqual(recebido, [{ t: 'ficha', x: 3, y: 4 }]);
  await sala.disparaEstado({ schema: 1, revisao: 2, hash: 'x', obj: [{ t: 'peao', x: Infinity, y: 1 }] }, { userId: 'mestre1' });
  assert.deepEqual(recebido, [{ t: 'ficha', x: 3, y: 4 }]);
  await ad.enviarEstado([{ t: 'peao', x: 5, y: 6 }]);
  assert.equal(sala.acoes.proposta.enviados.length, 1);
  assert.equal(sala.valorEstado, null);
});
test('mesa-livre mostra codigo completo e adaptador sem API velha', () => {
  const s = read('mesa-livre.html'); const a = read('assets/mesa-trystero.js');
  assert.match(s, /codigoCompleto/);
  assert.doesNotMatch(a, /onPeerJoin\s*=/);
  assert.doesNotMatch(a, /\.onMessage\s*=/);
  assert.doesNotMatch(a, /esm\.run\/trystero['"]/);
});
console.log('mesa trystero v2 ok');
