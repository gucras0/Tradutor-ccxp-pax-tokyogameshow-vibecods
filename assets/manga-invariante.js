// SPDX-License-Identifier: AGPL-3.0-only
// Fonte única de invariante de mangá (auditoria Coin v409):
// manga.js e vlm-layout.js importam daqui, sem duplicação.
export function isMangaTitleInvariant(bubble = {}) {
  const t = String(bubble.text || '').trim();
  if (!t || t.length > 40 || t.split(/\s+/).length > 5) return false;
  if (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0400-\u04ff]/.test(t)) return false;
  if (!/[A-Za-z]/.test(t)) return false;
  if (bubble.type === 'titulo') return true;
  if (bubble.type !== 'legenda') return false;
  const letras = t.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  return !!letras && letras === letras.toUpperCase();
}
export function isMangaInvariantText(text = '') {
  const t = String(text || '').trim();
  // ZIP92 p.39: marca/dominio latino igual ao original (X(Twitter),
  // OP.com, Instagram, LINE) e invariante, nao sem-traducao.
  if (/^[A-Za-z][A-Za-z0-9]*\.[A-Za-z]{2,}$/.test(t) ||
      /^[A-Za-z]\s?[（(][A-Za-z]+[）)]$/.test(t) ||
      /^(?:Instagram|LINE|YouTube|Twitter|Facebook|TikTok|WhatsApp|Telegram|Discord|Spotify|Netflix|Google|Apple|Microsoft|Amazon)$/.test(t)) return true;
  if (!t || !/\d/.test(t)) return false;
  if (!/\p{L}/u.test(t)) return true;
  if (/^\d{1,3}[- ]?[A-Za-z]{1,2}$/.test(t) ||
      /^[A-Za-z]{1,2}[- ]?\d{1,3}$/.test(t)) return true;
  if (/^[A-Za-z]{2,6}[- ]\d{1,4}[A-Za-z]?$/.test(t) ||
      /^[A-Za-z]-\d{1,4}[A-Za-z]$/.test(t)) return true;
  return /^(?:©|\(c\))\s*\d{4}\b/i.test(t);
}
export function isMangaInvariant(bubble = {}) {
  return isMangaInvariantText(bubble.text) || isMangaTitleInvariant(bubble);
}
