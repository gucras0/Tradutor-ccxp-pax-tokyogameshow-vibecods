import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeText,segmentId,applyMemory} from '../assets/memoria.js';
import {containsTerm} from '../assets/api.js';
import {alignPair} from '../assets/pares.js';
test('grafia NFC/NFD e apóstrofo casam na memória',()=>{
 assert.equal(normalizeText('Xe po’a'),normalizeText("xe po'a"));
 assert.equal(segmentId('Ĝeštug šà','sux'),segmentId('Ĝeštug šà'.normalize('NFD'),'sux'));
 assert.equal(segmentId('Îebybo ỹ','tup'),segmentId('Îebybo ỹ'.normalize('NFD'),'tup'));
});
test('termo tupi/sumério acha no texto NFD',()=>{
 assert.ok(containsTerm('Kuatia obá oúba'.normalize('NFD'),'obá'));
 assert.ok(containsTerm('É-dub-ba-a ĝeštug'.normalize('NFD'),'ĝeštug'));
 assert.ok(containsTerm("che po'a","po’a"));
});
test('par bilíngue vira memória reutilizável',()=>{
 const segs=alignPair('Hello world.\n\nWild Die rolls.','Olá mundo.\n\nDado Selvagem rola.','pt');
 const project={parts:[{source:'Hello world.',translation:''}]};
 assert.equal(applyMemory(project,segs,'pt'),1);
 assert.equal(project.parts[0].translation,'Olá mundo.');
});
