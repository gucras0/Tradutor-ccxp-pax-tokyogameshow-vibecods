import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const images=['moema-1-chegada','moema-2-sala','moema-3-cozinha','moema-4-quarto','moema-5-saida','moema-estatisticas'];
assert.equal(images.length,6);
for(const i of images){assert.ok(existsSync(new URL(`assets/${i}.svg`,root)),i);assert.ok(statSync(new URL(`assets/${i}.svg`,root)).size>10000,i)}
assert.equal(new Set(images.map(i=>readFileSync(new URL(`assets/${i}.svg`,root)).length)).size,6,'seis arquivos distintos, nada de recorte da mesma imagem');
const app=read('assets/app.js'),index=read('index.html'),stats=read('assets/estatisticas.js'),css=read('assets/app.css');
for(const src of [app,index,stats]){assert.doesNotMatch(src,/homem-cabra|Homem Cabra/);assert.match(src,/gerada por IA|AI-generated|AI生成|generada por IA|נוצרה בבינה/)}
assert.match(css,/moema-2-sala\.svg/);assert.match(stats,/moema-estatisticas\.svg/);assert.match(app,/moema-1-chegada/);assert.match(app,/moema-5-saida/);assert.match(app,/máscara chromakey verde entrega/);assert.match(stats,/hall do elevador/);assert.match(app,/moema-4-quarto/);
for(const name of ['Piaget','Vygotsky','Freud','Luria','Lenin','Stalin','Vladimir','Pablo Escobar','Kim Il-sung','Muse'])assert.match(app,new RegExp(name));
assert.match(app,/sem glorificar crime/);assert.match(app,/na ficção da visual novel, até o FSB/);assert.doesNotMatch(app,/baseado/i);
assert.ok(Buffer.byteLength(index)<2300,'abertura ~2KB');
console.log('moema.test.mjs OK — 6 imagens, ficção creditada, abertura',Buffer.byteLength(index),'bytes');
