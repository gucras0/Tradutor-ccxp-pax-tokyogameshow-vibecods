// SPDX-License-Identifier: AGPL-3.0-only
// Mesa Livre multi-jogador M0: adaptador para Trystero
// (dmotz/trystero, licenca MIT, credito aqui; nenhum codigo da
// biblioteca copiado). A biblioteca so carrega por acao explicita
// da pessoa, da rede; sem ela a mesa de um aparelho segue igual.
// Quem hospeda e o navegador do Mestre: sem servidor nosso, a
// sinalizacao usa os meios publicos do Trystero e o estado vai
// direto entre navegadores (WebRTC). Campo com dois aparelhos
// segue NAO PROVADO ate teste real.
export const APP_ID_MESA = 'mesa-livre-rubiks-cube-human-rights';
const TETO_ESTADO = 512 * 1024;
export function validarCodigoSala(codigo) {
  const c = String(codigo || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{5,39}$/.test(c))
    return Object.freeze({ ok: false, codigo: c,
      motivo: 'codigo-de-6-a-40-letras-numeros-ou-hifen' });
  return Object.freeze({ ok: true, codigo: c, motivo: 'ok' });
}
export async function carregarTrystero() {
  const mod = await import('https://esm.run/trystero');
  if (typeof mod.joinRoom !== 'function')
    throw new Error('trystero-sem-joinRoom');
  return mod.joinRoom;
}
// makeAction novo devolve {send,onMessage}; antigo devolve
// [enviar, aoReceber]. Aceitar os dois sem fingir qual veio.
function acao(sala, nome, aoReceber) {
  const a = sala.makeAction(nome);
  if (Array.isArray(a)) { a[1]((d, peer) => aoReceber(d, peer));
    return (d, alvo) => a[0](d, alvo); }
  a.onMessage = (d, ctx) => aoReceber(d, ctx?.peerId || ctx);
  return (d, alvo) => a.send(d, alvo ? { target: alvo } : undefined);
}
export async function criarAdaptadorMesa({ codigo, papel = 'jogador',
    joinRoom = null, aoReceberEstado = () => false,
    aoEvento = () => {} } = {}) {
  const v = validarCodigoSala(codigo);
  if (!v.ok) throw new Error('codigo de sala invalido: ' + v.motivo);
  const entrar = joinRoom || await carregarTrystero();
  const sala = entrar({ appId: APP_ID_MESA }, v.codigo);
  const pares = new Set();
  const enviar = acao(sala, 'estado', (d, peerId) => {
    if (!d || d.tipo !== 'estado' || !Array.isArray(d.obj)
        || JSON.stringify(d.obj).length > TETO_ESTADO) {
      aoEvento('Estado recebido recusado: formato ou tamanho invalido.');
      return;
    }
    if (aoReceberEstado(d.obj, peerId))
      aoEvento('Mesa recebida de outro aparelho e aplicada.');
    else aoEvento('Estado recebido recusado pela validacao da mesa.');
  });
  sala.onPeerJoin = peerId => { pares.add(peerId);
    aoEvento('Um aparelho entrou na sala (' + pares.size + ' conectado(s)).'); };
  sala.onPeerLeave = peerId => { pares.delete(peerId);
    aoEvento('Um aparelho saiu da sala (' + pares.size + ' conectado(s)).'); };
  aoEvento(papel === 'mestre'
    ? 'Sala hospedada neste aparelho: ' + v.codigo + '. Compartilhe o codigo.'
    : 'Entrando na sala ' + v.codigo + '...');
  return Object.freeze({ codigo: v.codigo, papel,
    pares: () => [...pares],
    enviarEstado(obj, alvo) {
      if (!Array.isArray(obj)) throw new Error('estado da mesa invalido');
      enviar({ tipo: 'estado', obj }, alvo);
      aoEvento('Mesa enviada para a sala.');
    },
    sair() { try { sala.leave?.(); } catch {} pares.clear();
      aoEvento('Saiu da sala. A mesa deste aparelho continua guardada.'); } });
}
