// Fase 6 — offline, tabelas, miolo, capa, revisor, cognatos. Puro, sem rede.
export function offlineReadiness(cached = [], required = []) {
  const have = new Set(cached), missing = required.filter(r => !have.has(r));
  return { ready: missing.length === 0, cached: required.length - missing.length, total: required.length, missing };
}
export function splitTable(rows = [], maxRows = 20) {
  if (!rows.length) return [];
  const [header, ...body] = rows, chunks = [];
  for (let i = 0; i < body.length; i += Math.max(1, maxRows - 1))
    chunks.push([header, ...body.slice(i, i + Math.max(1, maxRows - 1))]);
  return chunks.length ? chunks : [[header]];
}
export function mioloPadding(pages, signature = 16) {
  const sig = [4, 8, 16, 32].includes(signature) ? signature : 16;
  const total = Math.ceil(Math.max(1, pages) / sig) * sig;
  return { pages, signature: sig, total, blanks: total - pages, signatures: total / sig };
}
export function coverSpineMm(pages, paperGsm = 80) {
  const leaves = Math.ceil(Math.max(2, pages) / 2);
  return Math.round(leaves * 0.1 * (paperGsm / 80) * 10) / 10;
}
export function coverSizeMm({ widthMm = 148, heightMm = 210, pages = 100, paperGsm = 80, bleedMm = 3 } = {}) {
  const spineMm = coverSpineMm(pages, paperGsm);
  return { spineMm, widthMm: widthMm * 2 + spineMm + bleedMm * 2, heightMm: heightMm + bleedMm * 2, bleedMm };
}
export function revisor(text = '') {
  const issues = [], t = String(text);
  for (const m of t.matchAll(/\b(\p{L}+)\s+\1\b/giu)) issues.push(`palavra repetida: “${m[1]} ${m[1]}”`);
  if (/ {2,}/.test(t)) issues.push('espaço duplo');
  if (/\s[.,;:!?]/.test(t)) issues.push('espaço antes de pontuação');
  for (const m of t.matchAll(/[.!?]\s+(\p{Ll})/gu)) issues.push(`minúscula depois de ponto: “${m[1]}”`);
  const pairs = [['(', ')'], ['[', ']'], ['“', '”']];
  for (const [a, b] of pairs)
    if (t.split(a).length !== t.split(b).length) issues.push(`sem fechar: ${a}${b}`);
  return issues;
}
export const FALSE_FRIENDS = [
  ['actually', 'atualmente', 'na verdade'], ['eventually', 'eventualmente', 'por fim'],
  ['pretend', 'pretender', 'fingir'], ['sensible', 'sensível', 'sensato'],
  ['library', 'livraria', 'biblioteca'], ['parents', 'parentes', 'pais'],
  ['realize', 'realizar', 'perceber'], ['assist', 'assistir', 'ajudar'],
  ['exit', 'êxito', 'saída'], ['fabric', 'fábrica', 'tecido'],
];
export function checkCognates(source = '', translation = '') {
  const s = String(source).toLowerCase(), t = String(translation).toLowerCase(), out = [];
  for (const [en, wrong, right] of FALSE_FRIENDS)
    if (new RegExp(`\\b${en}\\b`).test(s) && t.includes(wrong))
      out.push(`cognato falso: ${en} ≠ ${wrong} (use ${right})`);
  return out;
}
