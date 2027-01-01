import test from 'node:test'; import assert from 'node:assert/strict';
import { criarAdaptadorMesa, hashEstadoMesa } from '../assets/mesa-trystero.js';
import { readFileSync } from 'node:fs';
// Decisao de Gustavo 01/01/2027: mostra mestre-ausente no dedo tambem.
// Sem eleicao, mesa local nao apagada, hash nao sobe na saida.
const MESTRE = '9fX2kLm8pQr7vBn3wZy4xT';
const rolesFake = opts => ({ rolesOpts: opts || {} });
function salaFalsa() {
  const acoes = {}; let estadoCb = null;
  const sala = { acoes, joinCb: null, leaveCb: null, perfilValor: null,
    makeState() { return { async set() {},
      onChange(cb) { estadoCb = cb; return () => {}; } }; },
    disparaEstado(v, meta) { return estadoCb(v, meta); },
    makeUserState(nome, init) { sala.perfilValor = init;
      return { async set(v) { sala.perfilValor = v; },
        onChange() { return () => {}; } }; },
    makeAction(nome, cfg) { const a = { cfg, enviados: [], cb: null,
      onMessage(cb) { a.cb = cb; return () => {}; },
      async send(d) { a.enviados.push(d); } };
      acoes[nome] = a; return a; },
    onUserJoin(cb) { sala.joinCb = cb; return () => {}; },
    onUserLeave(cb) { sala.leaveCb = cb; return () => {}; },
    onError() { return () => {}; },
    async getSelf() { return { roomId: 'mesa-abc123~' + MESTRE }; },
    async leave() {} };
  return sala;
}
async function jogadorNaRevisao2() {
  const sala = salaFalsa(), eventos = [];
  const ad = await criarAdaptadorMesa({
    codigo: 'mesa-abc123~' + MESTRE, papel: 'jogador',
    joinRoom: () => sala, roles: rolesFake,
    perfil: { nome: 'Ana', pronto: false, papel: 'jogador' },
    aoReceberEstado: () => true, aoEvento: t => eventos.push(t) });
  const obj = [{ t: 'peao', x: 1, y: 2 }];
  const env = { schema: 1, revisao: 2, hash: await hashEstadoMesa(obj), obj };
  await sala.disparaEstado(env, { userId: MESTRE });
  assert.equal(ad.prova().revisao, 2);
  return { sala, ad, eventos, hash: env.hash };
}
test('saida do Mestre nomeia revisao que ficou, sem subir hash',
  async () => {
    const { sala, ad, eventos, hash } = await jogadorNaRevisao2();
    // antes da saida: perfil e rolagem seguem como antes
    await ad.enviarPerfil({ nome: 'Ana', pronto: true, papel: 'jogador' });
    await ad.enviarRolagem({ lados: 6, resultado: 5 });
    sala.leaveCb({ userId: MESTRE });
    const frase = eventos.at(-1);
    assert.match(frase, /eleicao de novo Mestre NAO SUPORTADA/);
    assert.match(frase, /Revisao que ficou: 2/);
    assert.match(frase, /Hash nao subiu/);
    assert.equal(ad.prova().revisao, 2);
    assert.equal(ad.prova().hash, hash);
    const erro = /mestre-ausente: proposta nao enviada; mesa local continua guardada; revisao que ficou: 2/;
    await assert.rejects(() => ad.enviarEstado([{ t: 'peao', x: 9, y: 9 }]), erro);
    await assert.rejects(() => ad.enviarRolagem({ lados: 6, resultado: 3 }), erro);
    await assert.rejects(() => ad.enviarPerfil(
      { nome: 'Ana', pronto: true, papel: 'jogador' }), erro);
    assert.equal(sala.acoes.proposta.enviados.length, 0);
    assert.equal(sala.acoes.rolagem.enviados.length, 1);
    // mesmo Mestre voltando desarma o trinco (presenca, nao eleicao)
    await sala.joinCb({ userId: MESTRE });
    await ad.enviarRolagem({ lados: 6, resultado: 4 });
    assert.equal(sala.acoes.rolagem.enviados.length, 2);
  });
test('pagina registra mestre-ausente no historico, dedo incluido', () => {
  const html = readFileSync(new URL('../mesa-livre.html',
    import.meta.url), 'utf8');
  assert.match(html, /window\.__mesaRegistrar/);
  assert.match(html, /aoEvento:t=>window\.__mesaRegistrar\(t\)/);
  assert.match(html, /mestre-ausente[\s\S]{0,200}__mesaRegistrar/);
});
console.log('mesa mestre saiu ok');
