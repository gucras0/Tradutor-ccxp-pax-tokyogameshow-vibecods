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
  if (!letras || letras !== letras.toUpperCase()) return false;
  // Veredito v414: legenda caixa-alta liberava placa traduzivel
  // (DANGER/EXIT) em ingles. Placa comum traduz; titulo multiplo
  // (ONE PIECE) continua invariante.
  const palavras = t.toUpperCase().split(/[^A-ZÀ-ÖØ-Þ]+/).filter(Boolean);
  const traduziveis = new Set(['DANGER','WARNING','EXIT','ENTER','ENTRANCE',
    'STOP','OPEN','CLOSED','NO','ENTRY','KEEP','OUT','PRIVATE','PUBLIC',
    'PUSH','PULL','CAUTION','EMERGENCY','STAFF','ONLY','WELCOME','SALE',
    'SINGLE','COMICS','RANKING','RANKINGS','CHARACTER','POPULARITY',
    'POLL','RESULTS','RESULT','WINNER','CHAMPION','SPECIAL','LIMITED',
    'NEW','BEST','TOP','FINAL','START','FINISH','GOAL','LEVEL','STAGE']);
  if (palavras.some(w => traduziveis.has(w))) return false;
  // ZIP105 campo v461 pagina 3: SANJI (nome caixa-alta, palavra
  // unica, legenda) virou eco-ia/sem-traducao; nome nao se traduz.
  // Ingles traduzivel conhecido (RANKINGS/DANGER/SINGLE) fica fora.
  return palavras.length >= 1;
}
export function isMangaInvariantText(text = '') {
  const t = String(text || '').trim();
  // Parcial1 v416: balao so pontuacao (…!! / !!!) e invariante
  // preservado, nao sem-traducao (3 falsos na pagina de 19).
  if (t && !/[\p{L}\p{N}]/u.test(t)) return true;
  // Parcial14 v425: 11 sem traducao eram simbolo da arte
  // (circled 7/8/9, prolongamento sozinho, SS/N/k solto):
  // invariante preservado, nao balao vazio nem residuo.
  if (/^[\u2460-\u2473\u24ea\u2776-\u277f]+$/u.test(t)) return true;
  if (/^[ー～~]+$/u.test(t)) return true;
  if (/^([A-Za-z])\1?$/.test(t)) return true;
  // ZIP92 p.39: marca/dominio latino igual ao original (X(Twitter),
  // OP.com, Instagram, LINE) e invariante, nao sem-traducao.
  // ZIP111 campo v475 p6: URL inteira e invariante, nao eco-ia.
  if (/^(?:https?:\/\/)?(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\/?(?:\S*)$/.test(t) &&
      !/[\u3040-\u30ff\u4e00-\u9fff]/.test(t)) return true;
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

// Parcial42 campo v478 (destino ingles): 6 eco-ia eram legenda ja
// em ingles (MAJOR 2nd, comics, Presented by...). Legenda/titulo
// latino sem CJK ja na lingua de destino e invariante preservado,
// nao sem-traducao. Destino portugues nao isenta ingles
// traduzivel; fala nunca entra (fala se traduz).
export function isMangaInvariantForTarget(bubble = {},
    targetLanguage = '') {
  const alvo = String(targetLanguage || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (!/ingles|english|^en\b/.test(alvo)) return false;
  if (!['legenda', 'titulo'].includes(bubble.type)) return false;
  const t = String(bubble.text || '').trim();
  if (!t || t.length > 120 || !/[A-Za-z]/.test(t)) return false;
  if (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0400-\u04ff]/.test(t))
    return false;
  return true;
}
