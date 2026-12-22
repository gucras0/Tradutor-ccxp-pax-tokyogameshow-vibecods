import test from 'node:test'; import assert from 'node:assert/strict';
import { OCR_CATALOG, chooseOcrEngine, OCR_DECISAO, ocrDownloadDecision } from '../assets/ocr-catalogo.js';
const by=id=>OCR_CATALOG.find(x=>x.id===id);
test('decisao OCR 463: candidatos nomeados, nada baixa sem prova',()=>{
  // Baberu candidato pesado, decisao de tamanho pendente, nunca regiao vazia
  assert.equal(by('baberu-ocr').licenca,'Apache-2.0');
  assert.equal(by('baberu-ocr').pesoMB,122);
  assert.match(by('baberu-ocr').estado,/NAO-PROVADO/);
  assert.match(by('baberu-ocr').uso,/decisao de tamanho/);
  assert.equal(ocrDownloadDecision('baberu-ocr').permitido,false);
  assert.match(ocrDownloadDecision('baberu-ocr').motivo,/tamanho|campo|SHA/);
  // PP-OCRv6 small experimento chave nomeada, tiny sem japones nao serve
  assert.equal(by('ppocrv6-small').pesoMB,31.2);
  assert.equal(by('ppocrv6-small').chave,'ppocrv6-small');
  assert.equal(ocrDownloadDecision('ppocrv6-small').permitido,false);
  assert.equal(by('ppocrv6-tiny').motoG15,'nao-integrar');
  assert.match(by('ppocrv6-tiny').uso,/sem japones/);
  assert.ok(by('ppocrv6-manga')); assert.ok(by('rt-detr-int8'));
  assert.equal(ocrDownloadDecision('rt-detr-int8').permitido,false);
  // Libre corrigido: nao e mais NAO-IDENTIFICADO
  assert.match(by('libre-manga').licenca,/AGPL-3\.0-or-later/);
  assert.notEqual(by('libre-manga').estado,'NAO-IDENTIFICADO');
  assert.match(by('libre-manga').uso,/tinta/);
  // Fable catalogo, pxpipe nao e motor
  assert.equal(by('fable').motoG15,'fora-do-aparelho');
  assert.equal(by('pxpipe').motoG15,'nao-e-motor');
  assert.equal(ocrDownloadDecision('pxpipe').permitido,false);
  // recusados peso restrito
  for(const id of ['chandra','surya','got-ocr2','monkeyocr','hunyuanocr','ocria-nano'])
    assert.equal(ocrDownloadDecision(id).permitido,false,id);
  // manga-ocr substituido na fila, nao apagado
  assert.match(by('manga-ocr-q8').uso,/substituido.*[Bb]aberu/);
  // escolha G15: baixarAgora vazio, experimentos nomeados fora do baixar
  const r=chooseOcrEngine({ramGB:4,manga:true});
  assert.deepEqual(r.baixarAgora,[]);
  assert.ok(r.experimentos.includes('ppocrv6-small'));
  assert.ok(!r.candidatos.includes('baberu-ocr'));
  assert.ok(!r.candidatos.includes('ppocrv6-small'));
  // roadmap ordem prova antes padrao
  assert.equal(OCR_DECISAO.roadmap[0].passo,1);
  assert.match(OCR_DECISAO.roadmap[0].titulo,/Campo frio/);
  assert.ok(OCR_DECISAO.naoProvado.some(s=>/G15/.test(s)));
  assert.ok(OCR_CATALOG.every(x=>x.pesoMB===null||x.pesoMB>0));
  assert.equal(new Set(OCR_CATALOG.map(x=>x.id)).size,OCR_CATALOG.length);
});
