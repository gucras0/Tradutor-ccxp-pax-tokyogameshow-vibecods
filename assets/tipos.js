// Classificação leve de arquivo — a visual novel decide o modo sem
// carregar os motores de mangá/legendas (eles entram sob demanda).
export const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;
export const isMangaFile = file => IMAGE_RE.test(file.name) || /\.(cbz|zip)$/i.test(file.name) || file.type?.startsWith('image/');
export const isSubtitleFile = file => /\.(srt|vtt|ass|ssa)$/i.test(file?.name || '');
