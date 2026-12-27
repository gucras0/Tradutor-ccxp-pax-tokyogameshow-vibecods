import assert from 'node:assert';
import * as m from '../assets/manga-page-pipeline.js';
const medir=(t,fs)=>t.length*fs*0.5;
// A: altura de linha medida maior nao pode caber cortando
const caixa={x0:0,y0:0,x1:200,y1:38};
assert.equal(m.letteringFit('Oi\ntudo',{...caixa},{medir,teto:20,piso:10}).cabe,true);
assert.equal(m.letteringFit('Oi\ntudo',{...caixa},{medir,teto:20,piso:18,linhaAltura:1.5}).cabe,false);
// B: QC aninhado vazio/residuo e pixel fora nunca pronto; textoFinal vazio idem
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{vazio:true}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{residuo:true}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{provaPixel:{foraMascaraAlterados:3}}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',textoFinal:' '}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{provaPixel:{foraMascaraAlterados:0}}}]).pronto,true);
// C: alvo latino substring nao satisfaz termo travado; japones segue
assert.equal(m.validarTermosTravados({text:'Kiruko chegou',translation:'Kirukolandia chegou'},[{termo:'Kiruko',alvo:'Kiruko'}]).ok,false);
assert.equal(m.validarTermosTravados({text:'キルコ',translation:'Kiruko'},[{termo:'キルコ',alvo:'Kiruko'}]).ok,true);
console.log('swarm14b abc ok');
