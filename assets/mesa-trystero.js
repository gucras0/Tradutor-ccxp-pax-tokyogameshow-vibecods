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
// Analise externa 26/12/2026 noite (pergunta 1 da fila): Trystero
// confirmado, Colyseus fora (servidor Node), PeerJS nao e primeira
// escolha (sala x peerId). Ja existia: makeState so-admin, revisao,
// hash, base velha recusada (conflito), IndexedDB, capacidade.
// Faltava provado: makeUserState (perfil de cada jogador, so o dono
// escreve o seu) e makeAction de rolagem (dado como evento pequeno,
// nunca canvas). Entram aqui com firewall proprio. Regra do Gustavo:
// copiar VTT inteiro sim, com licenca compativel e credito; o
// Togetherness (AGPL-3.0) inteiro, com imagens/fontes, vai por fork
// (binario nao cabe no snapshot de texto), sem substituir por similar.
export const APP_ID_MESA = 'mesa-livre-rubiks-cube-human-rights';
export const TRYSTERO_VERSAO = '0.27.0';
export const TRYSTERO_URL = 'https://esm.run/trystero@0.27.0';
export const TETO_ESTADO_BYTES = 512 * 1024;
// Capacidade nomeada da sala (Moto G15): acima disso recusa nomeada,
// nunca degrada em silencio.
export const CAPACIDADE_MESA = Object.freeze({ jogadores: 6,
  objetos: 512, estadoBytes: TETO_ESTADO_BYTES });
