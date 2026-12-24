// SPDX-License-Identifier: AGPL-3.0-only
// Revisao local do manga (v487): contexto das paginas vizinhas,
// status/nota/caixa ajustavel e tempo de leitura/revisao medido
// no aparelho. Nada aqui envia obra para fora: contexto e so
// leitura dos baloes ja guardados em memoria/checkpoint, para a
// pessoa revisar; nao entra em prompt externo nem em ticket.
export const STATUS_REVISAO = ['revisado', 'pendente', 'precisa-contexto'];

export function normalizarStatusRevisao(status) {
  const s = String(status || '').trim().toLowerCase()
    .replace(/[_\s]+/g, '-');
  return STATUS_REVISAO.includes(s) ? s : 'pendente';
}

const balaoContexto = b => ({
  texto: String(b?.text || ''),
  traducao: String(b?.translation || ''),
  tipo: String(b?.type || 'fala'),
});

// Contexto adjacente local: pagina anterior/seguinte ja lidas.
// Sem rede, sem modelo, sem reprocessar: so copia texto/traducao
// dos baloes vizinhos para a revisao humana nao perder o fio.
export function contextoAdjacenteLocal(pageBubbles = [], index = 0) {
  const pagina = i => Array.isArray(pageBubbles[i])
    ? { pagina: i + 1, baloes: pageBubbles[i].map(balaoContexto) }
    : null;
  return { estado: 'local-sem-rede', paginaAtual: index + 1,
    anterior: pagina(index - 1), seguinte: pagina(index + 1) };
}

export function caixaAjustadaValida(bbox) {
  if (!bbox) return null;
  const caixa = { x0: Number(bbox.x0), y0: Number(bbox.y0),
    x1: Number(bbox.x1), y1: Number(bbox.y1) };
  if (!Object.values(caixa).every(Number.isFinite)) return null;
  if (!(caixa.x1 > caixa.x0) || !(caixa.y1 > caixa.y0)) return null;
  return caixa;
}

// Resumo local para auditoria: contagem por status e tempo de
// leitura/revisao medido neste aparelho. Sessao morta nao soma
// tempo fantasma: pagina sem medicao entra nao-executado com 0.
export function resumoRevisaoLocal({ pageBubbles = [], paginas = [] } = {}) {
  const porStatus = { revisado: 0, pendente: 0, 'precisa-contexto': 0 };
  for (const bubbles of pageBubbles || [])
    for (const b of bubbles || [])
      porStatus[normalizarStatusRevisao(b?.statusRevisao)]++;
  const tempoLeituraRevisaoLocalMs = (paginas || []).reduce((soma, p) =>
    soma + (p?.estado === 'medido-local'
      ? Math.max(0, Math.round(Number(p.tempoRevisaoLocalMs) || 0)) : 0), 0);
  return { estado: 'local-sem-envio', porStatus,
    baloes: porStatus.revisado + porStatus.pendente +
      porStatus['precisa-contexto'],
    tempoLeituraRevisaoLocalMs,
    paginas: (paginas || []).map(p => ({ pagina: p.pagina,
      tempoRevisaoLocalMs: Math.max(0,
        Math.round(Number(p.tempoRevisaoLocalMs) || 0)),
      estado: p.estado || 'nao-executado',
      contextoAnteriorBaloes: p.contextoAnteriorBaloes || 0,
      contextoSeguinteBaloes: p.contextoSeguinteBaloes || 0 })) };
}

