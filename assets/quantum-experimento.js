// Experimento quântico OPCIONAL, desligado por padrão.
//
// Isto NÃO é um provedor de tradução e NÃO promete ganho, economia,
// velocidade nem qualidade. As APIs de IA usadas no fluxo normal são
// serviços clássicos. A Quantum Engine do Google executa circuitos
// Cirq em processador quântico ou simulador, com acesso restrito a
// grupo aprovado; o cliente suportado é Python (cirq_google.Engine),
// não uma chave colada neste navegador.
//
// Por isso o suporte aqui é só uma ponte experimental para um backend
// da própria pessoa (servidor dela rodando Cirq/Quantum Engine ou
// simulador). Sem ligar explicitamente, sem endpoint HTTPS dela, sem
// confirmação e sem amostra curta digitada por ela, nenhum byte sai.
// Livro, glossário, chave e texto restrito nunca entram neste caminho.
import { assertEgressUrl } from './qualidade.js?v=1.1.324';

export const QUANTUM_EXPERIMENT_DEFAULT = Object.freeze({
  enabled: false,
  endpoint: '',
  maxChars: 500,
  promise: 'nenhuma',
  status: 'experimento-desligado-sem-promessa',
  cascade: Object.freeze(['base-classica', 'simulador-nomeado', 'hardware-aprovado']),
  exitCriterion: 'circuito precisa vencer a melhor base classica em todas as repeticoes declaradas; senao fica desligado'
});

export const QUANTUM_OFFICIAL_DOCS = Object.freeze([
  'https://quantumai.google/cirq/google/concepts',
  'https://quantumai.google/cirq/google/access',
  'https://quantumai.google/cirq/google/engine',
  'https://quantumai.google/willowearlyaccess'
]);

const clean = value => String(value ?? '').trim();

export function quantumCascadeDecision({
  enabled = false,
  baselineDone = false,
  simulatorDone = false,
  criterionMet = false,
  hardwareApproved = false
} = {}) {
  if (!enabled) return { stage: 'desligado', calls: 0, reason: 'Experimento desligado. Cascata nao comeca e nada e enviado.' };
  if (!baselineDone) return { stage: 'base-classica', calls: 0, reason: 'Primeiro a base classica simples, na mesma amostra e com gabarito. Sem base, circuito nao prova nada.' };
  if (!simulatorDone) return { stage: 'simulador-nomeado', calls: 0, reason: 'Depois o simulador, nomeado simulador classico. Hardware ainda nao entra.' };
  if (!criterionMet) return { stage: 'parar-criterio', calls: 0, reason: 'Criterio de saida nao atendido: fica desligado, sem promessa e sem gastar hardware.' };
  if (!hardwareApproved) return { stage: 'hardware-sem-acesso', calls: 0, reason: 'Hardware Google exige grupo aprovado, patrocinador, projeto Cloud e lista aprovada. Sem isso, nada e enviado.' };
  return { stage: 'hardware-aprovado', calls: 1, reason: 'Somente agora um job curto pode ir ao backend da pessoa, com proveniencia completa.' };
}

