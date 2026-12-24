import assert from 'node:assert';
const m = await import('../assets/manga-page-pipeline.js');
const regs=[{id_regiao:'p012-b1',bbox:{x0:0,y0:0,x1:100,y1:50}},{id_regiao:'p012-b2',bbox:{x0:0,y0:60,x1:100,y1:110}}];
// firewall valores: kind/status fora allowlist nao passa
assert.equal(m.validarContratoQwen({id_regiao:'p012-b1',kind:'inventado'},regs).aceito,false);
assert.equal(m.validarContratoQwen({id_regiao:'p012-b1',status:'pronto'},regs).aceito,false);
assert.equal(m.validarContratoQwen({id_regiao:'p012-b1',kind:'dialogue',status:'ok',confidence:2},regs).aceito,false);
assert.equal(m.validarContratoQwen({id_regiao:'p012-b1',kind:'dialogue',status:'ok',confidence:0.9},regs).aceito,true);
// QC cobertura 72/204 barra Pronto, 204/204 sem motivo libera
assert.equal(m.qcPaginaPronto({foraMascaraAlterados:0,cobertas:72,total:204}).pronto,false);
assert(m.qcPaginaPronto({foraMascaraAlterados:0,cobertas:72,total:204}).motivos.includes('qc-cobertura'));
assert.equal(m.qcPaginaPronto({foraMascaraAlterados:0,cobertas:204,total:204}).pronto,true);
// ID estavel geometria: reordenar nao muda, pagina muda
const a=m.idRegiaoEstavel(12,{x0:10.4,y0:20,x1:110,y1:70});
assert.equal(a,m.idRegiaoEstavel(12,{x0:10,y0:20,x1:110,y1:70}));
assert.notEqual(a,m.idRegiaoEstavel(13,{x0:10,y0:20,x1:110,y1:70}));
// freeze hash texto
const h=m.hashTextoFreeze('ola');assert.equal(m.conferirFreeze(h,'ola'),true);assert.equal(m.conferirFreeze(h,'outro'),false);
// SFX sem decisao needs_review, com politica registrada
assert.equal(m.resolverSfx({id_regiao:'s1'},{}).needsReview,true);
assert.equal(m.resolverSfx({id_regiao:'s1'},{s1:'anotar'}).sfxPolicy,'anotar');
assert.equal(m.resolverSfx({id_regiao:'s1'},{s1:'sumir'}).needsReview,true);
// trace cadeia + null honesto
assert.deepEqual(m.verificarTraceRegiao({trace:{deteccao:1,pageplan:1,decisao:1,render:1}}).missing,['qwen']);
const tr=m.verificarTraceRegiao({trace:{deteccao:1,pageplan:1,qwen:{state:'needs_review'},decisao:1,render:1}});
assert.deepEqual(tr.missing,[]);assert.equal(tr.temperatura,null);assert.equal(tr.shaModelo,null);
// autoridade: IA nao fecha ticket nem libera Pronto
assert.equal(m.autoridadeDecisao('ia','fechar-ticket').permitido,false);
assert.equal(m.autoridadeDecisao('ia','sugerir').permitido,true);
assert.equal(m.autoridadeDecisao('gustavo','fechar-ticket').permitido,true);
console.log('externa-14niveis-1238 ok');
