import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const images=['moema-sala','moema-ia','moema-arquivos','moema-linguas','moema-ritual','moema-estatisticas'];
assert.equal(images.length,6);
for(const i of images){assert.ok(existsSync(new URL(`assets/${i}.svg`,root)),i);assert.ok(statSync(new URL(`assets/${i}.svg`,root)).size>10000,i)}
const app=read('assets/app.js'),index=read('index.html'),stats=read('assets/estatisticas.js'),css=read('assets/app.css');
for(const src of [app,index,stats]){assert.doesNotMatch(src,/homem-cabra|Homem Cabra/);assert.match(src,/gerada por IA|AI-generated|AI生成|generada por IA|נוצרה בבינה/)}
assert.match(css,/moema-sala\.svg/);assert.match(stats,/moema-estatisticas\.svg/);
for(const name of ['Piaget','Vygotsky','Freud','Luria','Lenin','Stalin','Vladimir','Pablo Escobar','Kim Il-sung','Muse'])assert.match(app,new RegExp(name));
assert.match(app,/sem glorificar crime/);assert.match(app,/na ficção da visual novel, até o FSB/);assert.doesNotMatch(app,/baseado/i);
assert.ok(Buffer.byteLength(index)<2300,'abertura ~2KB');
console.log('moema.test.mjs OK — 6 imagens, ficção creditada, abertura',Buffer.byteLength(index),'bytes');
