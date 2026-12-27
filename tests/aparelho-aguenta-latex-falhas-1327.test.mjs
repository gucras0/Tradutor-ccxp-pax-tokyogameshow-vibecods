// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { planoUpscaleRapido, planoTilesUpscale } from '../assets/upscale-ia.js';
import { gerarTexDeterministico, validarPlanoLatexPagina, caminhoTexSeguro, compararDerivadoComOriginal } from '../assets/latex-pr1-pr2.js';
import { decidirCargaMotorLatex, avaliarGateQcPdfLatex } from '../assets/latex-gates.js';
import { validarTexSandbox, criarManifestoBuildLatex } from '../assets/latex-engine-guard.js';
const up = readFileSync(new URL('../assets/upscale-ia.js', import.meta.url), 'utf8');
// Campo 26/12 v1.2.74: x4 integral tile 25556ms falhou. Aparelho
// aguenta: entrada reduzida, calculo 1/4, saida 2x, sem culpar.
assert.doesNotMatch(up, /aparelho-nao-aguenta/, 'sem culpar o aparelho');
assert.match(up, /aquecimento backend=/, 'shader paga no aquecimento');
assert.match(up, /entrada-original/, 'log nomeia entrada original'); assert.doesNotMatch(up,/entrada-reduzida/,'sem downscale');
const plano = planoUpscaleRapido(626, 900);
assert.equal(plano.escalaFinal, 4); assert.equal(plano.entradaW, 626); assert.equal(plano.entradaH,900);
assert.equal(plano.saidaW, 2504); assert.equal(plano.saidaH,3600); assert.equal(plano.reducaoCalculo, 1);
assert.equal(planoTilesUpscale(plano.entradaW, plano.entradaH, 256, 16).length, 15, 'tiles 256 entrada original');
assert.equal(planoUpscaleRapido(1200, 1700).entradaW, 1200);
// LaTeX falhas cobertas
const reg = {id:'r1',tipo:'fala',ordem:1,bbox:{x:10,y:10,width:100,height:50},textoOriginal:'a',traducao:'Ola',fonte:'Comic Neue',tamanhoBp:12};
const pag = {pagina:1,origW:626,origH:900,artePath:'p001_arte.png',detectados:1,descartados:[],regioes:[reg]};
const tex = gerarTexDeterministico([pag]);
assert.match(tex, /p001_arte\.png/, 'underscore do arquivo nao escapado');
assert.match(tex, /\\fontspec\{Comic Neue\}/, 'fonte da classe no tex');
assert.throws(() => caminhoTexSeguro('../etc/passwd'), /allowlist/);
assert.equal(validarPlanoLatexPagina({...pag,regioes:[{...reg,id:'r}1'}]}).ok, false, 'id injecao barrado');
const sfx = gerarTexDeterministico([{...pag,regioes:[{...reg,tipo:'sfx',politicaSfx:'substituir',inpaintingAprovado:true,traducao:'estrondo'}]}]);
assert.match(sfx, /SFX-SUBSTITUIR[\s\S]*estrondo/, 'substituir desenha traducao, nao numero');
assert.equal(compararDerivadoComOriginal([],[],0,0).ok, false, 'sem pixels nao passa');
assert.equal(decidirCargaMotorLatex({motor:{licenca:'AGPL-3.0'},usuarioConfirmouBytes:true}).motivo, 'motor-sem-bytes-nomeados');
const qc = avaliarGateQcPdfLatex({paginasEntrada:5,paginasPdf:5,metricasPorPagina:[{pagina:1,sha256:'x'}]});
assert.equal(qc.pronto, false, 'cobertura nao medida barra Pronto');
assert.match(qc.bloqueios.join(','), /cobertura-nao-medida/);
assert.equal(validarTexSandbox('\\begin{document}\\directlua{os.execute("x")}').ok, false, 'directlua proibido');
await assert.rejects(() => criarManifestoBuildLatex({engine:'shell',tex:'x'}), /allowlist/);
const man = await criarManifestoBuildLatex({tex:'x',arquivos:['a.tex','a.tex']});
assert.equal(man.arquivos.length, 1, 'manifesto sem duplicado');
console.log('aparelho-aguenta-latex-falhas-1327 ok');
