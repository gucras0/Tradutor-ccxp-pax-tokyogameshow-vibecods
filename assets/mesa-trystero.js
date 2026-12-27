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
// RoomState: envelope {schema:1, revisao, hash, obj}; o Mestre e a
// autoridade e cada publicacao sobe a revisao; hash SHA-256 do JSON
// canonico prova divergencia zero entre aparelhos; revisao velha e
// hash que nao confere sao recusados nomeados; proposta de jogador
// carrega a revisao base e base velha recebe o snapshot atual de
// volta (reconexao/conflito); quem entra depois recebe o snapshot.
// Terra (MIT, app React inteiro) e NetplayJS (ISC, netcode de tick
// com servidor de sinalizacao proprio) foram auditados em 26/12/2026
// e nao substituem este transporte ja ligado: nenhum codigo deles
// copiado, so o conceito host-autoritativo, que ja era o desenho.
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
function canonico(v) {
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
  if (v && typeof v === 'object')
    return '{' + Object.keys(v).sort()
      .map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
export async function hashEstadoMesa(obj) {
  const bytes = new TextEncoder().encode(canonico(obj));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function validarEnvelopeMesa(env) {
  const recusa = motivo => Object.freeze({ ok: false, motivo });
  if (!env || typeof env !== 'object' || Array.isArray(env))
    return recusa('envelope-invalido');
  if (env.schema !== 1) return recusa('schema-desconhecido');
  if (!Number.isInteger(env.revisao) || env.revisao < 0)
    return recusa('revisao-invalida');
  const f = validarEstadoMesaRemoto(env.obj);
  if (!f.ok) return recusa(f.motivo);
  if (typeof env.hash !== 'string'
      || env.hash !== await hashEstadoMesa(env.obj))
    return recusa('hash-nao-confere');
  return Object.freeze({ ok: true, motivo: 'ok', bytes: f.bytes });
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
  let revisaoAtual = 0, hashAtual = null, envelopeAtual = null;
  const aplicarEnvelope = async (env, quem) => {
    const v = await validarEnvelopeMesa(env);
    if (!v.ok) {
      aoEvento('Estado recebido recusado: ' + v.motivo + '.');
      return false;
    }
    if (env.revisao < revisaoAtual) {
      aoEvento('Estado recebido recusado: revisao velha ' + env.revisao
        + ' (atual ' + revisaoAtual + ').');
      return false;
    }
    if (aoReceberEstado(env.obj, quem)) {
      revisaoAtual = env.revisao; hashAtual = env.hash;
      envelopeAtual = env;
      aoEvento('Mesa recebida e aplicada: revisao ' + env.revisao
        + ', hash ' + env.hash.slice(0, 12) + '.');
      return true;
    }
    aoEvento('Estado recebido recusado pela validacao da mesa.');
    return false;
  };
  const estado = sala.makeState('mesa', null, { roles: ['admin'],
    maxBytes: 65536,
    validate: next => next === null || (next.schema === 1
      && Number.isInteger(next.revisao)
      && validarEstadoMesaRemoto(next.obj).ok
      && validarEstadoMesaRemoto(next.obj).bytes <= TETO_MAKESTATE_BYTES) });
  const grande = sala.makeAction('estado-grande', { roles: ['admin'] });
  const proposta = sala.makeAction('proposta');
  const publicarEnvelope = async env => {
    const f = validarEstadoMesaRemoto(env.obj);
    if (f.bytes <= TETO_MAKESTATE_BYTES) await estado.set(env);
    else await grande.send({ tipo: 'estado', envelope: env });
  };
  const publicar = async obj => {
    const f = validarEstadoMesaRemoto(obj);
    if (!f.ok) throw new Error('estado da mesa recusado: ' + f.motivo);
    const env = { schema: 1, revisao: revisaoAtual + 1,
      hash: await hashEstadoMesa(obj), obj };
    revisaoAtual = env.revisao; hashAtual = env.hash; envelopeAtual = env;
    await publicarEnvelope(env);
    return env;
  };
  const assinaturas = [
    estado.onChange(async (next, meta) => {
      if (next === null || meta?.self) return;
      await aplicarEnvelope(next, meta?.userId);
    }, { replay: true }),
    grande.onMessage(async (d, ctx) => {
      if (d?.tipo === 'estado') await aplicarEnvelope(d.envelope, ctx?.userId);
    }),
    proposta.onMessage(async (d, ctx) => {
      if (!mestre || d?.tipo !== 'proposta') return;
      if (d.baseRevisao !== revisaoAtual) {
        aoEvento('Proposta recusada: base velha ' + d.baseRevisao
          + ' (atual ' + revisaoAtual + '); snapshot reenviado.');
        if (envelopeAtual) await publicarEnvelope(envelopeAtual);
        return;
      }
      const f = validarEstadoMesaRemoto(d.obj);
      if (!f.ok) {
        aoEvento('Proposta recusada pelo firewall: ' + f.motivo + '.');
        return;
      }
      if (aoReceberEstado(d.obj, ctx?.userId)) await publicar(d.obj);
      else aoEvento('Proposta recusada pela validacao da mesa.');
    }),
    sala.onUserJoin(async ({ userId }) => { pares.add(userId);
      aoEvento('Um aparelho entrou na sala (' + pares.size + ' conectado(s)).');
      if (mestre && envelopeAtual) await publicarEnvelope(envelopeAtual); }),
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
    prova: () => ({ revisao: revisaoAtual, hash: hashAtual,
      pares: pares.size }),
    async enviarEstado(obj) {
      const f = validarEstadoMesaRemoto(obj);
      if (!f.ok) throw new Error('estado da mesa recusado: ' + f.motivo);
      if (mestre) { const env = await publicar(obj);
        aoEvento('Mesa enviada para a sala: revisao ' + env.revisao
          + ', hash ' + env.hash.slice(0, 12) + '.'); }
      else {
        await proposta.send({ tipo: 'proposta',
          baseRevisao: revisaoAtual, obj });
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
