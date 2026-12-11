// Q4/Q6 (auditoria 11/12/2026): idle longo no carregar do modelo
// local e aviso "baixando de novo" quando não há cache.
// Determinístico: worker falso, relógio falso, cliente falso.
import assert from 'node:assert/strict';
import { criarClienteModeloLocal, prepararTradutorLocal } from '../assets/modelo-local.js';
function relogio(){let t=0,id=0;const f=new Map();return{
 agendar:(fn,ms)=>{const k=++id;f.set(k,{fn,q:t+ms});return k;},
 cancelar:k=>f.delete(k),
 avancar:ms=>{t+=ms;for(const[k,v]of[...f])if(v.q<=t){f.delete(k);v.fn();}} };}
class Mudo{static ultimo;constructor(){Mudo.ultimo=this;}postMessage(){}terminate(){this.morto=true;}}
{const r=relogio();
 const c=criarClienteModeloLocal({WorkerImpl:Mudo,ociosoMs:1000,...r});
 const p=c.carregar({id:'smollm2-360m'});await Promise.resolve();await Promise.resolve();
 const esperado=assert.rejects(p,e=>e.name==='IdleTimeoutError');
 r.avancar(1000);
 assert.equal(Mudo.ultimo.morto,undefined,'teto do gerar não mata carregar');
 r.avancar(9000);
 await esperado;assert.equal(Mudo.ultimo.morto,true);}
// Q6: sem cache -> onStage avisa "baixando de novo"; com cache, diz cache
Object.defineProperty(globalThis, 'navigator', { configurable: true,
  value: { gpu: { requestAdapter: async () =>
    ({ features: new Set(['shader-f16']) }) } } });
for(const [tem,esperado] of [[false,/baixando de novo/],[true,/usando cache/]]){
 const etapas=[];
 const clienteFake={modeloCarregado:null,
   async temCache(){return tem;},
   async carregar(m){etapas.push('carregar');return m;}};
 await prepararTradutorLocal({localModelId:'smollm2-360m',localConfirmed:true,
   localClient:clienteFake,onStage:(fase)=>etapas.push(fase)});
 assert.ok(etapas.some(e=>esperado.test(e)),'etapas: '+etapas.join(' | '));}
console.log('modelo-local q1q6 1.1.183 ok');
