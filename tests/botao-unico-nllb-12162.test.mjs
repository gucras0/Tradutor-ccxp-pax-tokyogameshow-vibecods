import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectarLinguaOrigem, planoBotaoUnico, contextoPromptConversa,
  selecionarContextoDocumento, planoCamadaLatex } from '../assets/botao-unico.js?v=1.2.163';
import { validarGenealogiaEvidence } from '../assets/evidence-record.js?v=1.2.163';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
assert.equal(read('versao.txt').trim(),'1.2.163');
assert.equal(detectarLinguaOrigem('逃げろ！魔導具を持っている').lingua,'japonês');
assert.equal(detectarLinguaOrigem('The quick brown fox and the dog').lingua,'inglês');
assert.equal(detectarLinguaOrigem('El zorro y el perro están en la casa').lingua,'espanhol');
const plano=planoBotaoUnico({arquivos:1,prompt:'manter nomes'});
assert.deepEqual([plano.botaoUnico,plano.motor,plano.neurotraducao,plano.destino,plano.origem],
  [true,'nllb-200-local',true,'português brasileiro','detectar']);
assert.equal(plano.qwenNoMilagre,false);
const ctx=contextoPromptConversa({prompt:'manter nomes; chave: segredo-que-nao-sai',documentos:[
 {id:'doc1',hash:'abc',paginas:[{numero:1,texto:'Tanaka artefato'}]}]});
assert.equal(ctx.autorizado,true); assert.ok(!JSON.stringify(ctx).includes('segredo-que-nao-sai'));
assert.equal(selecionarContextoDocumento(ctx.fontes,'Tanaka')[0].pagina,1);
const latex=planoCamadaLatex({regionId:'p1-r1',texto:'$\\frac{1}{2}mv^2$',regionBox:{w:300,h:80}});
assert.equal(latex.kind,'math'); assert.equal(latex.geometriaDaIa,false);
assert.equal(latex.gates.compilacao,'LATEX_COMPILE_FAILED_SE_FALHAR');
const ok=validarGenealogiaEvidence([
 {evidenceId:'run',runId:'r',parentEvidenceId:null},
 {evidenceId:'page',runId:'r',parentEvidenceId:'run'},
 {evidenceId:'region',runId:'r',parentEvidenceId:'page'}]);
assert.equal(ok.gate,'PASS');
const orfao=validarGenealogiaEvidence([
 {evidenceId:'run',runId:'r',parentEvidenceId:null},
 {evidenceId:'region',runId:'r',parentEvidenceId:'sumiu'}]);
assert.equal(orfao.gate,'BLOCKED'); assert.equal(orfao.proofStatus,'NAO_PROVADO_CAMPO');
assert.equal(orfao.evidenciaPreservada,true);
const index=read('index.html'), neuro=read('assets/neuro-ui.js'), basico=read('assets/basico.js'), manga=read('assets/manga.js');
assert.match(index,/id="prompt-conversa"/);
assert.match(index,/Traduzir - estou com sorte/);
assert.match(neuro,/metodo\.value = 'neural'/);
assert.match(neuro,/origem\.value = ''/);
assert.match(basico,/nllbLocal/);
assert.match(manga,/options\.nllbLocal/);
console.log('botao-unico-nllb-12162 ok');
