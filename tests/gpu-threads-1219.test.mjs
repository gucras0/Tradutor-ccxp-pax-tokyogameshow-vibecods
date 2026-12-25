import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const term = await import('../assets/terminal.js');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
// Prova honesta: adaptador obtido + workers pingando, sem fingir uso pelo motor
const linha = term.linhaProvaGpuThreads({ gpu: 'adapter-obtido', shaderF16: 1, device: 'obtido', nucleos: 8, workersOk: 8, workersTentados: 8, workerMs: 12, isolado: 0, sab: 0 });
assert.match(linha, /gpu=adapter-obtido/); assert.match(linha, /shaderF16=1/);
assert.match(linha, /workers=8\/8/); assert.match(linha, /nucleos=8/);
assert.match(linha, /motorUsaGpu=nao-provado-motor-nao-carregado/);
const sem = term.linhaProvaGpuThreads({ gpu: 'adapter-nulo', shaderF16: 0, device: 'nao-tentado', nucleos: 8, workersOk: 0, workersTentados: 8, workerMs: null, isolado: 0, sab: 0 });
assert.match(sem, /gpu=adapter-nulo/); assert.match(sem, /workers=0\/8/);
assert.doesNotMatch(sem, /\?/);
// fiacao: prova roda no inicio da rodada, com timeout, sem baixar nada
assert.match(basico, /provarGpuThreads\(\)/);
assert.match(basico, /requestAdapter/); assert.match(basico, /new Worker/);
assert.match(basico, /gpu-threads/);
console.log('gpu-threads-1219 ok');
// LLM aparece no log: quem trabalhou + runtime GPU/CPU + threads
const qt = term.logEvent('pt', 'quem-trabalhou', { quemTrabalhou: ['nllb-rascunho+qwen06-revisao trabalhou'], runtime: 'wllama-gguf-cpu', gpu: 'adapter-nulo', nucleos: 8, threadsMotor: 1 }, 0);
assert.match(qt, /LLM quem trabalhou: nllb-rascunho\+qwen06-revisao/);
assert.match(qt, /runtime=wllama-gguf-cpu/); assert.match(qt, /gpu=adapter-nulo/);
assert.match(qt, /threadsMotor=1/); assert.match(qt, /nucleos=8/);
assert.match(basico, /threadsMotor/);
console.log('quem-trabalhou-llm ok');
const tk = term.logEvent('pt','tokens-resumo',{tokensOnline:1200,tokensOffline:300,tokensOfflineEstimado:1,partesOnline:2,partesOffline:1,usageUnknown:1},0);
assert.match(tk,/tokens online=1200/); assert.match(tk,/tokens offline~300 \(estimativa chars\/4, sem fichinha\)/);
assert.match(tk,/usageUnknown=1/); assert.match(basico,/tokens-resumo/);
console.log('tokens-resumo ok');
