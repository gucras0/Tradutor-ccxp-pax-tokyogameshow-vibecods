import assert from 'node:assert/strict';
import {resumoDenominador} from '../assets/ledger-local.js';
// Denominador explícito: missing (iniciou sem desfecho) NUNCA é sucesso.
// 10 iniciaram, 3 completaram, 2 abandonaram, 1 recusou -> missing 4.
const r=resumoDenominador({'tarefa:iniciou':10,'tarefa:completou':3,'tarefa:abandonou':2,'tarefa:recusou':1});
assert.equal(r.iniciou,10); assert.equal(r.completou,3);
assert.equal(r.abandonou,2); assert.equal(r.recusou,1);
assert.equal(r.missing,4,'missing separado, nunca somado ao sucesso');
assert.equal(r.taxaSucesso,0.3,'sucesso só completou/iniciou; missing fica no denominador');
assert.equal(r.inconsistente,false);
// Sem iniciou: taxa é null (não 0%, não 100%), missing 0.
const v=resumoDenominador({});
assert.equal(v.taxaSucesso,null); assert.equal(v.missing,0);
// Desfecho maior que iniciou = inconsistência visível, missing nunca negativo.
const i=resumoDenominador({'tarefa:iniciou':2,'tarefa:completou':3});
assert.equal(i.missing,0); assert.equal(i.inconsistente,true);
// Intent sem outcome = missing de chamada, separado de outcome ok/erro/429.
const c=resumoDenominador({intent:5,'outcome:ok':2,'outcome:429':1,'outcome:erro':1});
assert.equal(c.intent,5); assert.equal(c.outcome,4); assert.equal(c.missingOutcome,1);
// Contador lixo/negativo não vira número inventado.
assert.equal(resumoDenominador({'tarefa:iniciou':-3,'tarefa:completou':'x'}).iniciou,0);
console.log('denominador-missing ok');
