import assert from 'node:assert';
import * as m from '../assets/manga-page-pipeline.js';
// A: medicao NaN/infinita nunca cabe (fonte nao medida nao aprova)
const caixa={x0:0,y0:0,x1:200,y1:80};
assert.equal(m.letteringFit('Oi tudo',{...caixa},{medir:()=>NaN}).cabe,false);
assert.equal(m.letteringFit('Oi tudo',{...caixa},{medir:()=>Infinity}).cabe,false);
assert.equal(m.letteringFit('Oi tudo',{...caixa},{}).cabe,true);
// B/QC: contagens e falso-negativo aninhados barram Pronto
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{falsoNegativo:true}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{residuo:5}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{vazio:2}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{residuo:0,vazio:0,falsoNegativo:false}}]).pronto,true);
// QC pixel: rabo parcial nao comparavel nunca ok; comparavel segue
assert.equal(m.provaPixelPagina({antes:[0,0,0,0,9],depois:[0,0,0,0,1],largura:2,canais:1,mascara:[]}).ok,false);
assert.equal(m.provaPixelPagina({antes:[0,0,0,0],depois:[0,0,0,0],largura:2,canais:1,mascara:[]}).ok,true);
console.log('swarm14c abc qc ok');
