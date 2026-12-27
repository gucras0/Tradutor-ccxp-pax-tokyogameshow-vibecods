import test from 'node:test'; import assert from 'node:assert/strict';
import { guardarMesaLocal, carregarMesaLocal }
  from '../assets/mesa-persistencia.js';
import { criarAdaptadorMesa, CAPACIDADE_MESA, validarEstadoMesaRemoto }
  from '../assets/mesa-trystero.js';
// Togetherness (sjbrown, local-first, IndexedDB + P2P; licenca
// relatada GPL-3.0/AGPL em fontes diferentes) auditado: conceito
// aproveitado, nenhum codigo copiado. Buracos provados aqui:
// mesa so em localStorage (teto ~5MB, imagem estoura), jogador nao
// sabia que o Mestre saiu (host perdido sem nome), capacidade da
// sala sem contrato nomeado.
const rolesFake = opts => ({ rolesOpts: opts || {} });
function salaFalsa(roomId) {
  const acoes = {}; let estadoCb = null;
  const sala = { acoes, valorEstado: null, cfgJoin: null,
    makeState(nome, init, cfg) {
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
const lsFake = () => { const m = new Map(); return {
  getItem: k => m.has(k) ? m.get(k) : null,
  setItem: (k, v) => m.set(k, String(v)), _m: m }; };
const bancoFake = () => { const m = new Map(); return {
  async get(k) { return m.get(k); },
  async put(k, v) { m.set(k, v); }, _m: m }; };

test('persistencia: IndexedDB guarda e carrega; mais novo vence', async () => {
  const ls = lsFake(), banco = bancoFake();
  const obj = [{ t: 'peao', x: 1, y: 2 }];
  const r = await guardarMesaLocal(obj,
    { localStorage: ls, abrirBanco: async () => banco, agora: () => 1000 });
  assert.equal(r.fonte, 'indexeddb+localstorage');
  const lido = await carregarMesaLocal(
    { localStorage: ls, abrirBanco: async () => banco });
  assert.deepEqual(lido.obj, obj); assert.equal(lido.fonte, 'indexeddb');
  // localStorage mais novo (outra aba salvou depois) vence o IDB
  ls.setItem('mesa-livre', JSON.stringify([{ t: 'ficha', x: 9, y: 9 }]));
  ls.setItem('mesa-livre-salvo-em', '2000');
  const lido2 = await carregarMesaLocal(
    { localStorage: ls, abrirBanco: async () => banco });
  assert.deepEqual(lido2.obj, [{ t: 'ficha', x: 9, y: 9 }]);
  assert.equal(lido2.fonte, 'localstorage');
});
test('persistencia: sem IndexedDB cai nomeado para localStorage', async () => {
  const ls = lsFake();
  const obj = [{ t: 'dado', x: 3, y: 4, lados: 6, v: 2 }];
  const r = await guardarMesaLocal(obj, { localStorage: ls,
    abrirBanco: async () => { throw new Error('idb-indisponivel'); },
    agora: () => 500 });
  assert.equal(r.fonte, 'localstorage');
  assert.match(r.motivo, /indexeddb/);
  const lido = await carregarMesaLocal({ localStorage: ls,
    abrirBanco: async () => { throw new Error('idb-indisponivel'); } });
  assert.deepEqual(lido.obj, obj);
  // nada guardado: null nomeado, nunca mesa inventada
  const vazio = await carregarMesaLocal({ localStorage: lsFake(),
    abrirBanco: async () => bancoFake() });
  assert.equal(vazio.obj, null);
});
test('capacidade nomeada: 6 jogadores, 512 objetos, 512 KiB', async () => {
  assert.deepEqual({ ...CAPACIDADE_MESA },
    { jogadores: 6, objetos: 512, estadoBytes: 512 * 1024 });
  const muitos = Array.from({ length: 513 }, () => ({ t: 'peao', x: 1, y: 2 }));
  assert.equal(validarEstadoMesaRemoto(muitos).motivo, 'objetos-acima-de-512');
  const sala = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  let cfgJoin = null;
  await criarAdaptadorMesa({ codigo: 'mesa-abc123', papel: 'mestre',
    joinRoom: cfg => { cfgJoin = cfg; return sala; }, roles: rolesFake,
    aoReceberEstado: () => true, aoEvento: () => {} });
  assert.equal(cfgJoin.maxUsers, CAPACIDADE_MESA.jogadores);
});
test('host perdido: jogador sabe, nomeia e nao envia para o vazio', async () => {
  const salaJ = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
  const eventos = [];
  const jogador = await criarAdaptadorMesa({
    codigo: 'mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT', papel: 'jogador',
    joinRoom: () => salaJ, roles: rolesFake,
    aoReceberEstado: () => true, aoEvento: t => eventos.push(t) });
  assert.equal(jogador.prova().mestrePresente, false);
  await salaJ.joinCb({ userId: '9fX2kLm8pQr7vBn3wZy4xT' });
  assert.equal(jogador.prova().mestrePresente, true);
  await salaJ.leaveCb({ userId: '9fX2kLm8pQr7vBn3wZy4xT' });
  assert.equal(jogador.prova().mestrePresente, false);
  assert.ok(eventos.some(t => /Mestre saiu/.test(t)
    && /NAO SUPORTADA/.test(t) && /continua guardada/.test(t)));
  await assert.rejects(
    jogador.enviarEstado([{ t: 'peao', x: 1, y: 2 }]), /mestre-ausente/);
  // Mestre volta: presenca restaura e envio volta a valer
  await salaJ.joinCb({ userId: '9fX2kLm8pQr7vBn3wZy4xT' });
  assert.equal(jogador.prova().mestrePresente, true);
  await jogador.enviarEstado([{ t: 'peao', x: 1, y: 2 }]);
  assert.equal(salaJ.acoes.proposta.enviados.length, 1);
});
console.log('mesa persistencia host capacidade ok');
