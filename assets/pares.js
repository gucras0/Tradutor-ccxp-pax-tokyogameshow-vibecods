// Biblioteca em par de idiomas: o mesmo livro/capítulo no original e já
// traduzido. Os trechos alinhados viram memória de tradução e os termos
// que se repetem nos dois lados viram glossário — a tradução nova nasce
// da tradução oficial que a pessoa já tem, sem inventar termo.
// Tudo no aparelho; nada sai daqui além dos trechos para a IA da pessoa.
import { segmentId, normalizeText } from './memoria.js?v=1.1.129';

const clean = s => String(s || '').replace(/\s+/g, ' ').trim();

// Divide em trechos comparáveis: por página (marcadores do extrator),
// senão por parágrafo, senão por linha. Trecho curto demais é ruído.
export function splitSegments(text) {
  const raw = String(text || '');
  const byPage = raw.split(/<!-- página \d+ -->/).map(clean).filter(Boolean);
  const parts = byPage.length > 1 ? byPage
    : raw.split(/\n\s*\n/).map(clean).filter(Boolean);
  const lines = parts.length > 1 ? parts : raw.split('\n').map(clean).filter(Boolean);
  return lines.filter(s => s.length >= 2);
}

// Alinha original × traduzido. Contagens iguais: um a um. Perto (≥70%):
// alinha proporcionalmente, sem forçar trecho que não casa. Longe demais:
// só os trechos com número/nome âncora em comum entram — honestidade
// antes de memória errada.
export function alignPair(originalText, translatedText, target = '') {
  const a = splitSegments(originalText), b = splitSegments(translatedText);
  if (!a.length || !b.length) return [];
  const pairs = [];
  const ratio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
  if (ratio >= 0.7) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const j = a.length === b.length ? i : Math.round(i * (b.length - 1) / Math.max(1, a.length - 1));
      if (a[i] && b[j] && normalizeText(a[i]) !== normalizeText(b[j]))
        pairs.push({ source: a[i], translation: b[j] });
    }
  } else {
    const anchors = s => new Set([...s.matchAll(/\b\d+(?:[.,]\d+)?\b|\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ÿ]{2,}\b/g)].map(m => m[0].toLowerCase()));
    const used = new Set();
    for (const source of a) {
      const want = anchors(source);
      if (!want.size) continue;
      let best = -1, bestScore = 0;
      b.forEach((translation, j) => {
        if (used.has(j)) return;
        const have = anchors(translation);
        const score = [...want].filter(x => have.has(x)).length;
        if (score > bestScore) { bestScore = score; best = j; }
      });
      if (best >= 0 && bestScore >= Math.min(2, want.size)) {
        used.add(best);
        if (normalizeText(source) !== normalizeText(b[best]))
          pairs.push({ source, translation: b[best] });
      }
    }
  }
  const seen = new Set();
  return pairs.filter(p => {
    const id = segmentId(p.source, target);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).map(p => ({ id: segmentId(p.source, target), ...p, target, updatedAt: Date.now(), sourceType: 'par-biblioteca' }));
}

// Termos candidatos: nome próprio composto, sigla e onomatopeia em caixa
// alta. Só vira glossário se aparecer ≥2x e a tradução correspondente
// coocorrer na maioria dos trechos alinhados.
const TERM_RE = /\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{2,}(?:\s[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{2,})?\b|\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]{2,}(?:\s(?:de|da|do|das|dos|of|the|and)\s[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]{2,}|\s[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]{2,})+\b/g;
const termsIn = s => [...String(s || '').matchAll(TERM_RE)].map(m => m[0].trim()).filter(t => t.length >= 3);

export function glossaryFromPair(segments = [], { minCount = 2, minScore = 0.6 } = {}) {
  const counts = new Map(), cooccur = new Map();
  for (const seg of segments) {
    const originals = new Set(termsIn(seg.source));
    const translations = new Set(termsIn(seg.translation));
    for (const term of originals) {
      counts.set(term, (counts.get(term) || 0) + 1);
      if (!cooccur.has(term)) cooccur.set(term, new Map());
      // Posição relativa no trecho desempata termos que andam juntos
      // (Wild Die no fim da frase casa com Dado Selvagem no fim, não
      // com Cavaleiro Experiente no começo).
      const at = seg.source.indexOf(term) / Math.max(1, seg.source.length);
      for (const cand of translations) {
        if (normalizeText(cand) === normalizeText(term)) continue;
        const prev = cooccur.get(term).get(cand) || { count: 0, dist: 0 };
        prev.count++; prev.dist += Math.abs(at - seg.translation.indexOf(cand) / Math.max(1, seg.translation.length));
        cooccur.get(term).set(cand, prev);
      }
    }
  }
  const out = [];
  for (const [term, count] of counts) {
    if (count < minCount) continue;
    const best = [...(cooccur.get(term) || [])]
      .sort((x, y) => y[1].count - x[1].count || x[1].dist / x[1].count - y[1].dist / y[1].count)[0];
    if (best && best[1].count >= minCount && best[1].count / count >= minScore)
      out.push({ original: term, translation: best[0], forbidden: [], source: 'par de idiomas da biblioteca', sourceType: 'livro-oficial', pairCount: best[1].count });
  }
  return out.sort((x, y) => y.pairCount - x.pairCount || x.original.localeCompare(y.original));
}

// Cache exato balão/trecho repetido: memória do par + o que a fila já
// traduziu. Repetiu, não gasta a chave de novo.
export function pairCache(segments = []) {
  const cache = new Map();
  for (const seg of segments) if (seg.source && seg.translation)
    cache.set(normalizeText(seg.source), { text: seg.translation, type: 'fala' });
  return cache;
}

// Glossário relevante pro lote: só termo que aparece no texto do lote
// (prompt menor, chave gasta menos). Glossário pequeno vai inteiro.
export function relevantGlossary(glossary = [], texts = []) {
  // 1.1.77 FIM-CURTO3: só termo presente no lote, mais longo
  // primeiro; sem fallback com termo ausente gastando a chave.
  const hay = texts.join('\n').toLowerCase();
  const present = term => {
    const t = String(term).toLowerCase();
    if (/[^\p{L}\p{N} ]/u.test(t) || /[\u3040-\u30FF\u4E00-\u9FFF]/.test(t)) return hay.includes(t);
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?:e?s)?(?![\\p{L}\\p{N}])`, 'u').test(hay);
  };
  return (glossary || []).filter(t => t.original && present(t.original))
    .sort((a, b) => String(b.original).length - String(a.original).length ||
      String(a.original).localeCompare(String(b.original)));
}

// Par manda: termo do par entra primeiro e deduplica o resto.
export function mergeGlossary(pairTerms = [], rest = []) {
  const seen = new Set(), out = [];
  for (const term of [...pairTerms, ...rest]) {
    const key = normalizeText(term?.original || '');
    if (!key || seen.has(key)) continue;
    seen.add(key); out.push(term);
  }
  return out;
}