export function quantumExperimentPlan({
  enabled = false,
  endpoint = '',
  text = '',
  sourceLanguage = '',
  targetLanguage = '',
  restricted = false,
  localOnly = false,
  mission = false,
  confirmed = false,
  baselineDone = false,
  simulatorDone = false,
  criterionMet = false,
  hardwareApproved = false,
  requestedStage = 'simulador-nomeado'
} = {}) {
  const sample = clean(text);
  if (!enabled) return { allowed: false, calls: 0, reason: 'Experimento quântico desligado. Nada foi enviado.' };
  if (restricted || localOnly || mission) {
    return { allowed: false, calls: 0, reason: 'Modo restrito/só local/Missão: experimento quântico bloqueado. Nada sai deste aparelho.' };
  }
  const cascade = quantumCascadeDecision({ enabled, baselineDone, simulatorDone, criterionMet, hardwareApproved });
  const stage = clean(requestedStage) || 'simulador-nomeado';
  if (stage === 'hardware-aprovado' && cascade.stage !== 'hardware-aprovado') {
    return { allowed: false, calls: 0, cascade, reason: cascade.reason };
  }
  if (!['simulador-nomeado', 'hardware-aprovado'].includes(stage)) {
    return { allowed: false, calls: 0, cascade, reason: 'Etapa da cascata invalida. Use simulador-nomeado ou hardware-aprovado.' };
  }
  if (!baselineDone) {
    return { allowed: false, calls: 0, cascade, reason: cascade.reason };
  }
  let url;
  try { url = new URL(clean(endpoint)); } catch {
    return { allowed: false, calls: 0, reason: 'Informe o endpoint HTTPS do seu backend Cirq. Sem endpoint, nada é enviado.' };
  }
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) {
    return { allowed: false, calls: 0, reason: 'Endpoint quântico precisa ser HTTPS (http só em localhost). Nada foi enviado.' };
  }
  if (url.username || url.password) {
    return { allowed: false, calls: 0, reason: 'Não coloque usuário ou senha na URL. Credenciais do Google ficam no seu backend, nunca neste navegador.' };
  }
  if (!sample) return { allowed: false, calls: 0, reason: 'Digite uma amostra curta de teste. Livro inteiro não entra neste experimento.' };
  if (sample.length > QUANTUM_EXPERIMENT_DEFAULT.maxChars) {
    return { allowed: false, calls: 0, reason: `Amostra acima de ${QUANTUM_EXPERIMENT_DEFAULT.maxChars} caracteres. Este experimento não traduz livro nem página inteira.` };
  }
  if (!clean(sourceLanguage) || !clean(targetLanguage)) {
    return { allowed: false, calls: 0, reason: 'Informe língua de origem e de destino da amostra.' };
  }
  if (!confirmed) {
    return {
      allowed: false,
      calls: 0,
      needsConfirmation: true,
      endpoint: url.href,
      estimate: 'custo, tempo, fila, shots e qualidade NÃO MEDIDOS; ganho NÃO PROMETIDO',
      reason: 'Confirme o envio da amostra curta ao seu backend. Sem confirmação, nada é enviado.'
    };
  }
  return {
    allowed: true,
    calls: 1,
    endpoint: url.href,
    estimate: 'custo, tempo, fila, shots e qualidade NÃO MEDIDOS; ganho NÃO PROMETIDO',
    payload: {
      schema: 'tradutor-quantum-experimento-v1',
      task: 'translation-experiment',
      text: sample,
      sourceLanguage: clean(sourceLanguage),
      targetLanguage: clean(targetLanguage),
      experimental: true,
      promise: 'nenhuma',
      cascadeStage: stage,
      baselineRequired: true,
      quantumRole: 'classification-or-optimization-only',
      classicalTranslationDeclared: true,
      exitCriterion: QUANTUM_EXPERIMENT_DEFAULT.exitCriterion
    }
  };
}

