import assert from 'node:assert';
import * as m from '../assets/manga-page-pipeline.js';
// A: medicao negativa / linhaAltura invalida nunca cabe (metrica falsa nao aprova)
const caixa={x0:0,y0:0,x1:200,y1:80};
assert.equal(m.letteringFit('Oi tudo',{...caixa},{medir:()=>-5}).cabe,false);
assert.equal(m.letteringFit('Oi tudo',{...caixa},{linhaAltura:0}).cabe,false);
assert.equal(m.letteringFit('Oi tudo',{...caixa},{linhaAltura:-1}).cabe,false);
assert.equal(m.letteringFit('Oi tudo',{...caixa},{}).cabe,true);
// B/QC: contagens numericas de corte/fora/falso-negativo barram Pronto
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{corte:2}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{fora:3}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{falsoNegativo:1}}]).pronto,false);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao',translation:'Oi',qc:{corte:0,fora:0,falsoNegativo:0}}]).pronto,true);
// QC pixel: largura invalida nao e comparavel, nunca ok
assert.equal(m.provaPixelPagina({antes:[0,0],depois:[9,9],largura:-1,canais:1,mascara:[]}).ok,false);
assert.equal(m.provaPixelPagina({antes:[0,0,0],depois:[9,9,9],largura:1.5,canais:1,mascara:[]}).ok,false);
assert.equal(m.provaPixelPagina({antes:[0,0],depois:[0,0],largura:2,canais:1,mascara:[]}).ok,true);
console.log('swarm14d abc qc ok');
