// Formulário do falante: casos revisados para a avaliação (JSONL).
// Puro e testável: sem DOM, sem rede. O caso só vira "revisado"
// com revisadoPor + revisadoEm — sem isso é rascunho e fica fora
// da nota (ver avaliacao.js). Nada sai do aparelho: o formulário
// só gera o arquivo para a pessoa baixar e compartilhar se quiser.
import { nfc, unicodeAudit } from './qualidade.js?v=1.1.335';

const clean = v => nfc(String(v ?? '')).trim();

// Glossário digitado: uma linha "termo = tradução aprovada".
export function parseGlossaryLines(text = '') {
  const glossary = {}, errors = [];
  String(text).split(/\r?\n/).forEach((line, i) => {
    const t = line.trim(); if (!t) return;
    const m = t.split(/\s*=\s*/);
    if (m.length < 2 || !m[0] || !m.slice(1).join('=')) { errors.push(`glossário linha ${i + 1}: use termo = tradução`); return; }
    glossary[clean(m[0])] = clean(m.slice(1).join('='));
  });
  return { glossary, errors };
}
export const glossaryToLines = (g = {}) =>
  Object.entries(g).map(([k, v]) => `${k} = ${v}`).join('\n');

// Monta um caso no formato do avaliacao.js. reviewed=false gera
// rascunho (sem revisadoPor), de propósito.
export function makeCase({ id, from = 'gn', to = 'pt', src, ref, glossary, glossaryText,
  variante, nota, revisadoPor, revisadoEm, reviewed = true } = {}) {
  const g = glossary && typeof glossary === 'object' ? glossary
    : parseGlossaryLines(glossaryText || '').glossary;
  const c = { id: clean(id), from: clean(from) || 'gn', to: clean(to) || 'pt',
    src: clean(src), ref: clean(ref) };
  if (Object.keys(g).length) c.glossary = Object.fromEntries(
    Object.entries(g).map(([k, v]) => [clean(k), clean(v)]));
  if (clean(variante)) c.variante = clean(variante);
  if (clean(nota)) c.nota = clean(nota);
  if (reviewed) {
    c.revisadoPor = clean(revisadoPor);
    c.revisadoEm = clean(revisadoEm) || new Date().toISOString().slice(0, 10);
  }
  return c;
}

export function validateCases(cases = [], { reviewed = true } = {}) {
  const errors = [], warnings = [], seen = new Set();
  cases.forEach((c, i) => {
    const at = `caso ${i + 1}${c?.id ? ' (' + c.id + ')' : ''}`;
    for (const k of ['id', 'from', 'to', 'src', 'ref'])
      if (!clean(c?.[k])) errors.push(`${at}: falta ${k}`);
    if (c?.id && seen.has(c.id)) errors.push(`${at}: id repetido`);
    seen.add(c?.id);
    if (reviewed && !clean(c?.revisadoPor)) errors.push(`${at}: falta revisadoPor (quem fala e revisou)`);
    if (reviewed && !/^\d{4}-\d{2}-\d{2}$/.test(clean(c?.revisadoEm)))
      errors.push(`${at}: revisadoEm precisa ser AAAA-MM-DD`);
    if (c?.src && clean(c.src) === clean(c.ref) && c.from !== c.to)
      warnings.push(`${at}: origem e referência iguais — confira se não colou a mesma frase`);
    for (const k of ['src', 'ref']) {
      const ua = unicodeAudit(c?.[k] || '');
      if (!ua.ok) warnings.push(`${at} ${k}: ${ua.issues.join('; ')}`);
    }
  });
  if (!cases.length) errors.push('nenhum caso ainda');
  return { ok: !errors.length, errors, warnings };
}

export const toJsonl = (cases = []) =>
  cases.map(c => JSON.stringify(c)).join('\n') + (cases.length ? '\n' : '');

// Importa um casos.jsonl existente (mesmo formato do avaliacao.js:
// linhas // são comentário). Erro por linha, sem derrubar o resto.
export function parseJsonl(text = '') {
  const cases = [], errors = [];
  String(text).split(/\r?\n/).forEach((line, i) => {
    const t = line.trim(); if (!t || t.startsWith('//')) return;
    let o; try { o = JSON.parse(t); } catch { errors.push(`linha ${i + 1}: JSON inválido`); return; }
    cases.push(makeCase({ ...o, reviewed: !!o.revisadoPor }));
  });
  return { cases, errors };
}

