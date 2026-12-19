import test from 'node:test'; import assert from 'node:assert/strict';
import { makeItem, archiveSearch, suggestTags, exportLibrary, parseLibraryImport } from '../assets/biblioteca.js';

test('item ganha etiquetas/tipo/correspondente e OCR buscável nomeado',()=>{
 const a=makeItem({name:'ata-haloperidol-2025.pdf',type:'application/pdf',text:'Haloperidol decanoato ata de registro de preços. Haloperidol ampola.'});
 assert.ok(a.tags.includes('pdf')); assert.ok(a.tags.includes('haloperidol'));
 assert.equal(a.docType,'documento'); assert.equal(a.ocrSearchable,true);
 assert.equal(a.archive.estado,'buscavel');
 const vazio=makeItem({name:'scan.pdf',type:'application/pdf',text:'  '});
 assert.equal(vazio.ocrSearchable,false); assert.equal(vazio.archive.estado,'sem-texto-ocr');
});
test('busca arquivo ranqueia, filtra tag:/tipo:/de: e destaca trecho',()=>{
 const a=makeItem({name:'ata.pdf',text:'haloperidol haloperidol contrato',tags:['saude'],docType:'ata',correspondent:'Prefeitura'});
 const b=makeItem({name:'livro.pdf',text:'haloperidol uma vez',tags:['rpg'],docType:'livro',correspondent:'Editora'});
 const r=archiveSearch([b,a],'haloperidol');
 assert.equal(r[0].item.id,a.id); assert.ok(r[0].score>r[1].score);
 assert.match(r[0].snippet,/\[haloperidol\]/i);
 assert.deepEqual(archiveSearch([a,b],'tag:saude haloperidol').map(x=>x.item.id),[a.id]);
 assert.deepEqual(archiveSearch([a,b],'tipo:livro').map(x=>x.item.id),[b.id]);
 assert.deepEqual(archiveSearch([a,b],'de:prefeitura').map(x=>x.item.id),[a.id]);
});
test('guardado antigo sem etiquetas continua e export/import preserva metadados',()=>{
 const old={name:'velho.txt',text:'glossário antigo',addedAt:1};
 const [imp]=parseLibraryImport(JSON.stringify({format:'tradutor-biblioteca-local-v1',items:[old]}));
 assert.equal(imp.text,'glossário antigo'); assert.ok(Array.isArray(imp.tags));
 const a=makeItem({name:'x.pdf',text:'texto',tags:['Manual'],docType:'ata',correspondent:'Órgão'});
 const [round]=parseLibraryImport(exportLibrary([a]));
 assert.deepEqual(round.tags,['manual']); assert.equal(round.docType,'ata'); assert.equal(round.correspondent,'Órgão');
});
test('suggestTags determinístico sem inventar de texto vazio',()=>{
 assert.deepEqual(suggestTags({name:'a.txt',text:''}),['texto']);
});
