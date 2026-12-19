import test from 'node:test'; import assert from 'node:assert/strict';
import { previewModel } from '../assets/link-manga.js';
import { readFileSync } from 'node:fs';
test('prévia antes baixar: arquivo, páginas, capítulos, escolha',()=>{
 const p=previewModel({title:'Série X',images:Array.from({length:30},(_,i)=>'https://a/'+i+'.jpg'),chapters:[{url:'https://a/c1',label:'Capítulo 1'}]});
 assert.equal(p.titulo,'Série X'); assert.equal(p.paginas,30); assert.equal(p.capitulos,1);
 assert.equal(p.miniaturas.length,12); assert.equal(p.restantes,18);
 assert.deepEqual(p.opcoes,['baixar-cbz','usar-para-traduzir','nao-baixar']);
});
test('UI mostra prévia e não baixar, download só no toque',()=>{
 const s=readFileSync(new URL('../assets/link-manga.js',import.meta.url),'utf8');
 assert.match(s,/link-manga-previa/); assert.match(s,/Não baixar/); assert.match(s,/loading='lazy'|loading="lazy"/);
});
test('modos webtoon e balão Google/IA referência IsManga',()=>{
 const p=previewModel({images:['https://a/1.jpg']});
 assert.deepEqual(p.modos,['pagina','webtoon-vertical','balao-google','balao-ia']);
 const s=readFileSync(new URL('../assets/link-manga.js',import.meta.url),'utf8');
 assert.match(s,/webtoon-vertical/); assert.match(s,/balão.*Google|Google.*balão/i);
});
