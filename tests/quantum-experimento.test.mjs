import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  QUANTUM_EXPERIMENT_DEFAULT,
  quantumExperimentPlan,
  validateQuantumExperimentResponse,
  runQuantumExperiment,
  quantumCascadeDecision
} from '../assets/quantum-experimento.js';

let calls = 0;
const fetchSpy = async () => {
  calls++;
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify({
      schema: 'tradutor-quantum-experimento-v1',
      experimental: true,
      backendType: 'simulator',
      provider: 'backend-da-pessoa',
      processor: 'cirq-simulator',
      shots: 1000,
      quantumRole: 'classification-only',
      classicalTranslationDeclared: true,
      circuit: { qubits: 4, depth: 6, measurementKey: 'result' },
      counts: { '0000': 620, '0001': 380 },
      translation: 'A porta azul está aberta.',
      usage: null
    })
  };
};

assert.equal(QUANTUM_EXPERIMENT_DEFAULT.enabled, false, 'nasce desligado');
assert.equal(QUANTUM_EXPERIMENT_DEFAULT.promise, 'nenhuma', 'sem promessa');

const off = await runQuantumExperiment({
  enabled: false,
  endpoint: 'https://example.com/quantum',
  text: 'The blue door is open.',
  sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro',
  confirmed: true
}, { fetchImpl: fetchSpy });
assert.equal(off.ok, false);
assert.equal(calls, 0, 'desligado não chama rede');

const restricted = await runQuantumExperiment({
  enabled: true,
  endpoint: 'https://example.com/quantum',
  text: 'segredo',
  sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro',
  restricted: true,
  baselineDone: true,
  confirmed: true
}, { fetchImpl: fetchSpy });
assert.equal(restricted.ok, false);
assert.equal(calls, 0, 'restrito não chama rede');

const noConfirm = quantumExperimentPlan({
  enabled: true,
  endpoint: 'https://example.com/quantum',
  text: 'The blue door is open.',
  sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro',
  baselineDone: true
});
assert.equal(noConfirm.needsConfirmation, true);
assert.match(noConfirm.estimate, /NÃO MEDIDOS/);
assert.match(noConfirm.estimate, /NÃO PROMETIDO/);

const tooLong = quantumExperimentPlan({
  enabled: true,
  endpoint: 'https://example.com/quantum',
  baselineDone: true,
  text: 'x'.repeat(501),
  sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro',
  confirmed: true
});
assert.equal(tooLong.allowed, false, 'livro/página inteira fora do experimento');

const credentialUrl = quantumExperimentPlan({
  enabled: true,
  baselineDone: true,
  endpoint: 'https://user:pass@example.com/quantum',
  text: 'hello',
  sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro',
  confirmed: true
});
assert.equal(credentialUrl.allowed, false, 'credencial na URL barrada');

const ok = await runQuantumExperiment({
  baselineDone: true,
  enabled: true,
  endpoint: 'https://example.com/quantum',
  text: 'The blue door is open.',
  sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro',
  confirmed: true
}, { fetchImpl: fetchSpy });
assert.equal(ok.ok, true);
assert.equal(calls, 1, 'ligado+confirmado chama uma vez');
assert.equal(ok.provenance.backendType, 'simulator');
assert.equal(ok.provenance.usage, null, 'usage ausente continua desconhecido, nunca zero');

assert.equal(validateQuantumExperimentResponse({
  schema: 'tradutor-quantum-experimento-v1',
  experimental: true,
  backendType: 'hardware',
  provider: 'x',
  processor: 'y',
  shots: 0,
  translation: 'oi'
}).ok, false, 'sem shots/proveniência não aceita');

assert.equal(quantumCascadeDecision({ enabled: true }).stage, 'base-classica');
assert.equal(quantumCascadeDecision({ enabled: true, baselineDone: true }).stage, 'simulador-nomeado');
assert.equal(quantumCascadeDecision({ enabled: true, baselineDone: true, simulatorDone: true }).stage, 'parar-criterio');
assert.equal(quantumCascadeDecision({ enabled: true, baselineDone: true, simulatorDone: true, criterionMet: true }).stage, 'hardware-sem-acesso');
assert.equal(quantumCascadeDecision({ enabled: true, baselineDone: true, simulatorDone: true, criterionMet: true, hardwareApproved: true }).stage, 'hardware-aprovado');

const hardwareSemCascata = await runQuantumExperiment({
  enabled: true, baselineDone: true, requestedStage: 'hardware-aprovado',
  endpoint: 'https://example.com/quantum', text: 'hello',
  sourceLanguage: 'inglês', targetLanguage: 'português brasileiro', confirmed: true
}, { fetchImpl: fetchSpy });
assert.equal(hardwareSemCascata.ok, false);
assert.equal(calls, 1, 'hardware sem cascata completa nao chama rede');

const baseResponse = {
  schema: 'tradutor-quantum-experimento-v1', experimental: true,
  backendType: 'simulator', provider: 'x', processor: 'y', shots: 10,
  quantumRole: 'classification-only', classicalTranslationDeclared: true,
  circuit: { qubits: 2, depth: 3, measurementKey: 'result' },
  counts: { '00': 6, '01': 4 }, translation: 'oi'
};
assert.equal(validateQuantumExperimentResponse(baseResponse).ok, true);
assert.equal(validateQuantumExperimentResponse({ ...baseResponse, quantumRole: 'translation' }).ok, false, 'circuito nao traduz');
assert.equal(validateQuantumExperimentResponse({ ...baseResponse, classicalTranslationDeclared: false }).ok, false, 'traducao classica precisa ser declarada');
assert.equal(validateQuantumExperimentResponse({ ...baseResponse, counts: { '00': 9 } }).ok, false, 'contagens precisam fechar shots');
assert.equal(validateQuantumExperimentResponse({ ...baseResponse, backendType: 'hardware' }).ok, false, 'hardware exige program/job/result/calibration/state');
assert.equal(validateQuantumExperimentResponse({
  ...baseResponse, backendType: 'hardware', programId: 'p', jobId: 'j', resultId: 'r',
  calibrationId: 'c', processorState: 'online'
}).ok, true);

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(index, /id="quantum-ui"/, 'UI opcional presente em Mais opções');
assert.match(readFileSync(new URL('../assets/basico.js', import.meta.url),'utf8'), /quantum-experimento\.js/, 'módulo preguiçoso ligado no basico');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(sw, /quantum-experimento/, 'SW conhece o módulo');
const ci = readFileSync(new URL('../ci-local.mjs', import.meta.url), 'utf8');
assert.match(ci, /quantum-experimento\.js/, 'egress do experimento declarado na trava de soberania');

console.log('quantum-experimento: cascata base-simulador-hardware, desligado/restrito sem rede, confirmação, proveniência completa e UI ok');
