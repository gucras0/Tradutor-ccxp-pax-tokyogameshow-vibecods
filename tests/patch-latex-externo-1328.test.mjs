// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { gerarTexDeterministico, validarPlanoLatexPagina, compararDerivadoComOriginal, deduplicarLegendasSfx } from '../assets/latex-pr1-pr2.js';
import { avaliarGateQcPdfLatex } from '../assets/latex-gates.js';
import { validarTexSandbox } from '../assets/latex-engine-guard.js';
// Patch externo latex-fix-v1.2.96 auditado: delta que faltava.
assert.equal(validarTexSandbox('\\begin{document}\\latelua{os.execute("x")}').ok, false, 'latelua proibido');
const qc = avaliarGateQcPdfLatex({paginasEntrada:5,paginasPdf:5,metricasPorPagina:[{pagina:1,sha256:'x',coberturaLetraPct:99,traduzidos:1,totalTraduziveis:1}]});
assert.match(qc.bloqueios.join(','), /metricas-faltando:1\/5/, 'metrica faltando barra Pronto');
assert.equal(qc.pronto, false);
const reg = {id:'r1',tipo:'fala',ordem:1,bbox:{x:10,y:10,width:100,height:50},textoOriginal:'a',traducao:'Ola',fonte:'Comic Neue',tamanhoBp:12};
const pag = {pagina:1,origW:626,origH:900,artePath:'p001-arte.png',detectados:1,descartados:[],regioes:[reg]};
assert.match(validarPlanoLatexPagina({...pag,regioes:[{...reg,fonte:'Comic}Neue\\write18'}]}).erros.join(','), /fonte-fora-da-allowlist/);
assert.equal(compararDerivadoComOriginal(new Uint8ClampedArray(4),new Uint8ClampedArray(4),10,10).ok, false, 'pixels curtos nao passam');
const sfxReg = {...reg,tipo:'sfx',politicaSfx:'substituir',inpaintingAprovado:true,traducao:'estrondo'};
const ded = deduplicarLegendasSfx([sfxReg]);
assert.equal(ded.rodape.length, 0, 'substituir sem rodape duplicado');
const tex = gerarTexDeterministico([{...pag,regioes:[sfxReg]}]);
assert.match(tex, /SFX-SUBSTITUIR[\s\S]*estrondo/);
assert.doesNotMatch(tex, /1: estrondo/, 'sem legenda numerada duplicada');
console.log('patch-latex-externo-1328 ok');
