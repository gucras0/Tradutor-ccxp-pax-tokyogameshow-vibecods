import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEvidenceRecord, fecharEvidenceRecord, provaNegativaPixel } from '../assets/evidence-record.js';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';
import { escreverZipProgressivo, verifyZipEntries } from '../assets/zip.js';
import { exportarCbzProgressivo, exportarPdfProgressivo } from '../assets/exportar.js';

// EvidenceRecord: null nunca vira zero; denominador fecha.
const rec = criarEvidenceRecord({ version:'1.2.163', commit:'abc', runId:'r1',
  page:{ id:'p3', number:3 }, regions:[{id:'b1',type:'balloon'}],
  input:{ bytes:10, hash:null }, runtime:{ name:'ort', version:'1.25.1' },
  model:{ id:'qwen', sha256:null }, backend:{ requested:'webgpu' },
  denominator:{ total:600, processadas:3, sucessos:2, falhas:0, needsReview:1, retomadas:0 } });
assert.equal(rec.proofStatus,'NAO_PROVADO_CAMPO');
assert.equal(rec.temperature,null); assert.equal(rec.model.sha256,null);
assert.equal(rec.denominator.pendentes,597);
assert.equal(rec.denominator.fecha,true);
const fechado = fecharEvidenceRecord(rec,{ ok:false, needsReview:true, durationMs:12,
  output:{ bytes:5 }, qc:{ foraMascaraAlterados:0, contornoAlterado:0,
    residuoJapones:0, regioesPerdidas:0, baloesVazios:0, regioesAvaliadas:1 } });
assert.equal(fechado.result,'needs_review');
assert.equal(fechado.qc.provaNegativa.ok,true);
assert.equal(provaNegativaPixel({ foraMascaraAlterados:null,
  contornoAlterado:0, residuoJapones:0, regioesAvaliadas:0 }).ok,false,
  'null/sem denominador nao prova zero');

// Janela emite um EvidenceRecord por pagina, checkpoint antes pesado.
const evidencias=[]; const ordem=[];
const r=await executarJanelaPaginas(
  [{id:'p1',regioes:[{id:'b1'}]},{id:'p2'},{id:'p3'}],{
    total:600, evidence:{version:'1.2.163',commit:'abc',runId:'r1'},
    onEvidence:e=>evidencias.push(e),
    checkpoint:async c=>ordem.push(c.fase||c.estadoTransacional),
    preparar:async i=>i, pesada:async i=>i.id==='p3'?{needsReview:true}:i });
assert.equal(evidencias.length,3);
assert.equal(evidencias[2].result,'needs_review');
assert.equal(evidencias[2].denominator.total,600);
assert.ok(ordem.indexOf('antes-pesada')<ordem.indexOf('confirmado'));
assert.equal(r.processadas,3);

// ZIP/CBZ progressivo: sink recebe pedacos, nao retem paginas.
async function* paginas(){ for(let i=1;i<=600;i++)
  yield { name:`p${String(i).padStart(3,'0')}.jpg`, data:new Uint8Array([i%251,1,2]) }; }
const pedacos=[]; let maior=0;
const cbz=await exportarCbzProgressivo(paginas(),{ title:'Teste', total:600,
  sink:{ write:async c=>{pedacos.push(c); maior=Math.max(maior,c.length);} } });
assert.equal(cbz.paginas,600); assert.ok(pedacos.length>600);
assert.ok(maior<10000,'pedaco nao monta livro inteiro');
const bytes=new Uint8Array(pedacos.reduce((n,c)=>n+c.length,0));
let pos=0; for(const c of pedacos){bytes.set(c,pos);pos+=c.length;}
assert.equal(verifyZipEntries(bytes,[...Array(600)].map((_,i)=>
  `p${String(i+1).padStart(3,'0')}.jpg`).concat('ComicInfo.xml')).length,601);

// PDF progressivo por objetos/pagina, sink em pedacos, abre estrutura.
const pdfPedacos=[];
const pdf=await exportarPdfProgressivo(paginas(),{ total:600,
  sink:{ write:async c=>pdfPedacos.push(c) } });
assert.equal(pdf.paginas,600); assert.ok(pdfPedacos.length>600);
const pdfBytes=new Uint8Array(pdfPedacos.reduce((n,c)=>n+c.length,0));
pos=0; for(const c of pdfPedacos){pdfBytes.set(c,pos);pos+=c.length;}
const pdfTexto=new TextDecoder('latin1').decode(pdfBytes);
assert.match(pdfTexto,/^%PDF-1\.4/); assert.match(pdfTexto,/\/Count 600/);
assert.match(pdfTexto,/startxref/);

// Fiacao real e inventario honesto.
const fila=readFileSync(new URL('../assets/manga-fila-leve.js',import.meta.url),'utf8');
assert.match(fila,/evidence-record/); assert.match(fila,/onEvidence/);
const modelo=readFileSync(new URL('../assets/modelo-local.js',import.meta.url),'utf8');
assert.match(modelo,/inventarioModelosQwen|INVENTARIO_QWEN/);
console.log('evidence-exportacao-progressiva-12159 ok');
