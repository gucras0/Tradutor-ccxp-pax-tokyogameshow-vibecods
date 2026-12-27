import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { snapshotHeapJs, liberarPaginaVisual, resumoCheckpointMemoria } from '../assets/manga-page-pipeline.js';
// Externa memoria JS: heap nao e RAM; invalido nao vira numero;
// liberar conta so sucesso e nao retem texto/bbox no resumo.
assert.deepEqual(snapshotHeapJs(null), {disponivel:false,usedMB:null,totalMB:null,limitMB:null,estado:'heap-nao-medido',temperatura:null,gpuUtil:null});
for(const m of [{usedJSHeapSize:-1,totalJSHeapSize:2,jsHeapSizeLimit:3},{usedJSHeapSize:NaN,totalJSHeapSize:2,jsHeapSizeLimit:3},{usedJSHeapSize:'x',totalJSHeapSize:2,jsHeapSizeLimit:3}])
 assert.equal(snapshotHeapJs(m).disponivel,false);
const heap=snapshotHeapJs({usedJSHeapSize:10485760,totalJSHeapSize:20971520,jsHeapSizeLimit:104857600});
assert.deepEqual([heap.usedMB,heap.totalMB,heap.limitMB,heap.estado,heap.temperatura,heap.gpuUtil],[10,20,100,'heap-js-medido-nao-ram-total',null,null]);
let fechados=0; const pagina={originalBitmap:{close(){fechados++}},processadaBitmap:{close(){throw new Error('x')}},canvas:{width:10,height:20},imageData:{data:[1]},objectUrls:['blob:x']};
const lib=liberarPaginaVisual(pagina,{revokeObjectURL(){fechados++}});
assert.equal(fechados,2); assert.equal(lib.liberadas,4); assert.equal(lib.erros,1);
assert.deepEqual([pagina.originalBitmap,pagina.processadaBitmap,pagina.canvas,pagina.imageData,pagina.objectUrls],[null,null,null,null,[]]);
const resumo=resumoCheckpointMemoria([{id_regiao:'a',tipo:'fala',translation:'segredo',bbox:{x:1},maskRects:[1],needsReview:true},{id:'b',kind:'SFX',translation:'',text:'fonte'}]);
assert.deepEqual(resumo,[{id:'a',tipo:'fala',temTraducao:true,needsReview:true},{id:'b',tipo:'SFX',temTraducao:false,needsReview:false}]);
assert.ok(!JSON.stringify(resumo).includes('segredo'));
const manga=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(manga,/finally \{ bitmap\.close\?\.\(\); \}/,'pageCanvas fecha bitmap em erro');
assert.match(manga,/snapshotHeapJs\(\)/,'heap antes/depois ligado');
assert.match(manga,/liberarPaginaVisual\(page\)/,'liberacao por pagina ligada');
assert.match(manga,/MEMORIA_JS pagina=/,'log honesto por pagina');
console.log('memoria-js-1359 ok');