export const TETO_MAKESTATE_BYTES = 32 * 1024;
const TIPOS_MESA = ['carta', 'baralho', 'dado', 'ficha', 'peao',
  'tabuleiro', 'imagem', 'fundo', 'miniatura', 'grade', 'modelo', 'nevoa', 'desenho'];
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
  if (obj.length > CAPACIDADE_MESA.objetos) return recusa('objetos-acima-de-512');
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
    if (['imagem','fundo','miniatura'].includes(o.t) && (typeof o.src !== 'string'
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
export const LADOS_DADO_MESA = Object.freeze([4, 6, 8, 10, 12, 20, 100]);
export function validarRolagemMesa(r) {
  const recusa = motivo => Object.freeze({ ok: false, motivo });
  if (!r || typeof r !== 'object' || Array.isArray(r))
    return recusa('rolagem-invalida');
  for (const k of Object.keys(r))
    if (!['lados', 'resultado', 'rotulo', 'id'].includes(k))
      return recusa('campo-nao-permitido-' + k);
  if (!LADOS_DADO_MESA.includes(r.lados)) return recusa('lados-invalidos');
  // dado que explode passa dos lados; teto nomeado, nunca infinito
  if (!Number.isInteger(r.resultado) || r.resultado < 1
      || r.resultado > 1000) return recusa('resultado-invalido');
  if (r.rotulo !== undefined && (typeof r.rotulo !== 'string'
      || r.rotulo.length > 80)) return recusa('rotulo-invalido');
  if (r.id !== undefined && (typeof r.id !== 'string' || !r.id
      || r.id.length > 64)) return recusa('id-invalido');
  return Object.freeze({ ok: true, motivo: 'ok' });
}
export function validarPerfilJogador(p) {
  const recusa = motivo => Object.freeze({ ok: false, motivo });
  if (!p || typeof p !== 'object' || Array.isArray(p))
    return recusa('perfil-invalido');
  for (const k of Object.keys(p))
    if (!['nome', 'pronto', 'papel'].includes(k))
      return recusa('campo-nao-permitido-' + k);
  if (typeof p.nome !== 'string' || !p.nome.trim() || p.nome.length > 40)
    return recusa('nome-invalido');
  if (p.pronto !== undefined && typeof p.pronto !== 'boolean')
    return recusa('pronto-invalido');
  if (p.papel !== undefined && !['mestre', 'jogador'].includes(p.papel))
    return recusa('papel-invalido');
  return Object.freeze({ ok: true, motivo: 'ok' });
}
export async function carregarTrystero() {
  const mod = await import(TRYSTERO_URL);
  if (typeof mod.joinRoom !== 'function' || typeof mod.roles !== 'function')
    throw new Error('trystero-sem-joinRoom-ou-roles');
  return { joinRoom: mod.joinRoom, roles: mod.roles };
}
export async function criarAdaptadorMesa({ codigo, papel = 'jogador',
    joinRoom = null, roles = null, aoReceberEstado = () => false,
    aoEvento = () => {}, perfil = null,
    aoReceberRolagem = () => {}, aoReceberPerfil = () => {} } = {}) {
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
  const sala = joinRoom({ appId: APP_ID_MESA, maxUsers: CAPACIDADE_MESA.jogadores,
    use: [mestre ? roles({ selfAsAdmin: true }) : roles()] },
    mestre ? v.codigo : v.roomId);
  const pares = new Set();
  let revisaoAtual = 0, hashAtual = null, envelopeAtual = null;
  // Host perdido: jogador conhece a identidade do Mestre pelo codigo
  // completo (base~identidade) e pelo autor do estado oficial.
  // Eleicao de novo Mestre NAO SUPORTADA nesta versao (a autoridade
  // esta amarrada a identidade do codigo); mesa local continua.
  let mestreUserId = mestre ? null : v.mestreId;
  let mestrePresente = mestre;
  // Trinco da saida: so arma quando aquele Mestre sai; antes disso
  // perfil/rolagem seguem como antes. Mesmo id voltando ou envelope
  // dele desarma (presenca do mesmo Mestre, nao eleicao).
  let mestreSaiu = false;
  const erroMestreAusente = () => new Error('mestre-ausente: proposta '
    + 'nao enviada; mesa local continua guardada; revisao que ficou: '
    + revisaoAtual);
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
    if (!mestre && quem) { if (quem === mestreUserId) mestreSaiu = false;
      if (!mestreUserId || quem === mestreUserId) mestreUserId = quem;
      mestrePresente = true; }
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
  const rolagem = sala.makeAction('rolagem'); const rolagemIds = new Set();
  // Perfil por jogador: cada um so escreve o seu (makeUserState
  // assinado por userId); nome/pronto/papel, nunca ficha inteira.
  const perfilInicial = perfil && validarPerfilJogador(perfil).ok
    ? perfil : { nome: mestre ? 'Mestre' : 'Jogador', pronto: false, papel };
  const perfilSala = typeof sala.makeUserState === 'function'
    ? sala.makeUserState('perfil', perfilInicial,
        { maxBytes: 4096,
          validate: v => v === null || validarPerfilJogador(v).ok })
    : null;
  const perfis = new Map();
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
      if (!mestre && userId === mestreUserId) { mestrePresente = true; mestreSaiu = false; }
      aoEvento('Um aparelho entrou na sala (' + pares.size + ' conectado(s)).');
      if (mestre && envelopeAtual) await publicarEnvelope(envelopeAtual); }),
    sala.onUserLeave(({ userId }) => { pares.delete(userId);
      if (!mestre && userId === mestreUserId) {
        mestrePresente = false; mestreSaiu = true;
        aoEvento('Mestre saiu da sala: eleicao de novo Mestre NAO '
          + 'SUPORTADA nesta versao; a mesa deste aparelho continua '
          + 'guardada. Hospede uma sala nova para seguir jogando. '
          + 'Revisao que ficou: ' + revisaoAtual + '. Hash nao subiu.');
        return;
      }
      aoEvento('Um aparelho saiu da sala (' + pares.size + ' conectado(s)).'); }),
    rolagem.onMessage((d, ctx) => {
      if (d?.id && rolagemIds.has(d.id)) return; // dedupe evento repetido
      if (d?.id) rolagemIds.add(d.id);
      const f = validarRolagemMesa(d);
      if (!f.ok) {
        aoEvento('Rolagem recebida recusada: ' + f.motivo + '.');
        return;
      }
      aoReceberRolagem(d, ctx?.userId);
      aoEvento('Rolagem da sala: d' + d.lados + ' -> ' + d.resultado
        + (d.rotulo ? ' (' + d.rotulo + ')' : '') + '.');
    }),
    ...(perfilSala ? [perfilSala.onChange((valor, meta) => {
      if (meta?.removed) { perfis.delete(meta.userId); return; }
      if (meta?.self) return;
      const f = validarPerfilJogador(valor);
      if (!f.ok) {
        aoEvento('Perfil recebido recusado: ' + f.motivo + '.');
        return;
      }
      perfis.set(meta.userId, valor);
      aoReceberPerfil(valor, meta.userId);
      aoEvento('Jogador na sala: ' + valor.nome
        + (valor.papel ? ' (' + valor.papel + ')' : '') + '.');
    }, { replay: true })] : []),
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
      pares: pares.size, mestrePresente, perfis: perfis.size,
      capacidade: CAPACIDADE_MESA }),
    perfis: () => [...perfis.values()],
    async enviarRolagem(r) {
      if (!mestre && mestreSaiu) throw erroMestreAusente();
      const f = validarRolagemMesa(r);
      if (!f.ok) throw new Error('rolagem recusada: ' + f.motivo);
      await rolagem.send(r);
      aoEvento('Rolagem enviada para a sala: d' + r.lados
        + ' -> ' + r.resultado + '.');
    },
    async enviarPerfil(p) {
      if (!mestre && mestreSaiu) throw erroMestreAusente();
      const f = validarPerfilJogador(p);
      if (!f.ok) throw new Error('perfil recusado: ' + f.motivo);
      if (!perfilSala)
        throw new Error('perfil-indisponivel: makeUserState ausente');
      await perfilSala.set(p);
    },
    async enviarEstado(obj) {
      const f = validarEstadoMesaRemoto(obj);
      if (!f.ok) throw new Error('estado da mesa recusado: ' + f.motivo);
      if (mestre) { const env = await publicar(obj);
        aoEvento('Mesa enviada para a sala: revisao ' + env.revisao
          + ', hash ' + env.hash.slice(0, 12) + '.'); }
      else {
        if (!mestrePresente) throw erroMestreAusente();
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
