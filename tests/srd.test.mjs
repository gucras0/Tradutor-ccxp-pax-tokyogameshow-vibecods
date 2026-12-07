import assert from 'node:assert';
import {SRD_CATALOG,srdSearchLinks,srdReferenceText} from '../assets/srd.js';
assert.ok(SRD_CATALOG.filter(e=>e.open).length>=6);
assert.ok(SRD_CATALOG.every(e=>e.url.startsWith('https://')&&e.license));
const sw=SRD_CATALOG.find(e=>e.id==='savage');
assert.equal(sw.open,false);assert.match(sw.license,/sem reproduzir/);
assert.equal(srdSearchLinks('Fate')[0].id,'fate');
assert.equal(srdSearchLinks('').length,SRD_CATALOG.length);
const ref=srdReferenceText({id:'dnd',text:'Armor Class\nHit Points'});
assert.match(ref.text,/CC BY 4\.0/);assert.match(ref.text,/abaixo do livro oficial/);assert.match(ref.text,/\[linha 2\] Hit Points/);
assert.throws(()=>srdReferenceText({id:'savage',text:'x'}),/não há SRD aberto/);
assert.throws(()=>srdReferenceText({id:'dnd',text:''}),/Cole o trecho/);
console.log('srd ok');
// antigos + todos abertos verificáveis
for(const id of ['dnd35','d20modern','pathfinder1','starfinder1','opend6','fudge','true20','gumshoe','dungeonworld','traveller','brp']){
 const e=SRD_CATALOG.find(x=>x.id===id);assert.ok(e&&e.open&&/OGL|CC BY|Open Game License/.test(e.license),id);
}
const m2=SRD_CATALOG.find(e=>e.id==='2d20');assert.equal(m2.open,false);assert.match(m2.license,/sem copiar como aberto/);
assert.equal(srdSearchLinks('OpenD6')[0].id,'opend6');
assert.equal(srdSearchLinks('3.5')[0].id,'dnd35');
assert.throws(()=>srdReferenceText({id:'2d20',text:'x'}),/não há SRD aberto/);
assert.match(srdReferenceText({id:'opend6',text:'Wild Die'}).text,/OGL 1\.0a/);
