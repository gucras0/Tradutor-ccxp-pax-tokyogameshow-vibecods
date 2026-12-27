import test from 'node:test'; import assert from 'node:assert/strict';
import { criarAdaptadorMesa, validarRolagemMesa, validarPerfilJogador }
  from '../assets/mesa-trystero.js';
import { readFileSync } from 'node:fs';
// Analise externa 26/12/2026 noite, pergunta 1: Trystero confirmado;
// ja existia makeState/revisao/hash/base-velha/IndexedDB. Faltava
// makeUserState (perfil) e makeAction de rolagem com firewall.
const rolesFake = opts => ({ rolesOpts: opts || {} });
function salaFalsa(roomId) {
  const acoes = {}; let estadoCb = null, perfilCb = null;
  const sala = { acoes, valorEstado: null, perfilValor: null,
    cfgPerfil: null,
    makeState(nome, init, cfg) {
      return { set(v) { sala.valorEstado = v; },
        onChange(cb) { estadoCb = cb; return () => {}; } }; },
    makeUserState(nome, init, cfg) { sala.cfgPerfil = cfg;
      sala.perfilValor = init;
      return { async set(v) { sala.perfilValor = v; },
        onChange(cb) { perfilCb = cb; return () => {}; } }; },
    disparaPerfil(v, meta) { return perfilCb(v, meta); },
    makeAction(nome, cfg) { const a = { cfg, enviados: [], cb: null,
      onMessage(cb) { a.cb = cb; return () => {}; },
      async send(d) { a.enviados.push(d); } };
      acoes[nome] = a; return a; },
    onUserJoin(cb) { return () => {}; },
    onUserLeave(cb) { return () => {}; },
    onError(cb) { return () => {}; },
    async getSelf() { return { roomId, userId: 'u1' }; },
    async leave() {} };
  return sala;
}
test('firewall de rolagem: lados, resultado, campo extra', () => {
  assert.equal(validarRolagemMesa({ lados: 20, resultado: 14 }).ok, true);
  assert.equal(validarRolagemMesa({ lados: 6, resultado: 13 }).ok, true);
  assert.equal(validarRolagemMesa({ lados: 7, resultado: 3 }).ok, false);
  assert.equal(validarRolagemMesa({ lados: 6, resultado: 0 }).ok, false);
  assert.equal(validarRolagemMesa({ lados: 6, resultado: 1001 }).ok, false);
  assert.equal(validarRolagemMesa(
    { lados: 6, resultado: 3, bookText: 'x' }).ok, false);
});
test('firewall de perfil: nome, pronto, papel, campo extra', () => {
  assert.equal(validarPerfilJogador(
    { nome: 'Ana', pronto: true, papel: 'jogador' }).ok, true);
  assert.equal(validarPerfilJogador({ nome: '' }).ok, false);
  assert.equal(validarPerfilJogador(
    { nome: 'Ana', hp: 99 }).ok, false);
  assert.equal(validarPerfilJogador(
    { nome: 'Ana', papel: 'admin' }).ok, false);
});
test('rolagem sai por makeAction e entra validada; invalida recusa',
  async () => {
    const sala = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
    const recebidas = [], eventos = [];
    const ad = await criarAdaptadorMesa({ codigo: 'mesa-abc123',
      papel: 'mestre', joinRoom: () => sala, roles: rolesFake,
      perfil: { nome: 'Mestre', pronto: true, papel: 'mestre' },
      aoReceberEstado: () => true,
      aoReceberRolagem: r => recebidas.push(r),
      aoEvento: t => eventos.push(t) });
    await ad.enviarRolagem({ lados: 20, resultado: 14 });
    assert.deepEqual(sala.acoes.rolagem.enviados,
      [{ lados: 20, resultado: 14 }]);
    await assert.rejects(() => ad.enviarRolagem(
      { lados: 7, resultado: 3 }), /rolagem recusada/);
    sala.acoes.rolagem.cb({ lados: 6, resultado: 5, rotulo: 'Vigor' },
      { userId: 'j1' });
    assert.equal(recebidas.length, 1);
    sala.acoes.rolagem.cb({ lados: 6, resultado: -1 }, { userId: 'j1' });
    assert.equal(recebidas.length, 1);
    assert.ok(eventos.some(t => /Rolagem recebida recusada/.test(t)));
  });
test('perfil por makeUserState: inicial, envio, entrada, removido',
  async () => {
    const sala = salaFalsa('mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT');
    const perfis = [];
    const ad = await criarAdaptadorMesa({
      codigo: 'mesa-abc123~9fX2kLm8pQr7vBn3wZy4xT', papel: 'jogador',
      joinRoom: () => sala, roles: rolesFake,
      perfil: { nome: 'Ana', pronto: false, papel: 'jogador' },
      aoReceberEstado: () => true,
      aoReceberPerfil: p => perfis.push(p), aoEvento: () => {} });
    assert.deepEqual(sala.perfilValor,
      { nome: 'Ana', pronto: false, papel: 'jogador' });
    assert.equal(sala.cfgPerfil.validate({ nome: 'Ana' }), true);
    assert.equal(sala.cfgPerfil.validate({ nome: 'Ana', hp: 1 }), false);
    await ad.enviarPerfil({ nome: 'Ana', pronto: true, papel: 'jogador' });
    assert.equal(sala.perfilValor.pronto, true);
    await assert.rejects(() => ad.enviarPerfil({ nome: '' }),
      /perfil recusado/);
    sala.disparaPerfil({ nome: 'Mestre', papel: 'mestre' },
      { userId: 'm1' });
    assert.equal(perfis.length, 1);
    assert.equal(ad.prova().perfis, 1);
    sala.disparaPerfil({ nome: 'Mestre', papel: 'mestre' },
      { userId: 'm1', removed: true });
    assert.equal(ad.prova().perfis, 0);
    sala.disparaPerfil({ nome: 'X', bookText: 'y' }, { userId: 'j9' });
    assert.equal(perfis.length, 1);
  });
test('pagina liga nome, perfil e rolagem; regra VTT inteiro registrada',
  () => {
    const html = readFileSync(new URL('../mesa-livre.html',
      import.meta.url), 'utf8');
    assert.match(html, /id="mNome"/);
    assert.match(html, /aoReceberRolagem/);
    assert.match(html, /__mesaRolagem/);
    const ad = readFileSync(new URL('../assets/mesa-trystero.js',
      import.meta.url), 'utf8');
    assert.match(ad, /copiar VTT inteiro sim/);
    assert.match(ad, /makeUserState/);
  });
console.log('mesa perfil rolagem ok');
