// SPDX-License-Identifier: AGPL-3.0-only
// Adaptador texlyre-busytex (AGPL-3.0; base BusyTeX MIT, pacotes e
// fontes TeX Live com licencas proprias) para compileLatexSandbox.
// NAO baixa nada e NAO esta ligado a tela: quem chama instala o pacote,
// confirma os bytes e entrega construtor+runner prontos. Ordem de
// prova: pdfTeX primeiro, XeTeX depois, LuaTeX por ultimo.
export const ERROS_LATEX = Object.freeze({
  ENGINE_UNAVAILABLE: 'LATEX_ENGINE_UNAVAILABLE',
  COMPILE_FAILED: 'LATEX_COMPILE_FAILED',
  ARTIFACT_EMPTY: 'LATEX_ARTIFACT_EMPTY',
  CACHE_MISS_OFFLINE: 'LATEX_CACHE_MISS_OFFLINE',
});
export function criarAdaptadorTexlyre({ PdfLatex, XeLatex, LuaLatex, runner, arquivos = [] } = {}) {
  const motores = { pdflatex: PdfLatex, xelatex: XeLatex, lualatex: LuaLatex };
  if (!runner || !Object.values(motores).some(m => typeof m === 'function'))
    throw new Error(ERROS_LATEX.ENGINE_UNAVAILABLE);
  return async ({ tex, engine = 'pdflatex', signal } = {}) => {
    if (signal?.aborted) throw new Error('cancelado-pelo-usuario');
    const Motor = motores[engine];
    if (typeof Motor !== 'function') throw new Error(`${ERROS_LATEX.ENGINE_UNAVAILABLE}:${engine}`);
    const r = await new Motor(runner).compile({
      input: tex, additionalFiles: arquivos, rerun: true, shellEscape: false });
    if (!r?.success) return { pdfBytes: null, log: r?.log || '', erro: ERROS_LATEX.COMPILE_FAILED };
    if (!r.pdf?.length && !r.pdf?.byteLength) return { pdfBytes: null, log: r?.log || '', erro: ERROS_LATEX.ARTIFACT_EMPTY };
    return { pdfBytes: r.pdf, log: r?.log || '' };
  };
}
