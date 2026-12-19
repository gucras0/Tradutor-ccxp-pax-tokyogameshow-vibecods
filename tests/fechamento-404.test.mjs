import test from 'node:test'; import assert from 'node:assert/strict';
import { COMPLEMENTOS, hyMt2Decision } from '../assets/fechamento.js';
test('complementos leves mapeados, resto roadmap sem desviar',()=>{
 const by=id=>COMPLEMENTOS.find(x=>x.id===id);
 for(const id of ['pdfmathtranslate','fluentread','mangayomi-mihon','cicada-whisperlivekit','hy-mt2','conversao-leitor'])assert.equal(by(id).estado,'incorporado-leve',id);
 for(const id of ['opentoonz','wechaty','livliv','fabric','livecontainer','3d','deepcode','zword'])assert.equal(by(id).estado,'roadmap',id);
 assert.equal(by('mvt').estado,'referencia-seguranca');
});
test('Hy-MT2 440MB Apache-2.0 só opcional explícito, calor não medido',()=>{
 assert.equal(hyMt2Decision({}).baixar,false);
 const r=hyMt2Decision({optIn:true,ramGB:4});
 assert.equal(r.baixar,false); assert.match(r.motivo,/440 MB.*calor NÃO MEDIDO|calor NÃO MEDIDO/);
 assert.equal(r.licenca,'Apache-2.0');
});
test('colagem externa auditada: licenças e sem Ollama obrigatório',()=>{
 const by=id=>COMPLEMENTOS.find(x=>x.id===id);
 assert.equal(by('tolmach').licenca,'AGPL-3.0'); assert.equal(by('translatebooksllms').licenca,'AGPL-3.0');
 assert.equal(by('epub-translator').licenca,'MIT'); assert.equal(by('translate-book').licenca,'MIT');
 assert.ok(COMPLEMENTOS.filter(x=>['tolmach','translatebooksllms','epub-translator','translate-book'].includes(x.id)).every(x=>x.estado==='incorporado-leve'&&!/obrigat/.test(x.rota)||/sem Ollama obrigatório/.test(x.rota)));
});
