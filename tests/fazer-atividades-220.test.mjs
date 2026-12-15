import assert from 'node:assert/strict';
import { qaTranslation, negationIssues } from '../assets/api.js';
import { completenessDecision } from '../assets/ocr-rota.js';
// Campo 15/12 06:32 v1.1.271: nota do tradutor com "sem" virou
// negação acrescentada, verifyFixOk=0 e tela "conferida" 100%.
const part={source:'Hello world. The blue door is open.',translation:"Maitei mundora. Pe okẽ hũ ha'e ojepe'a. [N. do T.: sem equivalente consagrado; explicação curta]"};
assert.deepEqual(negationIssues(part.source,part.translation,{targetLanguage:'guarani'}),[]);
assert.equal(qaTranslation(part,[],{targetLanguage:'guarani'}).ok,true);
// Negação real fora da nota continua acusando.
assert.equal(negationIssues('The door is open.','A porta não está aberta [N. do T.: sem equivalente]',{targetLanguage:'português'}).length,1);
// Tela não diz conferida/100 com verifyFix reprovado.
const c=completenessDecision({parts:[{translation:'x'}],totalParts:1,verifyFix:{ok:false,issues:['Negação pode ter sido acrescentada']}});
assert.equal(c.complete,false); assert.ok(c.pct<100); assert.match(c.message,/conferência|verifyFix/i);
console.log('fazer-atividades-220 ok');
