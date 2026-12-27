// SPDX-License-Identifier: AGPL-3.0-only
// PR3 sandbox compilador LaTeX 1 pagina. Motor plugavel, sem download
// automatico, sem rede/shell na compilacao, manifesto allowlist.
// Nao ligado ao fluxo principal ate prova no Moto G15 frio.
import { decidirCargaMotorLatex, traduzirLogLatexPT } from './latex-gates.js';
import { gerarTexDeterministico, validarOrdemCamadasTex } from './latex-pr1-pr2.js';

export const CANDIDATOS_MOTOR_LATEX = Object.freeze([
  Object.freeze({ id:'texlyre-busytex', nome:'TeXlyre BusyTeX (TeX Live 2026)', licenca:'AGPL-3.0',
    motores:['pdflatex','xelatex','lualatex'], wasmBytesAprox:32*1024*1024,
    dadosBytesMin:90*1024*1024, dadosBytesMax:400*1024*1024,
    fonte:'https://github.com/TeXlyre/texlyre-busytex', sha256:null,
    estado:'candidato-nao-baixado', observacao:'WASM ~32MB + dados 90-400MB publicados; licenca de cada pacote e fonte TeX Live a matriz antes de baixar; RAM/tempo/temperatura no G15 NAO MEDIDOS' }),
  Object.freeze({ id:'swiftlatex', nome:'SwiftLaTeX (TeX Live 2020)', licenca:'AGPL-3.0',
    motores:['pdflatex','xelatex'], wasmBytesAprox:null, dadosBytesMin:null, dadosBytesMax:null,
    fonte:'https://github.com/SwiftLaTeX/SwiftLaTeX', sha256:null,
    estado:'candidato-nao-baixado', observacao:'antigo; auditar binario, tamanho e manutencao' }),
  Object.freeze({ id:'busytex-upstream', nome:'BusyTeX upstream', licenca:'MIT (scripts) + licencas TeX Live por pacote',
    motores:['lualatex','xelatex','pdflatex'], wasmBytesAprox:null, dadosBytesMin:null, dadosBytesMax:null,
    fonte:'https://github.com/busytex/busytex', sha256:null,
    estado:'candidato-nao-baixado', observacao:'licenca de cada pacote TeX Live conferida uma a uma' }),
]);