// Delta externo auditado (22/12 noite): schema de checkpoint por
// balao. Identidade FNV-1a (nao-SHA, nao-criptografica) cobre
// texto, traducao, tipo, geometria/caixa ajustada, lingua destino
// e fonte relevante: mudar qualquer um invalida o desenho velho.
// Vizinhos sao baloes da mesma pagina (indices), nao paginas.
// estadoDesenho so vira desenhado-confirmado depois de pintar e
// gravar; antes disso e pendente-nao-pintado (nunca falso pronto).
// Nota guarda so a nota da pessoa (cortada), nunca texto da obra.
const fnv1aLocal = texto => {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
};
export function checkpointBaloesLocal(bubbles = [],
    { targetLanguage = '', font = '', confirmado = false } = {}) {
  return (bubbles || []).map((b, indice) => ({
    indice,
    identidade: fnv1aLocal(JSON.stringify([
      String(b?.text || ''), String(b?.translation || ''),
      String(b?.type || 'fala'), caixaAjustadaValida(b?.bbox),
      b?.caixaAjustada || null, String(targetLanguage || ''),
      String(font || '')])),
    statusRevisao: normalizarStatusRevisao(b?.statusRevisao),
    notaRevisao: String(b?.notaRevisao || '').slice(0, 500),
    caixaAjustada: b?.caixaAjustada || null,
    vizinhos: { anterior: indice > 0 ? indice - 1 : null,
      seguinte: indice < bubbles.length - 1 ? indice + 1 : null },
    motorId: String(b?.motorIdLocal || b?.motorId || '') || null,
    // Resposta vazia/so simbolos nunca confirma checkpoint/cursor.
    estadoDesenho: confirmado && !b?.untranslated
      && /[\p{L}\p{N}]/u.test(String(b?.translation || ''))
      ? 'desenhado-confirmado' : 'pendente-nao-pintado',
  }));
}

// Registro local pre-fase: gravado ANTES de cada fase pesada do
// desenho para discriminar onde o Chrome morreu (ticket 167).
// So pagina/fase/versao/sequencia/hora: nenhum texto da obra,
// nenhuma chave. Fase fora da lista vira fase-nao-nomeada.
export const FASES_DESENHO = ['revisao', 'desenho-inicio',
  'refinamento-caixa', 'detector-sombra', 'baloes', 'notas-rodape',
  'qc-detector-final', 'qc-final', 'capa-cor-upscale', 'encode',
  'checkpoint'];
export function registroPreFaseLocal({ pagina = 0, total = 0,
    fase = '', versao = '', sequencia = 0, agora = null } = {}) {
  return { pagina: Math.max(0, Math.round(Number(pagina) || 0)),
    total: Math.max(0, Math.round(Number(total) || 0)),
    fase: FASES_DESENHO.includes(fase) ? fase : 'fase-nao-nomeada',
    versao: String(versao || ''), sequencia:
      Math.max(0, Math.round(Number(sequencia) || 0)),
    em: agora || new Date().toISOString() };
}

// Log de transicao/residencia dos motores: sequencia monotonica
// dada por quem coleta; estados nomeados carregando, residente,
// descarregando, descarregado, morto, fallback. Um residente por
// vez continua regra da sequencia, nao deste log.
const ESTADOS_MOTOR = { carregando: 'carregando',
  residente: 'residente', descarregando: 'descarregando',
  descarregado: 'descarregado', 'descarregar-erro': 'descarregado',
  'motor-morto': 'morto', fallback: 'fallback' };
export function transicaoMotorLocal(evento = {}, sequencia = 0) {
  return { sequencia: Math.max(0, Math.round(Number(sequencia) || 0)),
    estado: ESTADOS_MOTOR[evento?.tipo] || 'transicao-nao-nomeada',
    motorId: String(evento?.motorId || 'motor-nao-nomeado'),
    motivo: String(evento?.motivo || evento?.erro || '').slice(0, 160) };
}

// Patrao leve (v489, delta externo auditado): regras deterministicas
// de SINAL para revisao, sem segundo LLM residente e sem gate novo.
// Razoes cobertura/residuo entre linguas foram recusadas: tamanho
// de texto nao mede traducao entre japones e portugues. QC/Pronto
// existentes (residuo, JBC, recompilada, pixels) continuam mandando.
const normPatrao = s => String(s || '').normalize('NFKC')
  .replace(/\s+/g, ' ').trim().toLowerCase();