export function validateQuantumExperimentResponse(raw) {
  let obj = raw;
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw); } catch { return { ok: false, reason: 'Resposta do backend não é JSON válido.' }; }
  }
  if (!obj || typeof obj !== 'object') return { ok: false, reason: 'Resposta do backend vazia.' };
  if (obj.schema !== 'tradutor-quantum-experimento-v1') {
    return { ok: false, reason: 'Resposta sem schema tradutor-quantum-experimento-v1. Não aceita como experimento.' };
  }
  if (obj.experimental !== true) return { ok: false, reason: 'Backend não declarou experimental=true. Não aceita.' };
  const backendType = clean(obj.backendType).toLowerCase();
  if (!['hardware', 'simulator'].includes(backendType)) {
    return { ok: false, reason: 'Backend precisa declarar backendType hardware ou simulator. Simulador é clássico e deve ser nomeado assim.' };
  }
  const translation = clean(obj.translation);
  if (!translation) return { ok: false, reason: 'Backend não devolveu tradução da amostra.' };
  const provider = clean(obj.provider);
  const processor = clean(obj.processor);
  const shots = Number(obj.shots);
  if (!provider || !processor || !Number.isFinite(shots) || shots <= 0) {
    return { ok: false, reason: 'Proveniência incompleta: provider, processor e shots positivos são obrigatórios.' };
  }
  const quantumRole = clean(obj.quantumRole);
  if (!['classification-only', 'optimization-only', 'sampling-only'].includes(quantumRole)) {
    return { ok: false, reason: 'Backend precisa declarar quantumRole classification-only, optimization-only ou sampling-only. Circuito nao traduz texto.' };
  }
  if (obj.classicalTranslationDeclared !== true) {
    return { ok: false, reason: 'Backend precisa declarar que a traducao da amostra e classica. Proveniencia de enfeite nao aceita.' };
  }
  const circuit = obj.circuit && typeof obj.circuit === 'object' ? obj.circuit : null;
  const qubits = Number(circuit?.qubits);
  const depth = Number(circuit?.depth);
  const measurementKey = clean(circuit?.measurementKey);
  if (!Number.isInteger(qubits) || qubits <= 0 || qubits > 64 || !Number.isInteger(depth) || depth <= 0 || !measurementKey) {
    return { ok: false, reason: 'Proveniencia incompleta: circuit.qubits, circuit.depth e circuit.measurementKey sao obrigatorios.' };
  }
  const counts = obj.counts && typeof obj.counts === 'object' && !Array.isArray(obj.counts) ? obj.counts : null;
  const countEntries = counts ? Object.entries(counts) : [];
  const countedShots = countEntries.reduce((sum, [, value]) => sum + Number(value), 0);
  if (!countEntries.length || countEntries.some(([key, value]) => !/^[01]+$/.test(key) || !Number.isInteger(Number(value)) || Number(value) < 0) || countedShots !== shots) {
    return { ok: false, reason: 'Contagens de medicao ausentes ou diferentes dos shots declarados. Nao aceita como experimento.' };
  }
  const programId = clean(obj.programId);
  const jobId = clean(obj.jobId);
  const resultId = clean(obj.resultId);
  if (backendType === 'hardware' && (!programId || !jobId || !resultId || !clean(obj.calibrationId) || !clean(obj.processorState))) {
    return { ok: false, reason: 'Hardware exige programId, jobId, resultId, calibrationId e processorState da Quantum Engine.' };
  }
  return {
    ok: true,
    translation,
    provenance: {
      backendType,
      provider,
      processor,
      shots,
      jobId: jobId || null,
      programId: programId || null,
      resultId: resultId || null,
      calibrationId: clean(obj.calibrationId) || null,
      processorState: clean(obj.processorState) || null,
      quantumRole,
      classicalTranslationDeclared: true,
      circuit: { qubits, depth, measurementKey },
      counts,
      usage: obj.usage ?? null,
      promise: 'nenhuma'
    }
  };
}

export async function runQuantumExperiment(input = {}, {
  fetchImpl = globalThis.fetch,
  signal
} = {}) {
  const plan = quantumExperimentPlan(input);
  if (!plan.allowed) return { ok: false, calls: 0, ...plan };
  assertEgressUrl({
    restricted: !!input.restricted,
    localOnly: !!input.localOnly
  }, plan.endpoint);
  if (typeof fetchImpl !== 'function') {
    return { ok: false, calls: 0, reason: 'Este navegador não oferece fetch para o experimento.' };
  }
  const callFetch = fetchImpl;
  const response = await callFetch(plan.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(plan.payload),
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer'
  });
  const text = await response.text();
  if (!response.ok) {
    return { ok: false, calls: 1, status: response.status, reason: `Backend quântico experimental respondeu HTTP ${response.status}. Nada foi aplicado à tradução.` };
  }
  const validated = validateQuantumExperimentResponse(text);
  return validated.ok
    ? { ...validated, calls: 1, estimate: plan.estimate }
    : { ok: false, calls: 1, reason: validated.reason };
}

