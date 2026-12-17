// Classificação leve de arquivo, sem carregar os motores (preguiçosos).
export const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;
export const isMangaFile = file => IMAGE_RE.test(file.name) || /\.(cbz|zip|cbr|rar|cb7|7z|cbt|tar|tgz|tar\.(gz|bz2|xz|zst)|epub)$/i.test(file.name) || !!file.type?.startsWith('image/');
export const isSubtitleFile = file => /\.(srt|vtt|ass|ssa)$/i.test(file?.name || '');

// LIC-221: ZIP sem imagem com documento dentro reroteia p/ o documento.
// LIC-294 ZIP48: saida do Tradutor nunca e fonte.
const OUT_RE = /(^|\/)(auditoria\.json|relatorio\.txt)$|-pedra-roseta[^/]*\.md$|-arca[^/]*\.json$|-memoria\.tmx$/i;
export function isTranslatorOutputZip(names = []) {
  const f = (names || []).filter(n => n && !String(n).endsWith('/'));
  return f.some(n => /auditoria\.json$/i.test(n)) && f.some(n => /-pedra-roseta[^/]*\.md$/i.test(n))
    && !f.some(n => /\.pdf$/i.test(n) && !OUT_RE.test(n));
}
// Campo 16/12/2026: ZIP c/ vários documentos só traduzia o 1º, sem
// aviso. Sem imagens: TODOS do tipo principal (PDF > texto > legenda),
// ordem natural, resto nomeado em ignored. Com imagens: mangá (null).
export function zipInnerDocuments(names = []) {
  const files = (names || []).filter(n => n && !String(n).endsWith('/') && !OUT_RE.test(n));
  if (files.some(n => IMAGE_RE.test(n))) return null;
  const sort = list => [...list].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }));
  for (const re of [/\.pdf$/i, /\.(txt|md|markdown)$/i, /\.(srt|vtt|ass|ssa)$/i]) {
    const hits = sort(files.filter(n => re.test(n)));
    if (hits.length) return { documents: hits, ignored: sort(files.filter(n => !hits.includes(n))) };
  }
  return null;
}
export function pickZipInnerDocument(names = []) {
  return zipInnerDocuments(names)?.documents[0] || null;
}

// Limites do aparelho medido; recomendação removível, nunca trava.
export function measuredLimits({ deviceMemory, hardwareConcurrency, jsHeapLimit } = {}) {
  const gb = deviceMemory || (jsHeapLimit ? jsHeapLimit / 1073741824 * 2 : 0);
  const measured = `${gb} GB de memória do aparelho`;
  if (gb && gb <= 2) return { translate: 12, reference: 6, total: 18, measured };
  if (gb && gb >= 8) return { translate: 50, reference: 25, total: 70, measured };
  if (gb && gb >= 4) return { translate: 25, reference: 12, total: 35, measured };
  if (hardwareConcurrency && hardwareConcurrency <= 2) return { translate: 15, reference: 8, total: 22, measured: `${hardwareConcurrency} ${hardwareConcurrency===1?'núcleo':'núcleos'}` };
  return { translate: 20, reference: 10, total: 30, measured: null };
}

// A primeira escolha decide o fluxo inteiro (upload/textos/direção).
const MANGA_ACCEPT = 'application/pdf,.cbz,.zip,.cbr,.rar,.cb7,.7z,.cbt,.tar,.tgz,.tar.gz,.tar.bz2,.tar.xz,.tar.zst,.epub,image/png,image/jpeg,image/webp';
export const TYPES = {
  livro: { label: 'Livro de RPG', accept: 'application/pdf,.md,.txt', direction: null, audiobook: true, formats: true,
    upload: 'Upload do livro de RPG (PDF) e dos arquivos de referência',
    hint: 'O livro sai diagramado página por página, no formato que você escolher no fim — e com audiolivro por capítulos.' },
  manga: { label: 'Mangá', accept: MANGA_ACCEPT, direction: 'rtl', audiobook: false, formats: false,
    upload: 'Upload do mangá (imagens, CBZ/CBR/CB7/CBT, ZIP/RAR/7z/TAR ou PDF) e dos arquivos de referência',
    hint: 'Leitura da direita para a esquerda, mesmo quando o mangá já vem traduzido em inglês. OCR nos balões, fala reescrita dentro, onomatopeia na arte com notinha e rodapé. Sai CBZ + PDF + relatório.' },
  comic: { label: 'Comic (quadrinhos)', accept: MANGA_ACCEPT, direction: 'ltr', audiobook: false, formats: false,
    upload: 'Upload do comic (quadrinhos: imagens, CBZ/CBR/CB7/CBT, ZIP/RAR/7z/TAR ou PDF) e dos arquivos de referência',
    hint: 'Leitura da esquerda para a direita, cor do balão amostrada do original. OCR nos balões, fala reescrita dentro, onomatopeia na arte com notinha e rodapé. Sai CBZ + PDF + relatório.' },
  legenda: { label: 'Legenda', accept: '.srt,.vtt,.ass,.ssa', direction: null, audiobook: false, formats: false,
    upload: 'Upload das legendas (SRT, VTT ou ASS) e dos arquivos de referência',
    hint: 'Tempos e ordem intactos, falas curtas de até 2 linhas, saída no mesmo formato + relatório.' },
  aprender: { label: 'Aprender com o livro', accept: 'application/pdf,.md,.txt', direction: null, audiobook: false, formats: false,
    upload: 'Upload do livro que você quer aprender (PDF, MD ou TXT) — ou nenhum, só o tema',
    hint: 'A sua IA descobre onde o seu entendimento para e ensina passo a passo: você prevê, ela explica, você confere. Prática separada e grafo do que aprendeu guardado neste aparelho.' }
};
export const REFERENCE_ACCEPT = 'application/pdf,.md,.txt,.csv';

