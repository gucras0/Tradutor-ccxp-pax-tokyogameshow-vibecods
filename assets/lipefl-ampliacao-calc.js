// Copiado de lipefl/Macros-Swade-Foundry, commit
// e451558be65cece43a251419e265a321f60dd8bc, arquivo
// macros/AmpliacaoCalc.js (v1.0), sob licenca MIT.
// Fonte: https://github.com/lipefl/Macros-Swade-Foundry
// A macro original abre um Dialog do Foundry e posta no chat dele;
// aqui fica so a conta dela, palavra por palavra:
//   let raises = Math.floor((resultado - targetNumber) / 4);
export function ampliacoesDaMacro(resultado, targetNumber = 4) {
  let raises = Math.floor((resultado - targetNumber) / 4);
  return raises;
}
