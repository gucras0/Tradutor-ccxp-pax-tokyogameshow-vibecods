import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NLLB_CONFIG, planoNllbArm, maxCharsNllbArm, splitNeuralChunks } from '../assets/local-ia.js';
const g15=planoNllbArm({userAgent:'Mozilla Android 14 aarch64',deviceMemoryGB:4,cores:8});
assert.deepEqual({device:g15.device,dtype:g15.dtype,threads:g15.threads,arm:g15.arm,fraco:g15.fraco,maxChars:g15.maxChars},
 {device:'wasm',dtype:'q8',threads:1,arm:true,fraco:true,maxChars:280});
assert.equal(g15.temperatura,null); assert.equal(g15.gpuUtil,null);
assert.equal(maxCharsNllbArm(g15),280);
// Android sozinho nao prova ARM; fraco continua 1 fio/trecho curto.
const androidX86=planoNllbArm({userAgent:'Mozilla Android x86_64',deviceMemoryGB:8,cores:8});
assert.equal(androidX86.arm,false); assert.equal(androidX86.fraco,true); assert.equal(androidX86.threads,1);
// Desktop ARM nao sobe para 2 fios sem prova de calor/velocidade.
const desktop=planoNllbArm({userAgent:'Macintosh Apple Silicon arm64',deviceMemoryGB:8,cores:16});
assert.equal(desktop.arm,true); assert.equal(desktop.fraco,false); assert.equal(desktop.threads,1); assert.equal(desktop.maxChars,420);
assert.deepEqual(NLLB_CONFIG,{device:'wasm',dtype:'q8',threads:1});
const texto=Array.from({length:30},(_,i)=>`Frase numero ${i} com palavras suficientes para encher o trecho.`).join(' ');
assert.ok(splitNeuralChunks(texto,g15.maxChars).filter(c=>c.translate).every(c=>c.text.length<=280));
const local=readFileSync(new URL('../assets/local-ia.js',import.meta.url),'utf8');
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
const cascata=readFileSync(new URL('../assets/nllb-qwen-cascata.js',import.meta.url),'utf8');
assert.match(local,/planoNllbArm\(\{userAgent:nav\?\.userAgent/,'loadNllb usa plano real');
assert.match(local,/primeiroMs/,'mede primeira chamada real, sem warm-up extra');
assert.match(local,/segundoMs/,'mede segunda chamada real');
assert.match(local,/storage\?\.persist/,'persistencia best-effort apos carregar');
assert.match(basico,/splitNeuralChunks\(part\.source,maxCharsNllb\)/,'rota basica usa trecho do plano');
assert.match(cascata,/splitNeuralChunks\(part\.source,maxCharsNllb\)/,'cascata usa trecho do plano');
assert.match(cascata,/descargaNllb\?\.confirmado===false/,'Qwen nao sobe sem descarregar confirmado');
console.log('nllb-arm-1357 ok');
