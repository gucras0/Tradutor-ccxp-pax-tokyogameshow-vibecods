// Classificação leve de arquivo — a visual novel decide o modo sem
// carregar os motores de mangá/legendas (eles entram sob demanda).
export const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;
export const isMangaFile = file => IMAGE_RE.test(file.name) || /\.(cbz|zip)$/i.test(file.name) || file.type?.startsWith('image/');
export const isSubtitleFile = file => /\.(srt|vtt|ass|ssa)$/i.test(file?.name || '');

// Limites recomendados medidos do aparelho quando o navegador expõe
// (deviceMemory em GB, núcleos, heap JS). Sem medição, o padrão Android.
// Continua recomendação removível, nunca trava.
export function measuredLimits({ deviceMemory, hardwareConcurrency, jsHeapLimit } = {}) {
  const gb = deviceMemory || (jsHeapLimit ? jsHeapLimit / 1073741824 * 2 : 0);
  if (gb && gb <= 2) return { translate: 20, reference: 10, total: 30, measured: `${gb} GB de memória do aparelho` };
  if (gb && gb >= 8) return { translate: 80, reference: 40, total: 120, measured: `${gb} GB de memória do aparelho` };
  if (gb && gb >= 4) return { translate: 60, reference: 30, total: 90, measured: `${gb} GB de memória do aparelho` };
  if (hardwareConcurrency && hardwareConcurrency <= 2) return { translate: 25, reference: 12, total: 40, measured: `${hardwareConcurrency} núcleo(s)` };
  return { translate: 40, reference: 20, total: 60, measured: null };
}
