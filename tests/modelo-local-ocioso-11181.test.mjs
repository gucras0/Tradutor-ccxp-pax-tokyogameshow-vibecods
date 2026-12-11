// Aula JS 11/12/2026 (D2): ociosidade no gerar local do Tradutor.
import assert from 'node:assert/strict';
import { criarClienteModeloLocal } from '../assets/modelo-local.js';
function relogio(){let t=0,id=0;const f=new Map();return{
 agendar:(fn,ms)=>{const k=++id;f.set(k,{fn,q:t+ms});return k;},
 cancelar:k=>f.delete(k),
 avancar:ms=>{t+=ms;for(const[k,v]of[...f])if(v.q<=t){f.delete(k);v.fn();}} };}
class W{static ultimo;constructor(){W.ultimo=this;}
 postMessage(m){if(m.tipo==='carregar')queueMicrotask(()=>this.onmessage({data:{id:m.id,tipo:'ok',texto:'ok'}}));}
 terminate(){this.morto=true;}}
const r=relogio();
const c=criarClienteModeloLocal({WorkerImpl:W,ociosoMs:30000,...r});
await c.carregar('smollm2-360m');
const p=c.gerar({prompt:'oi'});await Promise.resolve();await Promise.resolve();
const esperado=assert.rejects(p,e=>e.name==='IdleTimeoutError');
r.avancar(30000);await esperado;assert.equal(W.ultimo.morto,true);
console.log('modelo-local ocioso 1.1.183 ok');
