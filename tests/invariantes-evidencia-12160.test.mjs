import assert from 'node:assert/strict';
import { criarEvidenceRecord, fecharEvidenceRecord, pageContract,
  matrizAfirmacaoProva } from '../assets/evidence-record.js';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';

// Evidencia herdada v156 nao vira produzida na versao atual.
const herdada=criarEvidenceRecord({version:'1.2.162',
  origemEvidencia:'herdada',versaoProduzida:'1.2.156',page:{number:3}});
assert.equal(herdada.origemEvidencia,'herdada');
assert.equal(herdada.versaoProduzida,'1.2.156');
assert.equal(herdada.rastreabilidade.capsulaVersaoUnificada,true);
assert.equal(herdada.rastreabilidade.historicoPreservado,true);
const atual=fecharEvidenceRecord(criarEvidenceRecord({version:'1.2.162',
  origemEvidencia:'produzida',versaoProduzida:'1.2.162',page:{number:3}}),
  {ok:true,qc:{regioesAvaliadas:2,foraMascaraAlterados:0,contornoAlterado:0,residuoJapones:0,regioesPerdidas:0,baloesVazios:0}});
assert.equal(atual.qc.provaNegativa.ok,true);
assert.ok(atual.camposPontaPonta.includes('page.number'));
assert.ok(atual.camposPontaPonta.includes('qc.provaNegativa'));

// PageContract: identidade/saida/etapas, QC FAIL vira needs_review.
const pc=pageContract({pagina:17,identidade:'p17',etapas:['visao','releitura','mascara','desenho','qc'],
  qc:{estado:'FAIL'}});
assert.equal(pc.gate,'needs_review'); assert.equal(pc.idempotente,true);

// Falhas nas paginas nomeadas, hierarquia 1/6/50/600, retomada
// idempotente: pagina pronta nao pinta/traduz/duplica de novo.
for(const total of [1,6,50,600]){
  const falhasEm=new Set([3,17,38,91,143,211,347,500].filter(n=>n<=total));
  const pintadas=new Map();
  const itens=Array.from({length:total},(_,i)=>({id:'p'+(i+1),indice:i}));
  const r=await executarJanelaPaginas(itens,{total,janela:6,
    concluidasIds:[...falhasEm].map(n=>'p'+n),
    pesada:async item=>{const n=item.indice+1;
      pintadas.set(n,(pintadas.get(n)||0)+1); return item;}});
  assert.equal(r.processadas,total,total+' processadas');
  for(const n of falhasEm) assert.equal(pintadas.has(n),false,'retomada nao repinta '+n);
  for(const [,v] of pintadas) assert.equal(v,1,'sem duplicar');
}
const matriz=matrizAfirmacaoProva([
  {afirmacao:'pagina limpa',prova:'campo',estado:'NAO_PROVADO'},
  {afirmacao:'contador fecha',prova:'local',estado:'PROVADO_LOCAL'}]);
assert.equal(matriz[0].contradicao,false);
assert.match(matriz[1].log,/PROVADO_LOCAL/);
console.log('invariantes-evidencia-12160 ok');
