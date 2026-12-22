import test from 'node:test'; import assert from 'node:assert/strict';
import { OCR_CATALOG, chooseOcrEngine } from '../assets/ocr-catalogo.js';
test('catálogo OCR licença/peso nomeados, pesado fora do Moto G15',()=>{
 const by=id=>OCR_CATALOG.find(x=>x.id===id);
 for(const id of ['dots-ocr','paddleocr','chandra','opendataloader','libre-manga','glm-ocr','unlimited-ocr','somark','surya','koharu'])assert.ok(by(id),id);
 assert.equal(by('paddleocr').licenca,'Apache-2.0'); assert.equal(by('paddleocr').motoG15,'candidato-leve');
 assert.equal(by('chandra').motoG15,'fora-do-aparelho'); assert.match(by('chandra').licenca,/OpenRAIL/);
 assert.match(by('libre-manga').licenca,/AGPL-3\.0-or-later/); // v463: identificado, nao mais NAO-IDENTIFICADO
 assert.ok(OCR_CATALOG.every(x=>x.pesoMB===null||x.pesoMB>0));
});
test('escolha leve: Moto G15 nunca baixa modelo pesado',()=>{
 const r=chooseOcrEngine({ramGB:4,manga:true});
 assert.equal(r.local,'tesseract-local'); assert.ok(r.candidatos.includes('paddleocr'));
 assert.ok(!r.baixarAgora.some(id=>['chandra','dots-ocr','unlimited-ocr','glm-ocr'].includes(id)));
 assert.match(r.motivo,/4 GB/);
});
