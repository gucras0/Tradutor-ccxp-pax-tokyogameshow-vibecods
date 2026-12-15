// Classificação leve de arquivo — a visual novel decide o modo sem
// carregar os motores de mangá/legendas (eles entram sob demanda).
export const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;
export const isMangaFile = file => IMAGE_RE.test(file.name) || /\.(cbz|zip)$/i.test(file.name) || file.type?.startsWith('image/');
export const isSubtitleFile = file => /\.(srt|vtt|ass|ssa)$/i.test(file?.name || '');

// LIC-221 campo v1.1.274: ZIP sem imagens (ex.: o traduzidos.zip que o
// próprio site entrega, com PDF dentro) caía na rota mangá e morria
// "Nenhuma página de mangá". Sem imagem e com documento dentro, o
// documento é o arquivo de verdade: devolve o nome dele p/ rerotear.
// Com imagem é mangá de verdade: null, não mexe.
export function pickZipInnerDocument(names = []) {
  const files = (names || []).filter(n => n && !String(n).endsWith('/'));
  if (files.some(n => IMAGE_RE.test(n))) return null;
  const byExt = [/\.pdf$/i, /\.(txt|md|markdown)$/i, /\.(srt|vtt|ass|ssa)$/i];
  for (const re of byExt) {
    const hits = files.filter(n => re.test(n))
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }));
    if (hits.length) return hits[0];
  }
  return null;
}

// Limites recomendados medidos do aparelho quando o navegador expõe
// (deviceMemory em GB, núcleos, heap JS). Sem medição, o padrão Android.
// Continua recomendação removível, nunca trava. Valores baixos de
// propósito: PDF grande + arte decodificada estoura a aba no Android
// bem antes do tamanho do arquivo (erro de memória no upload).
export function measuredLimits({ deviceMemory, hardwareConcurrency, jsHeapLimit } = {}) {
  const gb = deviceMemory || (jsHeapLimit ? jsHeapLimit / 1073741824 * 2 : 0);
  if (gb && gb <= 2) return { translate: 12, reference: 6, total: 18, measured: `${gb} GB de memória do aparelho` };
  if (gb && gb >= 8) return { translate: 50, reference: 25, total: 70, measured: `${gb} GB de memória do aparelho` };
  if (gb && gb >= 4) return { translate: 25, reference: 12, total: 35, measured: `${gb} GB de memória do aparelho` };
  if (hardwareConcurrency && hardwareConcurrency <= 2) return { translate: 15, reference: 8, total: 22, measured: `${hardwareConcurrency} ${hardwareConcurrency===1?'núcleo':'núcleos'}` };
  return { translate: 20, reference: 10, total: 30, measured: null };
}

// Primeira escolha da pessoa: o tipo decide o fluxo inteiro — upload,
// textos, direção de leitura, exportações e audiolivro (só livro).
export const TYPES = {
  livro: { label: 'Livro de RPG', accept: 'application/pdf,.md,.txt', direction: null, audiobook: true, formats: true,
    upload: 'Upload do livro de RPG (PDF) e dos arquivos de referência',
    hint: 'O livro sai diagramado página por página, no formato que você escolher no fim — e com audiolivro por capítulos.' },
  manga: { label: 'Mangá', accept: 'application/pdf,.cbz,.zip,image/png,image/jpeg,image/webp', direction: 'rtl', audiobook: false, formats: false,
    upload: 'Upload do mangá (imagens, CBZ ou PDF) e dos arquivos de referência',
    hint: 'Leitura da direita para a esquerda, mesmo quando o mangá já vem traduzido em inglês. OCR nos balões, fala reescrita dentro, onomatopeia na arte com notinha e rodapé. Sai CBZ + PDF + relatório.' },
  comic: { label: 'Comic (quadrinhos)', accept: 'application/pdf,.cbz,.zip,image/png,image/jpeg,image/webp', direction: 'ltr', audiobook: false, formats: false,
    upload: 'Upload do comic (quadrinhos: imagens, CBZ ou PDF) e dos arquivos de referência',
    hint: 'Leitura da esquerda para a direita, cor do balão amostrada do original. OCR nos balões, fala reescrita dentro, onomatopeia na arte com notinha e rodapé. Sai CBZ + PDF + relatório.' },
  legenda: { label: 'Legenda', accept: '.srt,.vtt,.ass,.ssa', direction: null, audiobook: false, formats: false,
    upload: 'Upload das legendas (SRT, VTT ou ASS) e dos arquivos de referência',
    hint: 'Tempos e ordem intactos, falas curtas de até 2 linhas, saída no mesmo formato + relatório.' },
  aprender: { label: 'Aprender com o livro', accept: 'application/pdf,.md,.txt', direction: null, audiobook: false, formats: false,
    upload: 'Upload do livro que você quer aprender (PDF, MD ou TXT) — ou nenhum, só o tema',
    hint: 'A sua IA descobre onde o seu entendimento para e ensina passo a passo: você prevê, ela explica, você confere. Prática separada e grafo do que aprendeu guardado neste aparelho.' }
};
export const REFERENCE_ACCEPT = 'application/pdf,.md,.txt,.csv';
