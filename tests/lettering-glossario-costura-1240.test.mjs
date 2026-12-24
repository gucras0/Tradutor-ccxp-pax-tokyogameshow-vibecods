import assert from 'node:assert/strict';
const m = await import('../assets/manga-page-pipeline.js');
// A lettering: fitting com piso, sem orfa, alinhamento por tipo
const fit = m.letteringFit('Nao vou deixar voce sozinho aqui nunca', {x0:0,y0:0,x1:120,y1:80}, {medir:(t,fs)=>t.length*fs*0.5, piso:10, teto:20, tipo:'fala'});
assert.equal(fit.cabe, true); assert.ok(fit.fontSize>=10); assert.equal(fit.alinhamento,'centro');
assert.ok(fit.linhas.every(l=>!/^[.,!?;:]/.test(l)));
const apertado = m.letteringFit('palavra '.repeat(40), {x0:0,y0:0,x1:60,y1:30}, {medir:(t,fs)=>t.length*fs*0.5, piso:12, teto:20});
assert.equal(apertado.cabe,false); assert.equal(apertado.needsReview,true);
// C glossario travado + cache inclui glossario/lettering
const g=[{origem:'Kiruko',destino:'Kiruko',politica:'preservar'},{origem:'天国',destino:'Paraiso',politica:'traduzir'}];
assert.equal(m.validarGlossarioTravado('Kiruko chegou ao Paraiso', g).ok, true);
assert.equal(m.validarGlossarioTravado('Quiruko chegou', g).needsReview, true);
assert.notEqual(m.chaveCachePagina({pagina:'a',prompt:'p',modelo:'m',glossario:'g1',lettering:'1'}),
  m.chaveCachePagina({pagina:'a',prompt:'p',modelo:'m',glossario:'g2',lettering:'1'}));
// B costura: continuacao sim, negativo mesmo falante nao
const regs=[{id_regiao:'r1',ordem:1,text:'Eu nao posso',translation:'Eu nao posso',falante:'a'},
 {id_regiao:'r2',ordem:2,text:'deixar voce',translation:'deixar voce aqui.',falante:'a'},
 {id_regiao:'r3',ordem:3,text:'Vamos.',translation:'Vamos agora.',falante:'a'},
 {id_regiao:'r4',ordem:4,text:'Certo.',translation:'Certo entao.',falante:'a'}];
const cost=m.detectarCosturas(regs);
assert.deepEqual(cost.map(c=>c.ids), [['r1','r2']]);
const red=m.redistribuirCostura('Eu nao posso deixar voce aqui agora', [{id_regiao:'r1',capacidade:20},{id_regiao:'r2',capacidade:20}]);
assert.equal(red.ok,true); assert.ok(red.partes.every(p=>p.texto.length>0));
// QC tipo: onomatopeia preservada aviso nao barra; fala residuo barra
const qc=m.qcPorTipo([{tipo:'onomatopeia',destino:'nota',sfxPolicy:'manter',residuo:true,legendaRodape:true},
 {tipo:'fala',destino:'balao'}]);
assert.equal(qc.pronto,true); assert.ok(qc.avisos.length>=1);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',residuo:true}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'onomatopeia',destino:'balao',residuo:true}]).pronto,false);
// Prova pixel ZIP: fora mascara igual =0, alterado barra
const antes=new Uint8Array([0,0,0,0, 9,9,9,9]), depois=new Uint8Array([0,0,0,0, 5,5,5,5]);
assert.equal(m.provaPixelPagina({antes,depois,largura:2,mascara:[{x0:1,y0:0,x1:2,y1:1}]}).foraMascaraAlterados,0);
const ruim=new Uint8Array([1,0,0,0, 5,5,5,5]);
assert.ok(m.provaPixelPagina({antes,depois:ruim,largura:2,mascara:[{x0:1,y0:0,x1:2,y1:1}]}).foraMascaraAlterados>0);
console.log('lettering-glossario-costura-1240 ok');
