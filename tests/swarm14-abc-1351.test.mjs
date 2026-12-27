import assert from 'node:assert';
import * as m from '../assets/manga-page-pipeline.js';
const medir=(t,fs)=>t.length*fs*0.5;
// A lettering: vazio nao cabe; quebra explicita preservada
assert.equal(m.letteringFit('  ',{x0:0,y0:0,x1:120,y1:80},{medir}).cabe,false);
const q=m.letteringFit('Oi\ntudo bem aqui',{x0:0,y0:0,x1:200,y1:120},{medir,teto:20});
assert.equal(q.cabe,true); assert.equal(q.linhas[0],'Oi');
// C glossario: origem no destino nao satisfaz preservar; substring nao conta
const g=[{origem:'Kiruko',destino:'Kiruko',politica:'preservar'},{destino:'x',proibido:'Paraiso'}];
assert.equal(m.validarGlossarioTravado('Kirukolandia chegou',g).ok,false);
assert.equal(m.validarGlossarioTravado('Kiruko chegou',g).ok,true);
assert.equal(m.validarGlossarioTravado('Kiruko no Paraisopolis',g).ok,true);
// B QC: balao pintado vazio/corte/fora nao e pronto
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:' '}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',corte:true}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',fora:true}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi'}]).pronto,true);
// B prova pixel canais explicitos cinza
const a=new Uint8Array([10,20,30,40]), b=new Uint8Array([10,99,30,40]);
assert.equal(m.provaPixelPagina({antes:a,depois:b,largura:2,canais:1,mascara:[{x0:1,y0:0,x1:2,y1:1}]}).foraMascaraAlterados,0);
console.log('swarm14 abc ok');
