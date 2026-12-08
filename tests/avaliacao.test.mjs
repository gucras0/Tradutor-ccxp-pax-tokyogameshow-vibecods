import test from 'node:test';
import assert from 'node:assert/strict';
import {chrF,exactMatch,parseCases,evaluate,summarize,compareBaseline,makeBaseline,formatReport} from '../assets/avaliacao.js';

const ok={revisadoPor:'XX',revisadoEm:'2026-12-08'};
const C=[{id:'a',from:'gn',to:'pt',src:'s1',ref:'Como vai você?',...ok},
         {id:'b',from:'gn',to:'pt',src:'s2',ref:'Está bom',glossary:{s2:'bom'},...ok},
         {id:'c',from:'gn',to:'pt',src:'s3',ref:'Obrigado'}]; // rascunho

test('chrF: idêntico=1, vazio=0, parecido entre os dois, NFC/maiúscula irrelevantes', () => {
  assert.equal(chrF('Está bom','está bom'),1);
  assert.equal(chrF('','x'),0);
  assert.equal(chrF('',''),1);
  const near=chrF('Como vai voce','Como vai você?'),far=chrF('o rio secou','Como vai você?');
  assert.ok(near>0.7&&far<0.3,`${near} ${far}`);
  assert.equal(chrF('ẽ','ẽ'),1);
});
test('exactMatch ignora pontuação, caixa e NFC', () => {
  assert.equal(exactMatch('Como vai?','como vai'),1);
  assert.equal(exactMatch('a','b'),0);
});
test('parseCases: comentários, erros e id repetido', () => {
  const r=parseCases('// c\n{"id":"1","src":"a","ref":"b"}\n{"id":"1","src":"a","ref":"b"}\nlixo\n{"id":"2","src":"a"}');
  assert.equal(r.cases.length,2);
  assert.ok(r.errors.some(e=>e.includes('id repetido')));
  assert.ok(r.errors.some(e=>e.includes('JSON inválido')));
  assert.ok(r.errors.some(e=>e.includes('falta ref')));
  assert.equal(r.cases[0].from,'gn');
});
test('evaluate: rascunho fica de fora; erro vira nota 0 sem derrubar', async () => {
  const t=async src=>{if(src==='s1')throw new Error('caiu');return 'Está bom'};
  const r=await evaluate(C,t);
  assert.deepEqual(r.skipped,['c']);
  assert.equal(r.rows.length,2);
  assert.equal(r.rows[0].chrf,0); assert.equal(r.rows[0].error,'caiu');
  assert.equal(r.rows[1].chrf,1); assert.equal(r.summary.overall.failed,1);
  const d=await evaluate(C,async()=>'x',{includeDrafts:true});
  assert.equal(d.rows.length,3);
});
test('evaluate: glossário e Unicode entram na nota; timeout', async () => {
  const r=await evaluate(C,async src=>src==='s2'?'ótimo':'mãe');
  assert.equal(r.rows[1].glossaryOk,false);
  assert.deepEqual(r.rows[1].glossaryIssues,['s2']);
  assert.equal(r.rows[0].unicodeOk,false); // NFD
  const t=await evaluate([C[0]],()=>new Promise(()=>{}),{timeoutMs:20});
  assert.match(t.rows[0].error,/timeout/);
});
test('baseline: igual passa, queda e piora de glossário falham, conjunto mudado avisa', async () => {
  const good=async src=>src==='s1'?'Como vai você?':'Está bom bom';
  const base=makeBaseline(await evaluate(C,async src=>src==='s1'?'Como vai você?':'bom'));
  const same=compareBaseline(base,makeBaseline(await evaluate(C,async src=>src==='s1'?'Como vai você?':'bom')));
  assert.ok(same.ok);
  const worse=compareBaseline(base,makeBaseline(await evaluate(C,async()=>'zzz')));
  assert.equal(worse.ok,false);
  assert.ok(worse.problems.some(p=>p.includes('chrF caiu')));
  assert.ok(worse.problems.some(p=>p.includes('glossário piorou')));
  const other=compareBaseline(base,makeBaseline(await evaluate([C[0]],async()=>'Como vai você?')));
  assert.ok(other.notes.some(n=>n.includes('conjunto de casos mudou')));
  const tol=compareBaseline(base,makeBaseline(await evaluate(C,async src=>src==='s1'?'Como vai você':'bom')),{tolerance:0.05});
  assert.ok(tol.ok,tol.problems.join('|'));
});
test('formatReport mostra regressão', async () => {
  const b=makeBaseline(await evaluate(C,async src=>src==='s1'?'Como vai você?':'bom'));
  const cur=await evaluate(C,async()=>'zzz');
  const txt=formatReport(cur,compareBaseline(b,makeBaseline(cur)));
  assert.match(txt,/REGRESSÃO/); assert.match(txt,/rascunho/);
});

test('parseCases: linha exportada pelo formulário (from/to vazios, glossary {} ou texto)', () => {
  const l1='{"id":"t1","from":"gn","to":"pt","src":"Mba\'éichapa","ref":"Como vai","glossary":{},"revisadoPor":"T","revisadoEm":"2026-12-08"}';
  const l2='{"id":"t2","from":"","to":" ","src":"a","ref":"b","glossary":"termo = x","revisadoPor":"T"}';
  const r=parseCases(l1+'\n'+l2);
  assert.deepEqual(r.errors,[]);
  assert.equal(r.cases[1].from,'gn'); assert.equal(r.cases[1].to,'pt');
  assert.equal(r.cases[1].glossary,undefined); // texto solto não vira glossário de letras
  assert.deepEqual(r.cases[0].glossary,{});
});
