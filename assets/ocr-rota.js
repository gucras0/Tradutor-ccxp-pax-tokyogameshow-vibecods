// 1.1.151: módulo limpo de rota e execução automática de OCR (sem ler
// estado frágil do DOM nem engolir erro da IA Labs). AGPL-3.0 (FSF).
export function automaticOcrRoute({
  scannedMajority: maj = false, candidates = 0,
  restricted = false, mission = false, localOnly = false,
  hasGeminiKey = false, ocrLocal = false
} = {}) {
  if (!maj && !candidates) return 'none';
  if (restricted || mission || localOnly) return 'local';
  void ocrLocal; // checkbox velho nunca veta IA Labs; só restrito/Missão/Estação trava no aparelho
  return maj && hasGeminiKey ? 'ia-labs' : 'local';
}

export function ocrRouteReason({
  route = 'local', restricted = false, mission = false,
  hasGeminiKey = false, candidates = 0
} = {}) {
  if (route === 'ia-labs') return 'chave Gemini permitida: leitura por visão IA Labs, com estimativa antes de enviar';
  if (restricted || mission) return 'restrito/Missão/Estação: leitura neste aparelho, nada sai daqui';
  if (!hasGeminiKey) return 'sem chave Gemini reconhecida: leitura neste aparelho (mais lenta)';
  return `${candidates} página(s) parciais: leitura neste aparelho, sem regastar IA Labs`;
}

export async function runAutoOcrRoute({
  doc, book, restricted = false, mission = false, localOnly = false,
  hasGeminiKey = false, ocrLocal = false, scannedMajorityFn,
  extractIaLabs, onStage = () => {}, logUnified = () => {}, say = () => {},
  signal = null
} = {}) {
  if (!doc?.pages || typeof scannedMajorityFn !== 'function' || !scannedMajorityFn(doc.pages)) {
    return { doc, route: 'none', reason: '', fallbackError: '' };
  }
  const route = automaticOcrRoute({
    scannedMajority: true, candidates: doc.pages.length,
    restricted, mission, localOnly, hasGeminiKey, ocrLocal
  });
  const reason = ocrRouteReason({
    route, restricted, mission, candidates: doc.pages.length, hasGeminiKey
  });
  logUnified('stage', { what: 'rota OCR automática: ' + route + ' — ' + reason });
  say('Livro escaneado: ' + reason + '.');

  if (route !== 'ia-labs') {
    onStage('Livro escaneado detectado — lendo automaticamente…', 15, 'Leitura neste aparelho; nada sai daqui');
    return { doc, route: 'local', reason, fallbackError: '' };
  }

  onStage('Livro escaneado detectado — lendo automaticamente…', 15,
    'Vou pedir sua confirmação da estimativa antes de enviar página');
  let nextDoc = doc;
  let fallbackError = '';
  try {
    const outDoc = await extractIaLabs(book);
    if (outDoc?.pages) nextDoc = outDoc;
    if (nextDoc?.pages && scannedMajorityFn(nextDoc.pages)) {
      fallbackError = nextDoc.warnings?.[nextDoc.warnings.length - 1] || 'cancelado ou sem texto suficiente';
      say('IA Labs não leu o escaneado (' + fallbackError + '). Vou ler neste aparelho, página a página; o pronto fica guardado.');
      onStage('IA Labs indisponível — lendo no aparelho…', 16, fallbackError);
    } else if (nextDoc) {
      nextDoc.ocrRoute = 'ia-labs';
    }
  } catch (e) {
    if (e?.code === 'aborted' || signal?.aborted) throw e;
    fallbackError = String(e?.message || e || 'erro desconhecido');
    logUnified('stage', { what: 'IA Labs falhou na leitura automática: ' + fallbackError });
    say('IA Labs falhou (' + fallbackError + '). Vou tentar leitura neste aparelho.');
    onStage('IA Labs falhou — lendo no aparelho…', 16, fallbackError);
  }
  return { doc: nextDoc, route: nextDoc?.ocrRoute === 'ia-labs' ? 'ia-labs' : 'local', reason, fallbackError };
}

export function wrapOcrCacheWithStats(cache, { onHit = () => {}, onSave = () => {} } = {}) {
  if (!cache) return null;
  let hits = 0, saves = 0;
  return {
    stats: () => ({ hits, saves }),
    async get(page) {
      const txt = await cache.get(page);
      if (typeof txt === 'string' && txt.trim()) {
        hits++;
        onHit(page, hits);
      }
      return txt;
    },
    async set(page, text) {
      await cache.set(page, text);
      if (typeof text === 'string' && text.trim()) {
        saves++;
        onSave(page, saves);
      }
    }
  };
}