export function mountQuantumExperiment(root = document.getElementById('quantum-ui')) {
  if (!root || root.dataset.montado) return null;
  root.dataset.montado = '1';
  root.innerHTML = `
    <p><b>Computador quântico (experimento)</b></p>
    <p class="nota">Desligado por padrão. Sem promessa de ganho, economia, velocidade ou qualidade. APIs de IA do fluxo normal são clássicas. Google Quantum Engine é acesso restrito, via Cirq em Python no seu backend; não cole credencial do Google aqui.</p>
    <label class="check"><input id="quantum-enabled" type="checkbox"> Ligar experimento quântico opcional</label>
    <p class="nota">Cascata obrigatória: base clássica → simulador nomeado → hardware aprovado só se vencer o critério declarado. Circuito não traduz; tradução da amostra é clássica declarada.</p>
    <label class="check"><input id="quantum-baseline" type="checkbox" disabled> Base clássica feita na mesma amostra</label>
    <label class="check"><input id="quantum-simulator" type="checkbox" disabled> Simulador feito e nomeado clássico</label>
    <label class="check"><input id="quantum-criterion" type="checkbox" disabled> Critério de saída atendido em todas as repetições</label>
    <label class="check"><input id="quantum-approved" type="checkbox" disabled> Acesso hardware aprovado (grupo, patrocinador, projeto e lista)</label>
    <label>Etapa <select id="quantum-stage" disabled><option value="simulador-nomeado">Simulador nomeado</option><option value="hardware-aprovado">Hardware aprovado</option></select></label>
    <label>Endpoint HTTPS do seu backend Cirq
      <input id="quantum-endpoint" type="url" inputmode="url" autocomplete="off" placeholder="https://seu-backend.example/quantum" disabled>
    </label>
    <label>Amostra curta de teste (máx. 500 caracteres; não cole livro nem texto restrito)
      <textarea id="quantum-text" maxlength="500" rows="3" style="width:100%;font-size:16px;padding:9px 12px;border:2px solid #2ea043;border-radius:10px;background:#0b1020;color:#e8f5e9" disabled></textarea>
    </label>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <label>Origem <input id="quantum-source" value="inglês" disabled></label>
      <label>Destino <input id="quantum-target" value="português brasileiro" disabled></label>
    </div>
    <button id="quantum-run" type="button" class="mini" disabled>Testar amostra no experimento</button>
    <p id="quantum-result" class="nota" aria-live="polite">Desligado. Nada é enviado.</p>
    <p class="nota">Documentação oficial: <a href="https://quantumai.google/cirq/google/concepts">Quantum Computing Service</a> · <a href="https://quantumai.google/cirq/google/access">acesso</a> · <a href="https://quantumai.google/cirq/google/engine">Quantum Engine API</a></p>`;
  const enabled = root.querySelector('#quantum-enabled');
  const fields = [...root.querySelectorAll('#quantum-endpoint,#quantum-text,#quantum-source,#quantum-target,#quantum-run,#quantum-baseline,#quantum-simulator,#quantum-criterion,#quantum-approved,#quantum-stage')];
  const result = root.querySelector('#quantum-result');
  enabled.addEventListener('change', () => {
    fields.forEach(field => { field.disabled = !enabled.checked; });
    result.textContent = enabled.checked
      ? 'Ligado só nesta tela. Ainda nada foi enviado; falta endpoint, amostra e confirmação.'
      : 'Desligado. Nada é enviado.';
  });
  root.querySelector('#quantum-run').addEventListener('click', async () => {
    const input = {
      enabled: enabled.checked,
      endpoint: root.querySelector('#quantum-endpoint').value,
      text: root.querySelector('#quantum-text').value,
      sourceLanguage: root.querySelector('#quantum-source').value,
      targetLanguage: root.querySelector('#quantum-target').value,
      confirmed: false,
      baselineDone: root.querySelector('#quantum-baseline').checked,
      simulatorDone: root.querySelector('#quantum-simulator').checked,
      criterionMet: root.querySelector('#quantum-criterion').checked,
      hardwareApproved: root.querySelector('#quantum-approved').checked,
      requestedStage: root.querySelector('#quantum-stage').value
    };
    const plan = quantumExperimentPlan(input);
    if (!plan.needsConfirmation) { result.textContent = plan.reason; return; }
    const ok = confirm(`Enviar só esta amostra curta ao seu backend?\n\n${plan.estimate}\n\nLivro, glossário e chave não vão.`);
    if (!ok) { result.textContent = 'Cancelado. Nada foi enviado.'; return; }
    result.textContent = 'Experimento rodando no seu backend…';
    try {
      const out = await runQuantumExperiment({ ...input, confirmed: true });
      result.textContent = out.ok
        ? `Resultado experimental (${out.provenance.backendType}, ${out.provenance.provider}, ${out.provenance.processor}, ${out.provenance.shots} shots): ${out.translation}`
        : out.reason;
    } catch (error) {
      result.textContent = `Experimento falhou sem aplicar nada à tradução: ${error?.message || error}`;
    }
  });
  return root;
}
