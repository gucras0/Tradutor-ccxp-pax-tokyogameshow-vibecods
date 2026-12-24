// SPDX-License-Identifier: AGPL-3.0-only
export const ESTADOS_REGIAO_V6 = ['detectado','traduzido','sem-traducao','limpo','reconstruido','lettering','qc'];
// Pipeline de pagina #183: pagina e cena inteira, nao balao solto.
// Visao/OCR le todas regioes, plano fecha antes, lote traduz,
// retry so invalido, uma composicao (limpeza/reconstrucao/
// lettering/QC/checkpoint) por pagina. G0-G3 e qualidade intactos.
export function planoPaginaManga(bubbles = [], pagina = 1, { capaEditorial = false } = {}) {
  const regioes = (bubbles || []).map((b, i) => ({
    id_regiao: b.id_regiao || `p${pagina}-r${i + 1}`,
    pagina, ordem: b.order ?? i + 1, tipo: b.type || 'fala',
    bbox: b.bbox ? { ...b.bbox } : null,
    lineBoxes: (b.lineBoxes || []).map(l => ({ ...l })),
    mascara: (b.maskRects || []).map(m => ({ ...m })),
    temTraducao: !!String(b.translation || '').trim(),
    visaoValida: !!(b.vision && String(b.translation || '').trim() && !b.untranslated),
    blocoId: `p${pagina}-b${i + 1}`,
    fontes: b.fontes || (b.vision ? ['visao'] : ['ocr']),
    estado: b.untranslated ? 'sem-traducao' : (String(b.translation || '').trim() ? 'traduzido' : 'detectado'),
  }));
  return { pagina, regioes, totalRegioes: regioes.length,
    fases: ['limpeza', 'reconstrucao', 'lettering', 'qc', 'checkpoint'],
    ciclosComposicao: 1, unidade: 'pagina-cena-inteira', capaEditorial: !!capaEditorial, estados: ESTADOS_REGIAO_V6 };
}
export function promptLotePagina(textos = [], { origem = 'Japanese', destino = 'Brazilian Portuguese', glossario = '' } = {}) {
  const itens = textos.map((t, i) => `[${i + 1}] ${String(t || '').replace(/\s+/g, ' ').trim()}`).join('\n');
  return `/no_think\nTranslate each numbered manga region from ${origem} to ${destino}. Keep order. Reply ONLY numbered lines "1: translation".${glossario ? ' Glossary: ' + glossario : ''}\n${itens}`;
}
export function parseLoteNumerado(texto = '', total = 0) {
  const out = Array.from({ length: total }, () => '');
  for (const linha of String(texto || '').split(/\r?\n/)) {
    const m = linha.match(/^\s*\[?(\d+)\]?\s*[:.)-]?\s+(.+)$|^\s*\[?(\d+)\]?\s*[:.)-]\s*(.+)$/);
    if (m) { const i = Number(m[1] || m[3]) - 1; if (i >= 0 && i < total) out[i] = (m[2] || m[4]).trim(); }
  }
  if (total === 1 && !out[0]) out[0] = String(texto || '').trim();
  return out;
}
// Uma chamada de lote; invalido ganha retry individual cirurgico.
export async function traduzirPaginaEmLote(regioes = [], { traduzirLote, traduzirUm, validar = () => true } = {}) {
  const stats = { chamadasLote: 0, retriesIndividuais: 0, regioes: regioes.length };
  let textos = [];
  if (regioes.length && traduzirLote) {
    stats.chamadasLote++;
    const r = await traduzirLote(regioes.map(b => b.text));
    textos = Array.isArray(r) ? r : (r?.textos || parseLoteNumerado(r?.texto || '', regioes.length));
    stats.motorId = r?.motorId || null; stats.medicao = r?.medicao || null;
  }
  const items = [];
  for (let i = 0; i < regioes.length; i++) {
    let t = String(textos[i] || '').trim();
    if ((!t || !validar(regioes[i], t)) && traduzirUm) {
      stats.retriesIndividuais++;
      const r = await traduzirUm(regioes[i].text);
      const t2 = String(r?.texto ?? r ?? '').trim();
      if (t2 && validar(regioes[i], t2)) { t = t2; stats.motorId = r?.motorId || stats.motorId; if (r?.medicao) stats.medicaoRetry = r.medicao; }
    }
    items.push({ text: validar(regioes[i], t) ? t : '', type: regioes[i].type || 'fala' });
  }
  return { items, stats };
}
export function agruparLotesPagina(bubbles = [], { maxItens = 8, maxChars = 1200 } = {}) {
  const lotes = []; let atual = [], chars = 0, pagina = null;
  for (const b of bubbles || []) {
    const size = String(b.text || '').length;
    if (atual.length && (b.page !== pagina || atual.length >= maxItens || chars + size > maxChars)) {
      lotes.push(atual); atual = []; chars = 0;
    }
    pagina = b.page; atual.push(b); chars += size;
  }
  if (atual.length) lotes.push(atual);
  return lotes;
}
// V6 deteccao ampla: uniao OCR atual + PP-OCR + visao, dedup
// geometrica IoU>=0.5 mantendo texto mais rico e fontes nomeadas.
// Regiao nunca some: sem traducao fica estado nomeado no plano.
export function iouCaixa(a, b) {
  if (!a || !b) return 0;
  const x0 = Math.max(a.x0, b.x0), y0 = Math.max(a.y0, b.y0);
  const x1 = Math.min(a.x1, b.x1), y1 = Math.min(a.y1, b.y1);
  const inter = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  const area = c => Math.max(0, c.x1 - c.x0) * Math.max(0, c.y1 - c.y0);
  const uniao = area(a) + area(b) - inter;
  return uniao ? inter / uniao : 0;
}
export function unirDeteccoesPagina(fontes = {}) {
  const todas = [];
  for (const [fonte, lista] of Object.entries(fontes))
    for (const r of lista || []) todas.push({ ...r, fontes: [fonte] });
  const unidas = [];
  for (const r of todas) {
    const gemea = unidas.find(u => iouCaixa(u.bbox, r.bbox) >= 0.5);
    if (!gemea) { unidas.push(r); continue; }
    gemea.fontes = [...new Set([...gemea.fontes, ...r.fontes])];
    if (String(r.text || '').length > String(gemea.text || '').length) gemea.text = r.text;
    if (r.translation && !gemea.translation) gemea.translation = r.translation;
    gemea.lineBoxes = (gemea.lineBoxes?.length || 0) >= (r.lineBoxes?.length || 0) ? gemea.lineBoxes : r.lineBoxes;
  }
  return unidas;
}
export const ESTADOS_REGIAO = ['detectado', 'traduzido', 'sem-traducao', 'limpo', 'reconstruido', 'lettering', 'qc'];
// Trace V6 obrigatorio: detect/merge/plan/translate/retry/freeze/
// clean1/reconstruct1/letter1/QC1/checkpoint, ms pagina/etapa.
export function tracePaginaV6({ pagina = 1, detectadas = 0, aposMerge = 0, lotes = 0, retries = 0, falhas = 0, ms = {} } = {}) {
  const etapas = ['detect', 'merge', 'plan', 'translate', 'retry', 'freeze', 'clean1', 'reconstruct1', 'letter1', 'QC1', 'checkpoint'];
  return { pagina, etapas, detectadas, aposMerge, batches: lotes, retriesSoInvalidos: retries,
    regioesFalha: falhas, mascaraMantidaEmFalha: true,
    pronto: falhas === 0, qcBarrandoPronto: falhas > 0,
    msPagina: ms.total ?? null,
    msEtapa: Object.fromEntries(etapas.map(e => [e, ms[e] ?? null])) };
}
