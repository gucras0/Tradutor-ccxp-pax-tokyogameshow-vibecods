import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planMangaGradeSeisPaginas, executarMangaGradeSeisPaginas } from '../assets/manga.js';
import { buildMangaContactSheetQcPrompt, parseMangaContactSheetQc, planMangaVision } from '../assets/vlm-layout.js';
// Gustavo: seis paginas ao mesmo tempo em grade, sem perder a
// individual; G15 prepara uma por vez e solta cada folha.
const plano=planMangaGradeSeisPaginas(36,{memoriaGB:4});
assert.equal(plano.lotes.length,6); assert.deepEqual(plano.lotes[0],[1,2,3,4,5,6]);
assert.equal(plano.colunas,3); assert.equal(plano.linhas,2);
assert.equal(plano.maxPreparandoAoMesmoTempo,1);
assert.equal(plano.maxFolhaViva,1);
assert.ok(plano.memoriaEstimadaBytes<16*1024*1024,'folha+miniaturas teto G15');
let preparando=0,maxPrep=0,liberadas=0; const checkpoints=[]; const chamadas=[];
const r=await executarMangaGradeSeisPaginas({total:13,memoriaGB:4,
 prepararPagina:async pagina=>{preparando++;maxPrep=Math.max(maxPrep,preparando);
   await new Promise(x=>setTimeout(x,1)); preparando--;
   return {pagina,liberar:()=>{liberadas++}};},
 analisarGrade:async ({paginas,preparadas})=>{chamadas.push(paginas);
   assert.equal(preparadas.length,paginas.length);
   return paginas.map(pagina=>({pagina,estado:pagina===7?'defeito':'ok',
     defeitos:pagina===7?['residuo-japones']:[]}));},
 checkpoint:async resultado=>{checkpoints.push(resultado.pagina);}});
assert.deepEqual(chamadas,[[1,2,3,4,5,6],[7,8,9,10,11,12],[13]]);
assert.equal(maxPrep,1,'preparo sequencial G15');
assert.equal(liberadas,13,'toda miniatura liberada');
assert.deepEqual(checkpoints,[1,2,3,4,5,6,7,8,9,10,11,12,13]);
assert.equal(r.resultados.length,13); assert.equal(r.resultados[6].estado,'defeito');
assert.equal(r.metricas.chamadasAnalise,3); assert.equal(r.metricas.maxPreparandoAoMesmoTempo,1);
// Falha de uma grade nao perde paginas individuais nem as outras grades.
const r2=await executarMangaGradeSeisPaginas({total:7,
 prepararPagina:async pagina=>({pagina,liberar(){}}),
 analisarGrade:async ({paginas})=>{if(paginas[0]===1)throw new Error('429 grade');
   return paginas.map(pagina=>({pagina,estado:'ok',defeitos:[]}));},
 checkpoint:async()=>{}});
assert.equal(r2.resultados[0].estado,'qc-grade-falhou');
assert.equal(r2.resultados[6].estado,'ok');
const prompt=buildMangaContactSheetQcPrompt([4,15,17,29,30,31]);
assert.match(prompt,/six|6/); assert.match(prompt,/P4/); assert.match(prompt,/residuo-japones/);
const parsed=parseMangaContactSheetQc(JSON.stringify({paginas:[
 {pagina:4,defeitos:[]},{pagina:15,defeitos:['texto-cortado']},
 {pagina:17,defeitos:['residuo-japones','inventado']},{pagina:29,defeitos:[]},
 {pagina:30,defeitos:[]},{pagina:31,defeitos:['sfx-sem-legenda']}]}),[4,15,17,29,30,31]);
assert.equal(parsed.length,6); assert.deepEqual(parsed[2].defeitos,['residuo-japones']);
assert.throws(()=>parseMangaContactSheetQc('{"paginas":[]}',[1,2]),/grade.*pagina/i);
const estimativa=planMangaVision({pages:36,keyEntry:{provider:'gemini',apiKey:'x',model:'gemini-2.5-flash'}});
assert.equal(estimativa.gradeQcCalls,6); assert.match(estimativa.estimatePt,/grade.*6|seis/i);
const manga=fs.readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(manga,/executarMangaGradeSeisPaginas\(\{/,'circuito real ligado');
assert.match(manga,/detectMangaContactSheetQc/,'visao QC grade ligada');
assert.match(manga,/gradeSeisQc/,'stats/report grade');
// Cliente nao ve as seis estudadas juntas: grade e so analise/
// preparacao interna. Depois dela, produto final volta ao normal:
// CBZ/PDF montados das paginas individuais (outPages), folha 3x2
// liberada e nunca empurrada para outPages/cbzFiles.
assert.match(manga,/const cbzFiles = outPages\.map\(p => \(\{ name: p\.name, data: p\.data \}\)\)/,
  'produto final = paginas individuais normais');
assert.match(manga,/folha\.width = folha\.height = 0/,
  'folha grade liberada apos analise');
assert.doesNotMatch(manga,/outPages\.push\([^)]*folha|cbzFiles\.push\([^)]*folha/,
  'folha grade nunca entra no produto final');
assert.equal(r.resultados.length,13,'resultado volta pagina individual');
console.log('grade seis paginas ok');
