// Google25: pagina de triagem sem script inline — a CSP
// default-src 'self' bloqueava o modulo embutido no HTML.
// Loop ML+feedback: feedback revisado só entra com consentimento
// explícito e fica só neste aparelho (localStorage), sem rede.
import { parseDiag, suggestLabel, importTrainingSet,
  registerTriageFeedback, evaluateTriageLoop, suggestWithFeedback,
  TRIAGE_FEEDBACK_SCHEMA } from './triagem-ml.js?v=1.1.473';
const saida = document.getElementById('saida');
const estado = document.getElementById('feedback-estado');
const FEEDBACK_KEY = 'tradutor-triagem-feedback-v1';
const FEEDBACK_VERSION = '1.1.357';

function loadFeedback() {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    if (!raw) return { schema: TRIAGE_FEEDBACK_SCHEMA, examples: [] };
    const data = JSON.parse(raw);
    importTrainingSet(data); // valida antes de confiar no guardado
    return data;
  } catch {
    return { schema: TRIAGE_FEEDBACK_SCHEMA, examples: [] };
  }
}

function paintFeedback(dataset) {
  const ev = evaluateTriageLoop(dataset);
  estado.textContent = 'Feedback guardado neste aparelho: '
    + dataset.examples.length + ' exemplo(s); ML '
    + (ev.enabled ? 'ligado (validação por grupo passou).'
      : 'desligado — ' + ev.reason);
  return ev;
}

let feedback = loadFeedback();
paintFeedback(feedback);

document.getElementById('analisar').addEventListener('click', () => {
  const parsed = parseDiag(document.getElementById('diag').value);
  saida.textContent = parsed
    ? JSON.stringify({ rotuloSugerido: suggestLabel(parsed), ...parsed }, null, 2)
    : 'DIAG inválido ou maior que o limite de entrada.';
});
document.getElementById('sugerir').addEventListener('click', () => {
  const parsed = parseDiag(document.getElementById('diag').value);
  if (!parsed) { saida.textContent = 'DIAG inválido ou maior que o limite de entrada.'; return; }
  const pasted = document.getElementById('treino').value.trim();
  let dataset = feedback;
  if (pasted) {
    try {
      dataset = JSON.parse(pasted);
      importTrainingSet(dataset);
    } catch {
      saida.textContent = 'Treino inválido: JSON schema 1 ou 2 com exemplos {label, reviewed, diag}.';
      return;
    }
  }
  saida.textContent = JSON.stringify({
    sugestaoLoopFeedback: suggestWithFeedback(parsed.features, dataset),
  }, null, 2);
});
document.getElementById('registrar-feedback').addEventListener('click', () => {
  try {
    const result = registerTriageFeedback(feedback, {
      diag: document.getElementById('diag').value,
      label: document.getElementById('feedback-rotulo').value,
      reviewed: true, source: 'human', version: FEEDBACK_VERSION,
      groupId: document.getElementById('feedback-grupo').value.trim(),
      consent: document.getElementById('feedback-consentimento').checked,
    });
    feedback = result.dataset;
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedback));
    paintFeedback(feedback);
    saida.textContent = result.added
      ? 'Feedback revisado guardado só neste aparelho. Nada foi enviado.'
      : 'Este feedback já estava guardado; duplicata não infla o treino.';
  } catch (err) {
    saida.textContent = 'Feedback não registrado: ' + err.message;
  }
});
document.getElementById('exportar-feedback').addEventListener('click', () => {
  document.getElementById('treino').value = JSON.stringify(feedback, null, 2);
  saida.textContent = 'Treino guardado copiado para a caixa acima. '
    + 'Ele leva só DIAG saneado, rótulo, origem, versão e grupo.';
});
document.getElementById('apagar-feedback').addEventListener('click', () => {
  feedback = { schema: TRIAGE_FEEDBACK_SCHEMA, examples: [] };
  try { localStorage.removeItem(FEEDBACK_KEY); } catch { /* já apagado */ }
  document.getElementById('feedback-consentimento').checked = false;
  paintFeedback(feedback);
  saida.textContent = 'Feedback guardado apagado deste aparelho.';
});
