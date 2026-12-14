// golden-diagnostic.js — golden em camadas + diagnóstico visual +
// registro de falha de campo + plano de reparo (14/12/2026,
// LIC-147, Nemotron fila 5/6 auditada). Puro e isolado: não
// importado pelo boot. Golden nasce CANDIDATO: sem revisão humana
// nomeada não é verdade congelada. Contagem de páginas não prova
// leitura: página branca barra pelo nome. Memória/calor: null =
// NÃO MEDIDO (navegador não expõe RSS/térmica; nada inventado).
// Registro de falha carrega hash/versão, nunca texto do livro.
import { documentManifest } from './document-ir.js';
function fnv(t){let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');}
const irText = ir => (ir?.chapters||[]).flatMap(c=>c.blocks||[]).map(b=>b.text||'').join('\n');
export function goldenSnapshot(ir, { geometry = [], font = null, reviewedBy = null } = {}) {
  return { status: reviewedBy ? 'revisado' : 'candidato', reviewedBy,
    documentHash: documentManifest(ir).documentHash,
    textHash: fnv(irText(ir)), geometry, font,
    memory: null, heat: null }; // NÃO MEDIDOS
}
export function compareGolden(golden, ir, renderedPages = [], { tolerancePx = 0 } = {}) {
  const errors = [];
  if (documentManifest(ir).documentHash !== golden.documentHash)
    errors.push('hash do DocumentIR diferente do golden');
  if (!renderedPages.length) errors.push('nenhuma página renderizada');
  for (const p of renderedPages) {
    if (!String(p.text || '').trim())
      errors.push(`página ${p.page}: branca/vazia (contagem não prova leitura)`);
    const g = (golden.geometry || []).find(x => x.page === p.page);
    if (g && p.geometry && (Math.abs(p.geometry.x - g.x) > tolerancePx ||
        Math.abs(p.geometry.y - g.y) > tolerancePx))
      errors.push(`página ${p.page}: geometria fora da tolerância declarada`);
  }
  return { ok: errors.length === 0, errors, goldenStatus: golden.status };
}
export function fieldFailureRecord({ documentHash, renderer, version, verifyFixOk, usage } = {}) {
  return { documentHash: documentHash || null, renderer: renderer || null,
    version: version || null, verifyFixOk: verifyFixOk === true,
    usage: usage == null ? 'NAO_MEDIDO' : usage, memory: null, heat: null };
}
// Plano de reparo do livro grande: só pendentes, teto de quem chama
// (o teto real já existe no verifyFixLoop), pronta nunca tocada.
export function repairPlan(parts = [], { ceiling } = {}) {
  const pending = parts.filter(p => p.pendingRepair).map(p => p.index);
  const cap = Number.isFinite(ceiling) && ceiling > 0 ? ceiling : pending.length;
  return { batch: pending.slice(0, cap), remaining: pending.slice(cap),
    readyTouched: 0, pendingTotal: pending.length };
}
