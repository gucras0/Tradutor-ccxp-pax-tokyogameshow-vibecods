import test from 'node:test'; import assert from 'node:assert/strict';
import { renderStatusCardText } from '../assets/saidas.js';
import { nextStep } from '../assets/basico.js';
import { finalReadyDecision } from '../assets/gate.js';
import { readFileSync } from 'node:fs';
test('lógico + renderizado: export barrado nunca Pronto na UI',()=>{
 assert.doesNotMatch(nextStep({done:true}),/Pronto/);
 const outs=[{name:'x.pdf',data:new Uint8Array([1]),diagnostic:true,complete:false}];
 const decision=finalReadyDecision({outs,failures:['parte 1']});
 assert.equal(decision.ready,false);
 const rendered=renderStatusCardText({status:'Pronto — baixa aí embaixo.',ready:decision.ready,progress:99});
 assert.doesNotMatch(rendered,/Pronto/); assert.match(rendered,/Parcial|barrad/i);
 const ok=renderStatusCardText({status:'Pronto — baixa aí embaixo.',ready:true,progress:100});
 assert.match(ok,/Pronto/);
 const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
 assert.match(app,/renderStatusCardText\(/); assert.match(app,/status-card/);
});