export function patraoLeveLocal(bubbles = []) {
  const vistos = new Map();
  const baloes = (bubbles || []).map((b, indice) => {
    const sinais = [];
    const fonte = normPatrao(b?.text), traducao = normPatrao(b?.translation);
    const preservado = ['sfx', 'preserve'].includes(String(b?.type || ''))
      || b?.action === 'preserve';
    if (!preservado && fonte && !traducao) sinais.push('sem-traducao');
    if (!preservado && fonte && traducao === fonte)
      sinais.push('eco-fonte-exato');
    if (!preservado && /[\u3040-\u30ff\u3400-\u9fff]/.test(traducao))
      sinais.push('residuo-cjk-na-traducao');
    const tokens = traducao.split(' ').filter(Boolean);
    if (tokens.length >= 4 && new Set(tokens).size === 1)
      sinais.push('repeticao-exata-revisar');
    // Pontuacao final divergente e sinal de revisar, nunca prova de
    // truncamento: linguas pontuam diferente.
    const fecha = s => /[?？!！]$/.test(s);
    if (!preservado && fonte && traducao && fecha(fonte) && !fecha(traducao))
      sinais.push('pontuacao-final-divergente-revisar');
    const bruto = String(b?.text || ''), brutoTr = String(b?.translation || '');
    for (const ph of bruto.match(/\{[^}]+\}|%\d*\$?[sd]/g) || [])
      if (!brutoTr.includes(ph)) sinais.push('placeholder-ausente-revisar');
    for (const tag of bruto.match(/<\/?[a-z][^>]*>/gi) || [])
      if (!brutoTr.includes(tag)) sinais.push('tag-ausente-revisar');
    if (/[\n\t]/.test(bruto) && !/[\n\t]/.test(brutoTr))
      sinais.push('controle-ausente-revisar');
    if (b?.segmentoId && traducao) {
      const antes = vistos.get(traducao);
      if (antes && antes.fonte !== fonte)
        sinais.push('eco-segmento-repetido-revisar');
      else if (!antes) vistos.set(traducao, { fonte, segmentoId: b.segmentoId });
    }
    if (/[\p{L}]-$/u.test(brutoTr.trim()))
      sinais.push('corte-bruto-revisar');
    // RTL: x0>x1 e caixa valida espelhada, nao geometria invalida.
    const bb = b?.bbox;
    const caixaOk = bb && [bb.x0,bb.y0,bb.x1,bb.y1].every(v=>Number.isFinite(Number(v)))
      && Number(bb.y1) > Number(bb.y0) && Number(bb.x0) !== Number(bb.x1);
    if (bb && !caixaOk) sinais.push('caixa-geometria-invalida');
    if (b?.renderLog?.overflow === true)
      sinais.push('overflow-renderizado-revisar');
    const fp = b?.renderLog?.fonteProof;
    if (fp && fp.estado && !/carregad|loaded|ok/.test(String(fp.estado)))
      sinais.push('fonte-fallback-revisar');
    return { indice, sinais };
  });
  return { estado: 'patrao-leve-sinal-nao-gate', gateNovo: false,
    baloes, comSinal: baloes.filter(b => b.sinais.length).length };
}

export function linhaPreFase(en=false, armazenamento=null){
 try{ const r=JSON.parse((armazenamento||globalThis.localStorage).getItem('tradutor-manga-pre-fase'));
  if(!FASES_DESENHO.includes(r?.fase))return '';
  const limpo=v=>String(v||'').replace(/[^0-9A-Za-z.:-]/g,'').slice(0,30);
  return (en?'Last drawing phase saved: ':'Última fase de desenho salva: ')+r.fase+' · página '+(Number(r.pagina)||0)+'/'+(Number(r.total)||0)+' · v'+limpo(r.versao)+' · '+limpo(r.em);
 }catch{return '';}
}