// Próximo id livre: gn-001, gn-002… sem reusar id apagado no meio
// se ele ainda existir na lista.
export function nextId(cases = [], from = 'gn') {
  const prefix = (clean(from) || 'gn').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'caso';
  const used = new Set(cases.map(c => c.id));
  let n = cases.length + 1;
  while (used.has(`${prefix}-${String(n).padStart(3, '0')}`)) n++;
  return `${prefix}-${String(n).padStart(3, '0')}`;
}

// Ponte casos revisados -> glossário (14/12/2026, Swarm): o consumidor
// não existia — casos.jsonl só alimentava avaliação. Só caso com
// revisadoPor+revisadoEm válido e glossário vira entrada 'reviewed'
// (reviewed != reference: promoção é operação explícita, nunca da IA).
// Rascunho, contestado e conflito entre revisores nunca alimentam
// autoridade; conflito volta em contested p/ nova revisão humana.
export function reviewedCasesToGlossary(cases = [], { to = '' } = {}) {
  const byKey = new Map(), contested = [];
  for (const c of cases || []) {
    if (!clean(c?.revisadoPor) || !/^\d{4}-\d{2}-\d{2}$/.test(clean(c?.revisadoEm))) continue;
    if (c?.contestado || clean(c?.status).toLowerCase() === 'contested') continue;
    if (to && clean(c?.to) !== clean(to)) continue;
    for (const [term, trans] of Object.entries(c?.glossary || {})) {
      const original = clean(term), translation = clean(trans);
      if (!original || !translation) continue;
      const key = original.toLowerCase();
      const entry = { original, translation, forbidden: [], state: 'reviewed',
        source: `caso-revisado:${clean(c.id)}`, caseId: clean(c.id),
        reviewer: clean(c.revisadoPor),
        context: { from: clean(c.from), to: clean(c.to), revisadoEm: clean(c.revisadoEm),
          ...(clean(c.variante) ? { variante: clean(c.variante) } : {}) } };
      const cur = byKey.get(key);
      if (!cur) { byKey.set(key, entry); continue; }
      if (cur.translation === translation) continue;
      byKey.delete(key);
      contested.push({ original, state: 'contested',
        candidates: [cur, entry].map(e => ({ translation: e.translation,
          caseId: e.caseId, reviewer: e.reviewer })) });
    }
  }
  const contestedKeys = new Set(contested.map(c => c.original.toLowerCase()));
  return { entries: [...byKey.values()].filter(e => !contestedKeys.has(e.original.toLowerCase())),
    contested };
}

// Fiação da ponte (14/12/2026, Swarm): importar casos.jsonl já devolve
// as entradas revisadas prontas p/ guardar neste aparelho; o Tradutor
// lê da mesma chave e mistura sem substituir o glossário oficial.
export const REVIEWED_GLOSSARY_KEY = 'tradutor-casos-revisados-glossario-v1';

export function importReviewedCases(text = '', { to = '' } = {}) {
  const { cases, errors } = parseJsonl(text);
  const { entries, contested } = reviewedCasesToGlossary(cases, { to });
  return { cases, errors, entries, contested };
}

// Nome da tela -> código do caso. Sem mapa, compara o texto limpo.
const LANG_CODE = { 'guarani':'gn', 'tupi':'tup', 'português brasileiro':'pt',
  'português':'pt', 'inglês':'en', 'espanhol':'es', 'japonês':'ja',
  'hebraico':'he', 'alemão':'de', 'francês':'fr', 'italiano':'it',
  'russo':'ru', 'chinês':'zh', 'coreano':'ko', 'árabe':'ar' };
export function reviewedEntriesForLanguage(entries = [], language = '') {
  const want = LANG_CODE[clean(language).toLowerCase()] || clean(language).toLowerCase();
  if (!want) return [];
  return (entries || []).filter(e => clean(e?.context?.to).toLowerCase() === want);
}

// Oficial/carga manda: revisado só preenche termo que falta, nunca
// substitui o que já está no glossário (nem outro revisado anterior).
export function mergeReviewedGlossary(existing = [], entries = []) {
  const seen = new Set((existing || []).map(t => clean(t?.original).toLowerCase()).filter(Boolean));
  const out = [...(existing || [])];
  for (const e of entries || []) {
    const k = clean(e?.original).toLowerCase();
    if (!k || seen.has(k) || !clean(e?.translation)) continue;
    seen.add(k); out.push(e);
  }
  return out;
}
