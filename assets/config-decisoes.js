// SPDX-License-Identifier: AGPL-3.0-only
// Cadeira de decisoes do dono em forma de codigo (delta externo
// auditado 26/12/2026). Tudo null = decisao ainda nao dada pelo
// Gustavo. Fail-closed: null nunca vira PASS nos gates G31-G35.
// Preencher aqui e decisao dele, registrada antes da prova;
// limiar ajustado depois da medicao e bloqueado pelo ledger.

export const decisoes = Object.freeze({
  // Mapa vigente no codigo v1.2.89: G34=publicacao verificada
  // (Actions/Pages mesmo SHA), G35=campo+palavra do Gustavo.
  // Alternativa externa G34=campo/G35=release NAO adotada sem
  // decisao dele; null mantem G34 do ledger bloqueado.
  mapaGates: null,
  // Motor LaTeX no aparelho (ex.: wasm-swiftlatex | wasm-busytex).
  // Licencas e RAM/tempo no Moto G15 NAO MEDIDOS.
  motorG32: null,
  // Ordem explicita de publicacao do dono: ENTRADA do G34.
  // O portao confere a publicacao, nunca a dispara.
  ordemPublicacao: null,
});

export const limiares = Object.freeze({
  pagesEsperadas: null,
  overflowMax: null,
  // Japones intencional (onomatopeia com legenda) nao e residuo.
  whitelistJapones: null,
  qcMax: Object.freeze({
    japaneseResidual: null,
    textoOriginalResidual: null,
    foraDoBalao: null,
    sobreposicao: null,
    corte: null,
    clipping: null,
    regioesVazias: null,
    artefatos: null,
    fonteIlegivel: null,
    formulaQuebrada: null,
    diffGeometria: null,
  }),
});
