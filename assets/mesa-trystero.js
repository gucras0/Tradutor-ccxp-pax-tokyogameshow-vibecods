// SPDX-License-Identifier: AGPL-3.0-only
// Mesa Livre multi-jogador V2: adaptador para Trystero 0.27.0
// (dmotz/trystero, licenca MIT, credito aqui; nenhum codigo da
// biblioteca copiado, versao fixada para a API nao mudar sozinha).
// A biblioteca so carrega por acao explicita da pessoa, da rede;
// sem ela a mesa de um aparelho segue igual, sem internet.
// Quem hospeda e o navegador do Mestre: sem servidor nosso, a
// sinalizacao usa os meios publicos do Trystero e o estado vai
// direto entre navegadores (WebRTC). O Mestre entra com
// roles({selfAsAdmin:true}) e compartilha o codigo completo
// (base~identidade); o jogador entra com roles() e verifica o
// Mestre pelo codigo. Estado oficial vai em makeState (so admin
// escreve, quem entra depois recebe); jogador manda proposta e o
// Mestre valida, aplica e republica. Estado grande demais para o
// makeState (teto nosso 32 KiB; biblioteca aceita 64 KiB) vai
// por acao so-admin.
// Todo estado recebido passa pelo firewall antes de aplicar.
// Campo com dois aparelhos segue NAO PROVADO ate a prova 10/10.
export const APP_ID_MESA = 'mesa-livre-rubiks-cube-human-rights';
export const TRYSTERO_VERSAO = '0.27.0';
export const TRYSTERO_URL = 'https://esm.run/trystero@0.27.0';
export const TETO_ESTADO_BYTES = 512 * 1024;
export const TETO_MAKESTATE_BYTES = 32 * 1024;
const TIPOS_MESA = ['carta', 'baralho', 'dado', 'ficha', 'peao',
  'tabuleiro', 'imagem', 'grade', 'modelo', 'nevoa', 'desenho'];
const CAMPOS = new Set(['t', 'x', 'y', 'r', 'cor', 'nome', 'selvagem',
  'fer', 'fad', 'abalado', 'benes', 'cartas', 'v', 'aberta', 'lados',
  'd', 'src', 'w', 'h', 'pts', 'travado', 'carta']);
