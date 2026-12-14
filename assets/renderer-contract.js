// renderer-contract.js — contrato mínimo de renderer + benchmark
// justo (14/12/2026, LIC-145, Nemotron fila 4/6 auditada). Puro e
// isolado: não importado pelo boot, não troca o layout.js, não
// adota Paged.js. Contrato: paginate(DocumentIR, viewport) =>
// PageSlot[] { pageIndex, direction: 'ltr'|'rtl', blockIds[] }.
// O renderer nunca muta o IR (hash antes/depois), nunca perde nem
// duplica bloco, e bloco RTL em slot ltr é suspeito nomeado — o
// gate de contagem sozinho não vê texto entortado. Benchmark: mesmo
// hash p/ todos, limiar pré-declarado por quem chama (número sem
// fonte não vira regra aqui), memória/calor null = NÃO MEDIDO,
// candidato ausente = NAO_MEDIDO e sem vencedor inventado.

import { documentManifest, validateDocument } from './document-ir.js';

const RTL_CHARS = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function allBlocks(ir) {
  return (ir?.chapters || []).flatMap(c => c.blocks || []);
}

// Inspeção estrutural dos slots contra o IR: cobertura exata dos
// blocos na ordem, direção coerente com o conteúdo. Não prova
// beleza nem leitura — prova que nada sumiu, duplicou ou entortou
// de direção sem ser nomeado.
export function inspectSlots(ir, slots) {
  const errors = [];
  const blocks = allBlocks(ir);
  const byId = new Map(blocks.map(b => [b.id, b]));
  if (!Array.isArray(slots) || !slots.length)
    return { ok: false, errors: ['sem slots de página'] };
  const seen = [];
  for (const slot of slots) {
    if (slot?.direction !== 'ltr' && slot?.direction !== 'rtl')
      errors.push(`página ${slot?.pageIndex}: direção inválida`);
    for (const id of slot?.blockIds || []) {
      seen.push(id);
      const block = byId.get(id);
      if (!block) { errors.push(`bloco desconhecido: ${id}`); continue; }
      if (RTL_CHARS.test(block.text || '') && slot.direction !== 'rtl')
        errors.push(`${id}: texto RTL em slot ${slot.direction} (suspeito)`);
    }
  }
  const expected = blocks.map(b => b.id);
  for (const id of expected)
    if (!seen.includes(id)) errors.push(`bloco ausente nos slots: ${id}`);
  const dup = seen.filter((id, i) => seen.indexOf(id) !== i);
  for (const id of [...new Set(dup)])
    errors.push(`bloco duplicado nos slots: ${id}`);
  if (!errors.length && seen.join('|') !== expected.join('|'))
    errors.push('ordem dos blocos diferente do DocumentIR');
  return { ok: errors.length === 0, errors };
}

// Roda um renderer sob o contrato. IR inválido nem entra; mutação
// do IR é barrada pelo hash; exceção do renderer vira erro nomeado,
// nunca página pronta.
export function runRenderer(renderer, ir, viewport = {}) {
  const name = renderer?.name || 'sem-nome';
  const valid = validateDocument(ir);
  if (!valid.ok)
    return { name, ok: false, errors: valid.errors,
      documentHash: documentManifest(ir).documentHash, slots: [] };
  if (typeof renderer?.paginate !== 'function')
    return { name, ok: false, status: 'NAO_MEDIDO',
      errors: ['renderer ausente: nada medido, nada inventado'],
      documentHash: documentManifest(ir).documentHash, slots: [] };
  const before = documentManifest(ir).documentHash;
  let slots;
  try { slots = renderer.paginate(ir, viewport); }
  catch (e) {
    return { name, ok: false, documentHash: before, slots: [],
      errors: [`renderer falhou: ${e?.message || e}`] };
  }
  const after = documentManifest(ir).documentHash;
  const inspection = inspectSlots(ir, slots);
  const errors = [...inspection.errors];
  if (after !== before) errors.push('renderer mutou o DocumentIR (hash mudou)');
  return { name, ok: errors.length === 0, errors,
    documentHash: before, slots: Array.isArray(slots) ? slots : [],
    pages: Array.isArray(slots) ? slots.length : 0 };
}

// Benchmark A/B justo: mesmo DocumentIR (hash registrado), relógio
// injetável p/ teste determinístico, limiar pré-declarado por quem
// chama. Só declara vencedor se todos mediram e passaram no
// contrato; memória e calor ficam null até medição real no aparelho.
export function benchmarkRenderers({ ir, viewport = {}, renderers = [],
  thresholds = {}, now = () => performance.now() } = {}) {
  const documentHash = documentManifest(ir).documentHash;
  const results = renderers.map(renderer => {
    if (typeof renderer?.paginate !== 'function')
      return { name: renderer?.name || 'sem-nome', status: 'NAO_MEDIDO',
        ok: false, durationMs: null, pages: null,
        memoryBytes: null, heat: null,
        errors: ['candidato ausente: NÃO MEDIDO'] };
    const start = now();
    const run = runRenderer(renderer, ir, viewport);
    const durationMs = now() - start;
    return { name: run.name, status: 'MEDIDO', ok: run.ok,
      durationMs, pages: run.pages, memoryBytes: null, heat: null,
      errors: run.errors };
  });
  let winner = null;
  const measured = results.filter(r => r.status === 'MEDIDO' && r.ok);
  if (measured.length === results.length && measured.length > 1) {
    const sorted = [...measured].sort((a, b) => a.durationMs - b.durationMs);
    const ratio = sorted[0].durationMs > 0
      ? sorted[1].durationMs / sorted[0].durationMs : null;
    if (thresholds.maxSlowdownRatio == null ||
        (ratio != null && ratio <= thresholds.maxSlowdownRatio))
      winner = sorted[0].name;
  }
  return { documentHash, thresholds, results, winner,
    note: 'tempo local não é campo; memória/calor NÃO MEDIDOS; ' +
      'vencedor só com todos medidos e limiar pré-declarado' };
}
