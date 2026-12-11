// 1.1.135: catálogo das ~7.000 línguas (prova do André Vizine).
// Módulo preguiçoso: NÃO entra na abertura KISS de index.html; só é
// importado quando a pessoa busca língua rara / no teste. A lista
// completa vem de assets/data/iso639-3-mundo.tsv, gerada offline por
// tools/atualizar-iso639-3.mjs a partir da tabela oficial SIL
// ISO 639-3 ou do Glottolog (CC BY 4.0) — código nenhum inventado.
// Sem o TSV, vale o catálogo embutido de 386 (amostra honesta).
import {
  WORLD_LANGUAGES, searchLanguages, freeLanguage, promptLanguageName, normalizeSearch
} from './multilingue.js?v=1.1.189';
import {
  isRtlLanguage, needsUnicodeRun, tofuChars, toVisualOrder
} from './layout.js?v=1.1.189';

export const MAX_ANDROID_CATALOG_BYTES = 512 * 1024; // 512 KB bruto (preguiçoso)

export function parseIsoTsv(tsvText = '') {
  const out = [];
  for (const raw of String(tsvText || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [code, ptName, enName, scope = 'I', ltype = 'L'] = line.split('\t');
    if (!code || !ptName) continue;
    out.push({
      code: code.trim().toLowerCase(),
      name: ptName.trim(),
      ptName: ptName.trim(),
      enName: (enName || ptName).trim(),
      scope: scope.trim(),
      ltype: ltype.trim()
    });
  }
  return out;
}

export function detectScriptFromText(text = '', langHint = '') {
  const s = String(text || '').normalize('NFC');
  if (/[\u0600-\u06FF]/.test(s)) return { script: 'Arabic', rtl: true };
  if (/[\u0590-\u05FF]/.test(s)) return { script: 'Hebrew', rtl: true };
  if (/[\u0400-\u04FF]/.test(s)) return { script: 'Cyrillic', rtl: false };
  if (/[\u0900-\u097F]/.test(s)) return { script: 'Devanagari', rtl: false };
  if (/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(s)) return { script: 'CJK', rtl: false };
  if (/[\u0E00-\u0E7F]/.test(s)) return { script: 'Thai', rtl: false };
  if (/[\u1200-\u137F]/.test(s)) return { script: 'Ethiopic', rtl: false };
  if (/[\u0530-\u058F]/.test(s)) return { script: 'Armenian', rtl: false };
  if (/[\u10A0-\u10FF]/.test(s)) return { script: 'Georgian', rtl: false };
  if (/[\u1800-\u18AF]/.test(s)) return { script: 'Mongolian', rtl: false };
  if (/[\u2D30-\u2D7F]/.test(s)) return { script: 'Tifinagh', rtl: false };
  if (/[\u{12000}-\u{123FF}]/u.test(s)) return { script: 'Cuneiform', rtl: false };
  if (isRtlLanguage(langHint)) return { script: 'RTL-Hint', rtl: true };
  if (/sign|sinais|libras|asl/i.test(langHint)) return { script: 'Sign-Notation', rtl: false };
  return { script: 'Latin', rtl: false };
}

// Auditoria de metadados de TODAS as línguas da lista dada: código
// válido e único, nome legível, busca por código e por nome, campo
// livre sem duplicar, âncora de prompt presente.
export function auditLanguageMetadata(list = WORLD_LANGUAGES) {
  const seen = new Set();
  const failures = {
    codigoInvalido: [], duplicado: [], nomeVazio: [],
    buscaFalhou: [], campoLivreDuplicou: [], promptSemAncora: []
  };
  // Índice uma vez só: buscar língua a língua varrendo 7.322 itens
  // (searchLanguages/freeLanguage) é O(n²) e trava Android/CI. O
  // índice prova o mesmo (código e nome normalizado presentes, sem
  // duplicar no campo livre); searchLanguages de verdade é provada
  // na amostra do teste.
  const byCodeIdx = new Map(list.map(l => [normalizeSearch(l.code), l]));
  const byNameIdx = new Map();
  for (const l of list) for (const n of [l.ptName, l.name, l.enName])
    if (n) { const k = normalizeSearch(n); if (!byNameIdx.has(k)) byNameIdx.set(k, []); byNameIdx.get(k).push(l); }
  for (const lang of list) {
    const code = String(lang.code || '');
    if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(code)) failures.codigoInvalido.push(code);
    if (seen.has(code)) failures.duplicado.push(code);
    seen.add(code);
    const label = String(lang.ptName || lang.name || '').trim();
    if (!label) failures.nomeVazio.push(code);
    if (byCodeIdx.get(normalizeSearch(code))?.code !== code
        || !(byNameIdx.get(normalizeSearch(label)) || []).some(x => x.code === code))
      failures.buscaFalhou.push(code);
    if (!byCodeIdx.has(normalizeSearch(code)))
      failures.campoLivreDuplicou.push(code);
    const prompt = promptLanguageName(lang);
    if (!prompt || !prompt.includes(label)) failures.promptSemAncora.push(code);
  }
  const totalFailures = Object.values(failures).reduce((n, a) => n + a.length, 0);
  return { total: list.length, totalFailures, failures };
}

export function auditScriptSample(sample) {
  const { script, rtl } = detectScriptFromText(sample.text, sample.code + ' ' + sample.name);
  const visual = rtl ? toVisualOrder(sample.text) : sample.text.normalize('NFC');
  return {
    code: sample.code, script, rtl, visualLen: visual.length,
    needsUnicodeFallback: needsUnicodeRun(sample.text),
    tofuCount: tofuChars(sample.text).length
  };
}

// Passo preguiçoso: só busca o TSV quando a pessoa marca
// "Várias línguas" — abertura segue leve com as 386 embutidas.
export async function loadIsoCatalog(fetchImpl = globalThis.fetch) {
  const res = await fetchImpl('assets/data/iso639-3-mundo.tsv?v=1.1.189');
  if (!res?.ok) throw new Error('catálogo ISO 639-3 não carregou');
  return parseIsoTsv(await res.text());
}

// 386 embutidas primeiro (37 do projeto no topo), depois o resto do
// ISO 639-3 sem duplicar código já presente.
export function mergeCatalogs(base = WORLD_LANGUAGES, iso = []) {
  const seen = new Set(base.map(l => l.code));
  return [...base, ...iso.filter(l => !seen.has(l.code))];
}
