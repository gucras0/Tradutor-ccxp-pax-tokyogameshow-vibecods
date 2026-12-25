import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fitMangaSpeechExactAnchor } from '../assets/manga.js';
// Patch externo caixa-fala: fonte gigante nao vence caixa expandida;
// ancora exata com fonte legivel vence (menos fora do balao).
const measure=(t,s)=>t.length*s*0.55;
const box={x:250,y:300,width:120,height:100};
const r=fitMangaSpeechExactAnchor(box,'Eu não consigo acreditar nisso',626,900,[],measure,{anchor:box});
assert.ok(r); assert.equal(r.box.width,120,'nao alarga caixa so p/ fonte maior');
assert.ok(r.layout.size>=14,'fonte legivel');
assert.ok(r.textRect.x>=box.x-2 && r.textRect.x+r.textRect.width<=box.x+box.width+2,'texto na ancora');
const manga=fs.readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(manga,/Math\.min\(layout\.size, 14\) \* 10 - Math\.abs\(wf - 1\) \* 60/);
console.log('patch caixa fala ok');
