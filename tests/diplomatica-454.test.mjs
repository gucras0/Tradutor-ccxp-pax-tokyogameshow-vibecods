// v454 camada diplomatica Austen: prova por balao na auditoria.
// Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { camadaDiplomatica } from '../assets/manga.js';
let ok=0; const t=(n,f)=>{f();ok++;console.log('ok',n)};
const bubbles=[
 {page:1,localIndex:1,bbox:{x0:0,y0:0,x1:100,y1:50},type:'fala',text:'行くぞ',translation:'Vamos!',source:'visao-ia'},
 {page:1,localIndex:2,bbox:{x0:0,y0:60,x1:100,y1:110},type:'fala',text:'待て',translation:'',untranslated:true,vision:true},
 {page:2,localIndex:1,bbox:{x0:0,y0:0,x1:80,y1:40},type:'onomatopeia',text:'ドン',translation:'ドン',redraw:'preserve',segundaLeitura:true,source:'visao-segunda-leitura'},
];
t('registro por balao com original/traducao/caixa/quem',()=>{
 const c=camadaDiplomatica(bubbles);
 assert.equal(c.total,3);
 assert.equal(c.registros[0].textoOriginal,'行くぞ');
 assert.equal(c.registros[0].quemTrabalhou,'visao-ia');
 assert.deepEqual(c.registros[0].marcas,[]);
});
t('marcas de duvida nomeadas, nada some',()=>{
 const c=camadaDiplomatica(bubbles);
 assert.ok(c.registros[1].marcas.includes('sem-traducao'));
 assert.ok(c.registros[2].marcas.includes('residuo-cjk-na-traducao'));
 assert.ok(c.registros[2].marcas.includes('preservado-na-arte'));
 assert.equal(c.semTraducao,1); assert.equal(c.comMarca,2);
});
t('auditoria manga.js liga camadaDiplomatica',()=>{
 const s=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
 assert.match(s,/camadaDiplomatica: camadaDiplomatica\(all, \{ targetLanguage \}\)/);
});
t('vazio nao inventa',()=>{assert.equal(camadaDiplomatica([]).total,0)});
console.log(`diplomatica-454 ${ok}/4`);
