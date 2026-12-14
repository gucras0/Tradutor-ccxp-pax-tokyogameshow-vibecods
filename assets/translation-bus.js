// translation-bus.js — contrato único de motor (LIC-143).
// NLLB local, IA geral, Google/NVIDIA futuros e mock devolvem o
// mesmo formato; o resto do programa não sabe como cada motor
// funciona. Bus não traduz por conta própria, não declara pronta
// e não gasta: motor entra injetado por quem chama, com a chave
// da pessoa quando houver. Confiança/usage ausentes são null
// (NÃO MEDIDOS), nunca número inventado nem zero.
const clean = v => String(v || '').replace(/\s+/g, ' ').trim();
const body = v => String(v || '').replace(/<!--[^>]*-->/g, ' ').trim();

export function normalizeEngineResult(raw, { engine, model = null,
  sourceLanguage = '', targetLanguage = '' } = {}) {
  const text = typeof raw === 'string' ? raw : String(raw?.text || '');
  if (!body(text))
    throw new Error(`motor ${engine || '?'} devolveu tradução vazia; ` +
      'parte não vira pronta e o guardado não se perde.');
  return {
    text,
    engine: clean(raw?.engine) || clean(engine) || null,
    model: clean(raw?.model) || clean(model) || null,
    sourceLanguage: clean(raw?.sourceLanguage) || clean(sourceLanguage),
    targetLanguage: clean(raw?.targetLanguage) || clean(targetLanguage),
    confidence: Number.isFinite(raw?.confidence) ? raw.confidence : null,
    usage: Number.isFinite(raw?.usage) ? raw.usage : null,
    qa: raw?.qa ?? null,
  };
}

export function createTranslationBus(engines = {}) {
  const registry = new Map(Object.entries(engines || {})
    .filter(([, fn]) => typeof fn === 'function')
    .map(([name, fn]) => [clean(name).toLowerCase(), fn]));
  return {
    engines: () => [...registry.keys()],
    has: name => registry.has(clean(name).toLowerCase()),
    async translate(engine, part = {}, options = {}) {
      const name = clean(engine).toLowerCase();
      const fn = registry.get(name);
      if (!fn)
        throw new Error(`motor de tradução desconhecido ou ainda não ligado: ` +
          `“${engine}”. Motores ligados: ${[...registry.keys()].join(', ') || 'nenhum'}; ` +
          'nada foi traduzido nem gasto.');
      if (!clean(options.targetLanguage || part.targetLanguage))
        throw new Error('targetLanguage ausente no translation bus: parei ' +
          'antes de chamar o motor, sem cair calado para outro idioma.');
      const raw = await fn(part, options);
      return normalizeEngineResult(raw, {
        engine: name, model: options.model || part.translationModel || null,
        sourceLanguage: options.sourceLanguage || part.sourceLanguage || '',
        targetLanguage: options.targetLanguage || part.targetLanguage || '',
      });
    },
  };
}
