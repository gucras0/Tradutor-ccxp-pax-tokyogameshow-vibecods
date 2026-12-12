import assert from 'node:assert/strict';
import { createTrailingSaver } from '../assets/basico.js';
import { readFile } from 'node:fs/promises';

// Erro do trailing saver precisa subir pra UI (onError), não sumir no catch.
const erros=[];let agora=0;const timers=[];
const saver=createTrailingSaver(async()=>{throw new Error('quota cheia');},{
 intervalMs:2000,now:()=>agora,
 schedule:(fn,ms)=>{timers.push(fn);return timers.length;},cancel:()=>{},
 onError:e=>erros.push(e.message),
});
await assert.rejects(saver.request(true),/quota cheia/,'1.1.193: request rejeita na falha');
assert.deepEqual(erros,['quota cheia'],'erro imediato surface');
// Trailing também surface, e a fila continua viva depois do erro.
agora=100;const p=saver.request();agora=2100;timers.splice(0).forEach(fn=>fn());await assert.rejects(p,/quota cheia/);
assert.deepEqual(erros,['quota cheia','quota cheia'],'erro trailing surface');
const src=await readFile(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.match(src,/onError:.*não salvou|onError:.*Não consegui guardar/s,'UI recebe onError do saver');
console.log('verde deepseek tradutor');
