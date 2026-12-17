// Google25: pagina de triagem sem script inline — a CSP
// default-src 'self' bloqueava o modulo embutido no HTML.
import { parseDiag, suggestLabel, importTrainingSet, predictTriage,
  validateLeaveOneOut } from './triagem-ml.js?v=1.1.347';
const saida = document.getElementById('saida');
document.getElementById('analisar').addEventListener('click', () => {
  const parsed = parseDiag(document.getElementById('diag').value);
  saida.textContent = parsed
    ? JSON.stringify({ rotuloSugerido: suggestLabel(parsed), ...parsed }, null, 2)
    : 'DIAG inválido ou maior que o limite de entrada.';
});
document.getElementById('sugerir').addEventListener('click', () => {
  const parsed = parseDiag(document.getElementById('diag').value);
  if (!parsed) { saida.textContent = 'DIAG inválido ou maior que o limite de entrada.'; return; }
  let treino;
  try {
    treino = importTrainingSet(JSON.parse(document.getElementById('treino').value));
  } catch {
    saida.textContent = 'Treino inválido: JSON schema 1 com exemplos {label, reviewed, diag}.';
    return;
  }
  saida.textContent = JSON.stringify({
    sugestaoNaiveBayes: predictTriage(parsed.features, treino),
    leaveOneOut: validateLeaveOneOut(treino),
  }, null, 2);
});
