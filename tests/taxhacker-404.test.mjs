import test from 'node:test'; import assert from 'node:assert/strict';
import { makeItem, extractFinancialFields, archiveSearch } from '../assets/biblioteca.js';
test('recibo/nota: campos financeiros locais com incerteza nomeada',()=>{
 const f=extractFinancialFields('NOTA FISCAL\nData: 19/12/2026\nItem livro 1x R$ 50,00\nImposto R$ 5,00\nTOTAL R$ 55,00');
 assert.equal(f.tipo,'nota-fiscal'); assert.equal(f.data,'2026-12-19');
 assert.equal(f.total,55); assert.equal(f.moeda,'BRL'); assert.equal(f.imposto,5);
 assert.equal(f.confianca,'deterministica-local');
 const sem=extractFinancialFields('texto comum sem valor');
 assert.equal(sem.tipo,null); assert.equal(sem.total,null); assert.equal(sem.confianca,'sem-campo-financeiro');
});
test('item financeiro ganha tipo/tag e busca tipo:nota-fiscal',()=>{
 const a=makeItem({name:'recibo.pdf',text:'RECIBO 01/02/2026 TOTAL R$ 10,00'});
 assert.equal(a.docType,'recibo'); assert.ok(a.tags.includes('financeiro'));
 assert.equal(a.finance.total,10);
 assert.equal(archiveSearch([a],'tipo:recibo').length,1);
});
