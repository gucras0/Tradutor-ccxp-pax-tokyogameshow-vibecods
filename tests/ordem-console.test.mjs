// 1.1.71: console ordem REMOVIDO de vez (chegou truncado, reconstrucao
// nao fica; Qwen velocidade: sai quase inteiro, KISS). Sem link morto.
import {readFileSync,existsSync} from 'node:fs';import assert from 'node:assert';
assert(!existsSync('ordem.html'),'ordem.html removido');
for(const f of ['agpl.html','licenca.html','sw.js','index.html'])
  assert(!readFileSync(f,'utf8').includes('ordem.html'),f+' sem link morto');
console.log('ok ordem removido');
