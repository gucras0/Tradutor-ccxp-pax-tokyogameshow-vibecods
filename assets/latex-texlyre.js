// SPDX-License-Identifier: AGPL-3.0-only
// Adaptador texlyre-busytex (AGPL-3.0) para compileLatexSandbox.
// NAO testado contra o motor real e NAO ligado a tela: quem chama
// instala o pacote, baixa os assets e entrega o XeLatex pronto.
// arquivos: [{ path, content }] com imagens e fontes da pagina.
export function criarAdaptadorTexlyre({ XeLatex, runner, arquivos = [] } = {}) {
  if (typeof XeLatex !== 'function' || !runner) throw new Error('texlyre-ausente');
  return async ({ tex, signal } = {}) => {
    if (signal?.aborted) throw new Error('cancelado-pelo-usuario');
    const r = await new XeLatex(runner).compile({
      input: tex, additionalFiles: arquivos, rerun: true, shellEscape: false });
    return { pdfBytes: r?.success ? r.pdf : null, log: r?.log || '' };
  };
}