const COMANDOS_PROIBIDOS = /\\(write18|openin|openout|input|include|catcode|csname|directlua|latelua|luaexec|ShellEscape|immediate\s*\\write)\b/;
export function validarTexSandbox(tex){
  const erros=[];
  if(typeof tex!=='string'||!tex.includes('\\begin{document}'))erros.push('tex:sem-documento');
  const m=String(tex||'').match(COMANDOS_PROIBIDOS);
  if(m)erros.push(`tex:comando-proibido:${m[1]}`);
  const ordem=validarOrdemCamadasTex(tex||'');
  if(!ordem.ok)erros.push(...ordem.erros);
  return {ok:!erros.length,erros};
}
export function sanitizarNomeArquivoSandbox(nome){
  const s=String(nome??'').normalize('NFKC').replace(/\\/g,'/');
  if(!s||s.startsWith('/')||s.includes('..')||/^[a-zA-Z]:/.test(s)||!/^[a-zA-Z0-9._/-]+$/.test(s))
    throw new Error(`arquivo-fora-da-allowlist:${nome}`);
  return s;
}
export async function sha256Hex(dados){
  const bytes=typeof dados==='string'?new TextEncoder().encode(dados):dados;
  if(globalThis.crypto?.subtle){
    const h=await crypto.subtle.digest('SHA-256',bytes);
    return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  return null; // nunca inventar hash
}
export async function criarManifestoBuildLatex({pagina=1,engine='pdflatex',motorId=null,tex='',arquivos=[],fontes=[],imagens=[]}={}){
  if(!['lualatex','xelatex','pdflatex'].includes(engine))throw new Error(`engine-fora-da-allowlist:${engine}`);
  const lista=[...new Set([...arquivos,...fontes,...imagens].map(sanitizarNomeArquivoSandbox))];
  return Object.freeze({schema:'latex-build-v1',pagina,engine,motorId,
    engineSha256:null,texSha256:await sha256Hex(tex),texBytes:new TextEncoder().encode(tex).length,
    arquivos:Object.freeze(lista),fontes:Object.freeze(fontes.map(sanitizarNomeArquivoSandbox)),
    imagens:Object.freeze(imagens.map(sanitizarNomeArquivoSandbox)),
    network:false,shellEscape:false,umMotorResidente:true});
}
// compileLatex: unica porta. adapter injetado (BusyTeX/SwiftLaTeX) so
// roda apos decisao de carga autorizada; sem adapter = erro nomeado,
// alternativa pacote .tex ZIP, nunca PDF falso nem Pronto.
export async function compileLatexSandbox({tex,arquivos=[],fontes=[],imagens=[],pagina=1,engine='pdflatex',
  motor=null,usuarioConfirmouBytes=false,storageEstimate={},motoresAtivos=[],adapter=null,signal=null,onProgress=null}={}){
  const t0=Date.now(); onProgress?.({etapa:'validar-tex',pagina});
  const v=validarTexSandbox(tex);
  if(!v.ok)return {ok:false,pronto:false,erro:'tex-reprovado',erros:v.erros,alternativa:'pacote-tex-zip',ms:Date.now()-t0};
  const manifesto=await criarManifestoBuildLatex({pagina,engine,motorId:motor?.id||null,tex,arquivos,fontes,imagens});
  const bytesTotal=motor?(motor.bytesTotal??((motor.wasmBytesAprox||0)+(motor.dadosBytesMin||0))):0;
  const decisao=decidirCargaMotorLatex({motor:motor?{...motor,bytesTotal}:null,usuarioConfirmouBytes,storageEstimate,motoresAtivos});
  if(!decisao.baixar)return {ok:false,pronto:false,erro:decisao.motivo,decisao,manifesto,
    alternativa:'pacote-tex-zip',ms:Date.now()-t0,temperatura:'NAO-MEDIDA'};
  if(typeof adapter!=='function')return {ok:false,pronto:false,erro:'adapter-compilador-ausente',
    manifesto,alternativa:'pacote-tex-zip',ms:Date.now()-t0,temperatura:'NAO-MEDIDA'};
  if(signal?.aborted)return {ok:false,pronto:false,erro:'cancelado-pelo-usuario',manifesto,ms:Date.now()-t0};
  onProgress?.({etapa:'compilar-sandbox-1-pagina',pagina,engine});
  let saida;
  try{ saida=await adapter({tex,manifesto,engine,signal,network:false,shellEscape:false}); }
  catch(e){ return {ok:false,pronto:false,erro:`compilador-falhou:${e?.message||e}`,manifesto,ms:Date.now()-t0,temperatura:'NAO-MEDIDA'}; }
  const pdf=saida?.pdfBytes||saida?.pdf||null;
  const pdfBytes=pdf?.length||pdf?.byteLength||0;
  const log=traduzirLogLatexPT(saida?.log||'',pdfBytes);
  const ok=!!pdfBytes&&log.ok;
  return {ok,pronto:false, // sandbox nunca declara Pronto: falta raster QC (PR4)
    erro:ok?null:(saida?.erro||log.erros[0]?.codigo||'pdf-vazio'),alternativa:ok?null:'pacote-tex-zip',log,pdfBytes,
    pdfSha256:pdfBytes?await sha256Hex(pdf instanceof Uint8Array?pdf:new Uint8Array(pdf)):null,
    manifesto,ms:Date.now()-t0,memoriaObservavel:globalThis.performance?.memory?.usedJSHeapSize??null,
    temperatura:'NAO-MEDIDA',proximaEtapa:'raster-qc-pr4'};
}
export function fixtureSandboxUmaPagina(){
  const pagina={pagina:1,origW:1000,origH:1500,artePath:'p001-arte.png',mascaraPath:'p001-mask.png',
    detectados:2,descartados:[],regioes:[
      {id:'r1',tipo:'fala',ordem:1,bbox:{x:100,y:100,width:300,height:120},
       textoOriginal:'fixture',traducao:'Ola 100% #1',fonte:'Comic Neue',tamanhoBp:12},
      {id:'r2',tipo:'sfx',ordem:2,politicaSfx:'legenda',bbox:{x:500,y:400,width:200,height:100},
       textoOriginal:'fixture-sfx',traducao:'estrondo',fonte:'Bangers',tamanhoBp:14}]};
  const tex=gerarTexDeterministico([pagina]);
  return {pagina,tex,arquivos:['main.tex'],imagens:['p001-arte.png','p001-mask.png'],fontes:[]};
}
