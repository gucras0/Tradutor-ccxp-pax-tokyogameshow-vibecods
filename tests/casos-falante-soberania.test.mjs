import assert from 'node:assert/strict';
import {makeCase,validateCases,toJsonl,parseJsonl,nextId,parseGlossaryLines} from '../assets/casos-falante.js';
import {egressDestination,assertEgressUrl} from '../assets/qualidade.js';
import {translateWithProvider} from '../assets/api.js';
import {synthesizeMp3} from '../assets/audiolivro.js';
// formulário: revisado exige falante + data; rascunho sai sem revisadoPor
const c=makeCase({id:'gn-001',from:'gn',to:'pt',src:"Mba'éichapa?",ref:'Como vai?',
  glossaryText:'iporã = bom',variante:'paraguaio',revisadoPor:'M. A.',revisadoEm:'2026-12-08'});
assert.equal(c.glossary['iporã'],'bom');
assert.equal(validateCases([c]).ok,true);
assert.equal(validateCases([makeCase({id:'x',src:'a',ref:'b',revisadoPor:'',revisadoEm:'2026-12-08'})]).ok,false);
const draft=makeCase({id:'gn-002',src:'Aguyje',ref:'Obrigado',reviewed:false});
assert.equal('revisadoPor' in draft,false);
assert.equal(validateCases([draft],{reviewed:false}).ok,true);
assert.equal(validateCases([c,c]).ok,false); // id repetido
assert.equal(nextId([c],'gn'),'gn-002');
assert.deepEqual(parseGlossaryLines('a = b\nsem igual').errors.length,1);
const round=parseJsonl('// comentário\n'+toJsonl([c,draft]));
assert.equal(round.cases.length,2);assert.equal(round.cases[0].revisadoPor,'M. A.');
assert.equal(round.cases[1].revisadoPor,undefined);
// soberania pelo endereço real: loopback local, LAN sai do aparelho
assert.equal(egressDestination('http://localhost:11434/v1'),'local');
assert.equal(egressDestination('http://127.0.0.1:1234/v1'),'local');
assert.equal(egressDestination('http://192.168.0.10:11434/v1'),'network');
assert.equal(egressDestination('assets/i18n/gn.json'),'local');
assert.throws(()=>assertEgressUrl({localOnly:true},'https://api.openai.com/v1'),/restrito/);
assert.equal(assertEgressUrl({localOnly:true},'http://localhost:11434/v1'),true);
// ponto único de saída: provedor online nem chama fetch se restrito
let calls=0;const fetchImpl=async()=>{calls++;return{ok:true,json:async()=>({choices:[{message:{content:'ok'}}]})}};
await assert.rejects(()=>translateWithProvider({provider:'chatgpt',apiKey:'sk-x',prompt:'segredo',localOnly:true,fetchImpl}),/restrito/);
assert.equal(calls,0);
await assert.rejects(()=>synthesizeMp3([{chunks:['segredo']}],{provider:'chatgpt',apiKey:'sk-x',localOnly:true,fetchImpl}),/restrito/);
assert.equal(calls,0);
console.log('casos-falante-soberania: ok');
