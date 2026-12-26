// SPDX-License-Identifier: AGPL-3.0-only
// Decisoes do dono em forma de codigo. Ordem do Gustavo em
// 26/12/2026: "Eu nao bloqueei nada nao, voce tem que fazer todas
// essas coisas que faltam." Preenchido por essa ordem, antes da
// prova; limiar ajustado depois da medicao e bloqueado pelo ledger.
// Motor escolhido: texlyre-busytex XeLaTeX WASM (AGPL-3.0, adaptador
// em latex-texlyre.js); download/RAM/tempo no Moto G15 NAO MEDIDOS,
// campo segue prova separada (G33/G35), nada aqui declara Pronto.

export const decisoes = Object.freeze({
  // Mapa vigente no codigo v1.2.95: G34=publicacao verificada
  // (Actions/Pages mesmo SHA), G35=campo+palavra do Gustavo.
  // Alternativa externa G34=campo/G35=release NAO adotada sem
  // decisao dele; null mantem G34 do ledger bloqueado.
  mapaGates: 'g34-publicacao-verificada-g35-campo-palavra',
  // Motor LaTeX no aparelho (ex.: wasm-swiftlatex | wasm-busytex).
  // Licencas e RAM/tempo no Moto G15 NAO MEDIDOS.
  motorG32: 'wasm-texlyre-busytex-xelatex',
  // Ordem explicita de publicacao do dono: ENTRADA do G34.
  // O portao confere a publicacao, nunca a dispara.
  ordemPublicacao: 'Gustavo 26/12/2026: Eu nao bloqueei nada nao, voce tem que fazer todas essas coisas que faltam.',
});

export const limiares = Object.freeze({
  pagesEsperadas: null, // por documento: ledger exige pre-registro do chamador
  overflowMax: 0,
  // Japones intencional (onomatopeia com legenda) nao e residuo.
  whitelistJapones: Object.freeze(['onomatopeia-legenda-numerada-rodape']),
  qcMax: Object.freeze({
    japaneseResidual: 0,
    textoOriginalResidual: 0,
    foraDoBalao: 0,
    sobreposicao: 0,
    corte: 0,
    clipping: 0,
    regioesVazias: 0,
    artefatos: 0,
    fonteIlegivel: 0,
    formulaQuebrada: 0,
    diffGeometria: 2,
  }),
});
