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
    estadoDesenho: confirmado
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
