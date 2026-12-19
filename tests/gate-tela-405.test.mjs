import test from 'node:test'; import assert from 'node:assert/strict';
import { gateScreen } from '../assets/saidas.js';
import { finalReadyDecision } from '../assets/gate.js';
import { readFileSync } from 'node:fs';
const barrado=finalReadyDecision({outs:[{name:'x.pdf',data:new Uint8Array([1]),diagnostic:true,complete:false}],failures:['p1']});
test('lógico: gate negativo',()=>assert.equal(barrado.ready,false));
test('#etapa: 100% não basta para Pronto',()=>{
 const s=gateScreen({stage:'Pronto! Ready! Listo!',detail:'PDF validado',pct:100,ready:barrado.ready});
 assert.doesNotMatch(s.etapa,/Pronto|Ready|Listo/); assert.equal(s.barra,99);
});
test('#detalhe: sem PDF validado com entrega barrada',()=>{
 const s=gateScreen({stage:'Gerando PDF…',detail:'PDF validado e pronto',pct:100,ready:false});
 assert.doesNotMatch(s.detalhe,/validado|pronto/i);
});
test('cartão visível: sem estado pronto com gate negativo; com ready mostra',()=>{
 const s=gateScreen({stage:'Pronto!',detail:'',pct:100,ready:false});
 assert.equal(s.prontoVisual,false);
 const ok=gateScreen({stage:'Pronto!',detail:'PDF validado',pct:100,ready:true});
 assert.equal(ok.prontoVisual,true); assert.match(ok.etapa,/Pronto/); assert.equal(ok.barra,100);
 const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
 assert.match(basico,/gateScreen\(/); assert.match(basico,/finalReadyDecision/);
 assert.match(basico,/KEYS_STORAGE = 'tradutor-chaves-salvas'/);
});