export function validarCodigoSala(codigo) {
  const c = String(codigo || '').trim();
  const [baseBruta, mestreId, ...resto] = c.split('~');
  const base = String(baseBruta || '').toLowerCase();
  const baseOk = /^[a-z0-9][a-z0-9-]{5,39}$/.test(base);
  const idOk = mestreId === undefined || /^[A-Za-z0-9]{22}$/.test(mestreId);
  if (!baseOk || !idOk || resto.length)
    return Object.freeze({ ok: false, codigo: base, roomId: c,
      mestreId: null, motivo: 'codigo-de-6-a-40-letras-numeros-ou-hifen' });
  return Object.freeze({ ok: true, codigo: base,
    roomId: mestreId ? base + '~' + mestreId : base,
    mestreId: mestreId || null, motivo: 'ok' });
}
const finito = (v, teto) => Number.isFinite(v) && Math.abs(v) <= teto;
// Firewall: recebe -> teto -> tipos -> coordenadas -> campos
// permitidos -> aplica. Nunca recebe -> aplica.
export function validarEstadoMesaRemoto(obj) {
  const recusa = motivo => Object.freeze({ ok: false, motivo, bytes: null });
  if (!Array.isArray(obj)) return recusa('estado-nao-e-lista');
  if (obj.length > 512) return recusa('objetos-acima-de-512');
  let bytes;
  try { bytes = new TextEncoder().encode(JSON.stringify(obj)).length; }
  catch { return recusa('estado-nao-serializavel'); }
  if (bytes > TETO_ESTADO_BYTES) return recusa('estado-acima-de-512kib');
  for (const o of obj) {
    if (!o || typeof o !== 'object' || Array.isArray(o))
      return recusa('objeto-invalido');
    for (const k of Object.keys(o))
      if (!CAMPOS.has(k)) return recusa('campo-nao-permitido-' + k);
    if (!TIPOS_MESA.includes(o.t)) return recusa('tipo-desconhecido');
    if (!finito(o.x, 100000) || !finito(o.y, 100000))
      return recusa('coordenada-invalida');
    if (o.r !== undefined && !finito(o.r, 3600)) return recusa('rotacao-invalida');
    if (o.cor !== undefined && (typeof o.cor !== 'string' || o.cor.length > 32))
      return recusa('cor-invalida');
    if (o.nome !== undefined && (typeof o.nome !== 'string' || o.nome.length > 120))
      return recusa('nome-invalido');
    for (const k of ['fer', 'fad', 'benes'])
      if (o[k] !== undefined && !finito(o[k], 999)) return recusa(k + '-invalido');
    if (o.cartas !== undefined && (!Array.isArray(o.cartas)
        || o.cartas.length > 54
        || o.cartas.some(c => typeof c !== 'string' || c.length > 8)))
      return recusa('cartas-invalidas');
    if (o.t === 'imagem' && (typeof o.src !== 'string'
        || !/^data:image\/(png|jpeg|webp|gif);/.test(o.src)
        || !finito(o.w, 100000) || !finito(o.h, 100000)))
      return recusa('imagem-invalida');
    if (o.pts !== undefined && (!Array.isArray(o.pts) || o.pts.length > 2000
        || o.pts.some(p => !Array.isArray(p) || p.length !== 2
          || !finito(p[0], 100000) || !finito(p[1], 100000))))
      return recusa('desenho-invalido');
  }
  return Object.freeze({ ok: true, motivo: 'ok', bytes });
}
export async function carregarTrystero() {
  const mod = await import(TRYSTERO_URL);
  if (typeof mod.joinRoom !== 'function' || typeof mod.roles !== 'function')
    throw new Error('trystero-sem-joinRoom-ou-roles');
  return { joinRoom: mod.joinRoom, roles: mod.roles };
}
export async function criarAdaptadorMesa({ codigo, papel = 'jogador',
    joinRoom = null, roles = null, aoReceberEstado = () => false,
    aoEvento = () => {} } = {}) {
  const v = validarCodigoSala(codigo);
  if (!v.ok) throw new Error('codigo de sala invalido: ' + v.motivo);
  const mestre = papel === 'mestre';
  if (!mestre && !v.mestreId)
    throw new Error('codigo-sem-identidade-do-mestre: '
      + 'peca o codigo completo ao Mestre (base~identidade)');
  if (!joinRoom || !roles) {
    const lib = await carregarTrystero();
    joinRoom = joinRoom || lib.joinRoom;
    roles = roles || lib.roles;
  }
  const sala = joinRoom({ appId: APP_ID_MESA, maxUsers: 6,
    use: [mestre ? roles({ selfAsAdmin: true }) : roles()] },
    mestre ? v.codigo : v.roomId);
  const pares = new Set();
  const aplicar = (obj, quem) => {
    const f = validarEstadoMesaRemoto(obj);
    if (!f.ok) {
      aoEvento('Estado recebido recusado pelo firewall: ' + f.motivo + '.');
      return false;
    }
    if (aoReceberEstado(obj, quem)) {
      aoEvento('Mesa recebida de outro aparelho e aplicada.');
      return true;
    }
    aoEvento('Estado recebido recusado pela validacao da mesa.');
    return false;
  };
  const estado = sala.makeState('mesa', null, { roles: ['admin'],
    maxBytes: 65536,
    validate: next => next === null
      || (validarEstadoMesaRemoto(next).ok
        && validarEstadoMesaRemoto(next).bytes <= TETO_MAKESTATE_BYTES) });
  const grande = sala.makeAction('estado-grande', { roles: ['admin'] });
  const proposta = sala.makeAction('proposta');
  const publicar = async obj => {
    const f = validarEstadoMesaRemoto(obj);
    if (!f.ok) throw new Error('estado da mesa recusado: ' + f.motivo);
    if (f.bytes <= TETO_MAKESTATE_BYTES) await estado.set(obj);
    else await grande.send({ tipo: 'estado', obj });
  };
  const assinaturas = [
    estado.onChange((next, meta) => {
      if (next === null || meta?.self) return;
      aplicar(next, meta?.userId);
    }, { replay: true }),
    grande.onMessage((d, ctx) => {
      if (d?.tipo === 'estado') aplicar(d.obj, ctx?.userId);
    }),
    proposta.onMessage(async (d, ctx) => {
      if (!mestre || d?.tipo !== 'proposta') return;
      if (aplicar(d.obj, ctx?.userId)) await publicar(d.obj);
    }),
    sala.onUserJoin(({ userId }) => { pares.add(userId);
      aoEvento('Um aparelho entrou na sala (' + pares.size + ' conectado(s)).'); }),
    sala.onUserLeave(({ userId }) => { pares.delete(userId);
      aoEvento('Um aparelho saiu da sala (' + pares.size + ' conectado(s)).'); }),
    sala.onError(err => aoEvento('Sala: erro nomeado '
      + String(err?.code || err?.message || err)
      + '. A mesa deste aparelho continua.')),
  ];
  let codigoCompleto = v.roomId;
  try {
    const eu = await sala.getSelf?.();
    if (eu?.roomId) codigoCompleto = eu.roomId;
  } catch { /* sem getSelf, codigo digitado segue valendo */ }
  aoEvento(mestre
    ? 'Sala hospedada neste aparelho. Compartilhe o codigo completo: '
      + codigoCompleto
    : 'Entrando na sala do Mestre...');
  return Object.freeze({ codigo: v.codigo, codigoCompleto, papel,
    pares: () => [...pares],
    async enviarEstado(obj) {
      const f = validarEstadoMesaRemoto(obj);
      if (!f.ok) throw new Error('estado da mesa recusado: ' + f.motivo);
      if (mestre) { await publicar(obj); aoEvento('Mesa enviada para a sala.'); }
      else {
        await proposta.send({ tipo: 'proposta', obj });
        aoEvento('Proposta enviada ao Mestre para validar e republicar.');
      }
    },
    async sair() {
      for (const off of assinaturas) try { off?.(); } catch {}
      try { await sala.leave?.(); } catch {}
      pares.clear();
      aoEvento('Saiu da sala. A mesa deste aparelho continua guardada.');
    } });
}
