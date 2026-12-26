# PR3 — Sandbox compilador LaTeX 1 página (não ligado ao fluxo principal)

Estado: guardião plugável em `assets/latex-engine-guard.js`, teste
`latex-pr3-sandbox-1320`. Compilador real no Moto G15, PDF compilado,
RAM/ms de campo e página real seguem NÃO PROVADOS. Sandbox nunca
declara Pronto: falta raster QC do PR4.

## Candidatos auditados (sem download)
- TeXlyre BusyTeX (TeX Live 2026, Lua/Xe/pdfLaTeX): AGPL-3.0,
  WASM ~32 MB + dados 90–400 MB (GitHub Releases).
  Fonte: https://github.com/TeXlyre/texlyre-busytex
- SwiftLaTeX (TeX Live 2020): AGPL-3.0, antigo; auditar binário/tamanho.
  Fonte: https://github.com/SwiftLaTeX/SwiftLaTeX
- BusyTeX upstream: MIT nos scripts + licenças TeX Live por pacote.
  Fonte: https://github.com/busytex/busytex
- fontspec (Xe/LuaLaTeX, fontes OpenType/TrueType): https://ctan.org/pkg/fontspec

## Regras da sandbox
1. Nada baixa sem confirmação de bytes + licença + espaço + hash.
2. Um motor pesado residente por vez; descarregar Qwen/NLLB/upscale antes.
3. Manifesto `latex-build-v1`: allowlist de arquivos/fontes/imagens,
   `network:false`, `shellEscape:false`; `\write18/\input/\include/
   \openin/\openout` proibidos no .tex.
4. Fixture 1 página: arte + máscara + 1 fala + 1 SFX legenda.
5. Medir no Moto G15 frio: bytes baixados, cache, ms, memória
   observável, erro nomeado; temperatura NÃO MEDIDA.
6. Sem adapter/motor: erro nomeado + alternativa pacote .tex ZIP,
   nunca PDF falso nem Pronto.
7. Só depois de 1 página provada: PR4 gate/raster QC; PR5 página
   difícil → 5 → 10 → capítulo → livro; só então retirar composição
   paralela (pdf-lib vira auxiliar, não segunda fonte visual).

## Negligências que este PR não esconde
Compilador não escolhido por nome; tamanho/RAM/tempo não presumidos;
.tex determinístico não é PDF; CI verde não é campo; nenhum ticket
fechado pela IA. Decisão do dono: baixar qual candidato, quando,
e teto de MB no aparelho.
