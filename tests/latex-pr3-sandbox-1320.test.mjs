import assert from 'node:assert/strict';
import {CANDIDATOS_MOTOR_LATEX,validarTexSandbox,criarManifestoBuildLatex,compileLatexSandbox,fixtureSandboxUmaPagina,sanitizarNomeArquivoSandbox} from '../assets/latex-engine-guard.js';
assert.equal(CANDIDATOS_MOTOR_LATEX.length,3);
assert.ok(CANDIDATOS_MOTOR_LATEX[0].dadosBytesMax>=400*1024*1024);
const fx=fixtureSandboxUmaPagina();
assert.equal(validarTexSandbox(fx.tex).ok,true);
assert.equal(validarTexSandbox(fx.tex+'\n\\write18{rm}').ok,false);
assert.throws(()=>sanitizarNomeArquivoSandbox('../etc/passwd'));
const man=await criarManifestoBuildLatex({tex:fx.tex,arquivos:fx.arquivos,imagens:fx.imagens});
assert.equal(man.network,false);assert.equal(man.shellEscape,false);assert.ok(man.texSha256.length===64);
// sem confirmacao: nao baixa, alternativa zip, nunca pronto
let r=await compileLatexSandbox({tex:fx.tex,motor:{id:'texlyre-busytex',licenca:'AGPL-3.0',bytesTotal:122*1024*1024,sha256:null}});
assert.equal(r.ok,false);assert.equal(r.pronto,false);assert.equal(r.alternativa,'pacote-tex-zip');
// confirmado mas sem adapter: erro nomeado
r=await compileLatexSandbox({tex:fx.tex,motor:{id:'x',licenca:'AGPL-3.0',bytesTotal:1},usuarioConfirmouBytes:true});
assert.equal(r.erro,'adapter-compilador-ausente');
// adapter simulado: pdf existe mas sandbox nao declara Pronto (falta raster QC)
r=await compileLatexSandbox({tex:fx.tex,motor:{id:'x',licenca:'AGPL-3.0',bytesTotal:1},usuarioConfirmouBytes:true,
 adapter:async({network,shellEscape})=>{assert.equal(network,false);assert.equal(shellEscape,false);
  return {pdfBytes:new Uint8Array([37,80,68,70]),log:'[1] ok'};}});
assert.equal(r.ok,true);assert.equal(r.pronto,false);assert.equal(r.proximaEtapa,'raster-qc-pr4');
assert.equal(r.temperatura,'NAO-MEDIDA');
// log com tofu barra
r=await compileLatexSandbox({tex:fx.tex,motor:{id:'x',licenca:'AGPL-3.0',bytesTotal:1},usuarioConfirmouBytes:true,
 adapter:async()=>({pdfBytes:new Uint8Array([1]),log:'Missing character: There is no X'})});
assert.equal(r.ok,false);
console.log('latex-pr3-sandbox-1320 ok');
