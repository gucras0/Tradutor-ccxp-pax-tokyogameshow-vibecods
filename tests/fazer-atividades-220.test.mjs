import assert from 'node:assert/strict';
import { qaTranslation, negationIssues } from '../assets/api.js';
import { completenessDecision } from '../assets/ocr-rota.js';
// Campo 15/12 06:32 v1.1.271: nota do tradutor com "sem" virou
// negação acrescentada, verifyFixOk=0 e tela "conferida" 100%.
// Fixture válida nas regras atuais: azul em guarani é hovy (hũ é
// preto) e a nota é específica — a nota placeholder genérica
// "[N. do T.: sem equivalente consagrado; explicação curta]" reprova
// desde a LIC-280, e continua reprovando no controle negativo abaixo.
const part={source:'Hello world. The blue door is open.',translation:"Maitei mundora. Pe okẽ hovy ha'e ojepe'a. [N. do T.: termo sem uso corrente nesta região; porta azul]"};
assert.deepEqual(negationIssues(part.source,part.translation,{targetLanguage:'guarani'}),[]);
assert.equal(qaTranslation(part,[],{targetLanguage:'guarani'}).ok,true);
// Controle negativo: cor trocada (blue→hũ/preto) e nota placeholder
// genérica seguem reprovando — o conserto não afrouxa o QA.
const bad={...part,translation:"Maitei mundora. Pe okẽ hũ ha'e ojepe'a. [N. do T.: sem equivalente consagrado; explicação curta]"};
const badQa=qaTranslation(bad,[],{targetLanguage:'guarani'});
assert.equal(badQa.ok,false);
assert.ok(badQa.issues.some(i=>/cor trocada/.test(i)),'blue→hũ continua acusado');
assert.ok(badQa.issues.some(i=>/placeholder sem equivalente/.test(i)),'nota placeholder continua acusada');
// Negação real fora da nota continua acusando.
assert.equal(negationIssues('The door is open.','A porta não está aberta [N. do T.: sem equivalente]',{targetLanguage:'português'}).length,1);
// Tela não diz conferida/100 com verifyFix reprovado.
const c=completenessDecision({parts:[{translation:'x'}],totalParts:1,verifyFix:{ok:false,issues:['Negação pode ter sido acrescentada']}});
assert.equal(c.complete,false); assert.ok(c.pct<100); assert.match(c.message,/conferência|verifyFix/i);
console.log('fazer-atividades-220 ok');
