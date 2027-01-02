// SPDX-License-Identifier: AGPL-3.0-only
// PR1+PR2 LaTeX: fundacao e compositor deterministico, puros e
// testaveis. Nao finge compilador WASM nem campo Moto G15.
import { conteudoDaRegiaoLatex } from './latex-ir.js?v=1.2.163';
import { caixaComGlifosDoBalao } from './manga-reconstrucao-textura.js?v=1.2.163';
export const TIPOS_REGIAO_CONTRATO = Object.freeze(['fala','sfx','legenda','titulo','editorial','placa','margem-vertical','autor']);
export const POLITICAS_SFX_CONTRATO = Object.freeze(['manter','legenda','substituir']);
export const MOTIVOS_FECHADOS = Object.freeze(['arte-sobreposta-sfx','fundo-complexo-sem-inpainting','politica-manter-jbc','vertical-legenda-lateral','sem-texto-traduzivel','baixa-confianca-ocr','editorial-preservado','credito-autor-original','outro']);
export const ESTILOS_CLASSE_LATEX = Object.freeze({
 fala:{fonte:'Comic Neue',align:'center',rotate:0},sfx:{fonte:'Bangers',align:'center',rotate:0,halo:true},
 legenda:{fonte:'Patrick Hand',align:'flush left',rotate:0},titulo:{fonte:'Bangers',align:'center',rotate:0},
 editorial:{fonte:'Noto Sans',align:'flush left',rotate:0},placa:{fonte:'Noto Sans',align:'center',rotate:0},
 'margem-vertical':{fonte:'Patrick Hand',align:'center',rotate:90},autor:{fonte:'Noto Sans',align:'center',rotate:0}});
export const FONTES_LATEX_CONTRATO = Object.freeze([...new Set(
 Object.values(ESTILOS_CLASSE_LATEX).map(e=>e.fonte))]);
// Analise LaTeX v1.2.156: upscale e preparacao de leitura, fora do
// LaTeX. Registro honesto: sem trat medido, leitura/escala null.
export function registroEscalaPagina(plano={}){
 const origOk=Number.isInteger(plano.origW)&&plano.origW>0&&
  Number.isInteger(plano.origH)&&plano.origH>0;
 const tratOk=Number.isInteger(plano.tratW)&&plano.tratW>0&&
  Number.isInteger(plano.tratH)&&plano.tratH>0;
 return {original:origOk?{w:plano.origW,h:plano.origH}:null,
  leitura:tratOk?{w:plano.tratW,h:plano.tratH}:null,
  escala:origOk&&tratOk?{x:plano.tratW/plano.origW,
   y:plano.tratH/plano.origH}:null,
  upscaleAplicado:typeof plano.upscaleAplicado==='boolean'
   ?plano.upscaleAplicado:null};}
export function normalizarBboxXYXY(b){if(!b)return null;
 const x0=Number.isFinite(b.x0)?b.x0:b.x,y0=Number.isFinite(b.y0)?b.y0:b.y;
 const x1=Number.isFinite(b.x1)?b.x1:b.x+b.width,y1=Number.isFinite(b.y1)?b.y1:b.y+b.height;
 if(![x0,y0,x1,y1].every(Number.isFinite)||x1<=x0||y1<=y0)return null;
 return Object.freeze({x0:Math.round(x0),y0:Math.round(y0),x1:Math.round(x1),y1:Math.round(y1)});}
export function criarMapaCoordenadas({origW,origH,tratW=origW,tratH=origH,dpiSaida=300}={}){
 if(![origW,origH,tratW,tratH,dpiSaida].every(v=>Number.isFinite(v)&&v>0))throw new Error('coordenadas-invalidas');
 const pageWbp=origW/dpiSaida*72,pageHbp=origH/dpiSaida*72; // bp, nao pt
 const sx=pageWbp/origW,sy=pageHbp/origH;
 return Object.freeze({origW,origH,tratW,tratH,dpiSaida,pageWbp,pageHbp,
  origToTrat:(x,y)=>({x:x*tratW/origW,y:y*tratH/origH}),
  tratToOrig:(x,y)=>({x:x*origW/tratW,y:y*origH/tratH}),
  origToLatexNW:(x,y)=>({xBp:x*sx,yBp:-y*sy}),
  latexNWToOrig:(xBp,yBp)=>({x:xBp/sx,y:-yBp/sy}),
  bboxOrigToLatexNW:b=>{const tl={xBp:b.x0*sx,yBp:-b.y0*sy},br={xBp:b.x1*sx,yBp:-b.y1*sy};
   return{x0Bp:tl.xBp,y0Bp:tl.yBp,x1Bp:br.xBp,y1Bp:br.yBp,wBp:br.xBp-tl.xBp,hBp:tl.yBp-br.yBp};}});}
export function avaliarDefinicaoPagina({w,h,nitidez},criterio={minLarguraPx:1600,minAlturaPx:2200,minNitidezLap:180,versao:'proposto-v1'}){
 const causas=[];if(w<criterio.minLarguraPx)causas.push(`largura<${criterio.minLarguraPx}`);
 if(h<criterio.minAlturaPx)causas.push(`altura<${criterio.minAlturaPx}`);
 if(Number.isFinite(nitidez)&&nitidez<criterio.minNitidezLap)causas.push(`nitidez<${criterio.minNitidezLap}`);
 return{precisaUpscale:causas.length>0,causas,w,h,nitidez,criterio:{...criterio}};}
export function compararDerivadoComOriginal(a,b,w,h,{maxMae=18,maxDeltaTinta=.08}={}){
 let soma=0,ta=0,tb=0;const n=w*h;if(!(n>0)||!(a?.length>=n*4)||!(b?.length>=n*4))return{ok:false,erros:['derivado-rejeitado:sem-pixels'],mae:null,deltaTinta:null};
 for(let i=0;i<n*4;i+=4){const ga=(a[i]+a[i+1]+a[i+2])/3,gb=(b[i]+b[i+1]+b[i+2])/3;
  soma+=Math.abs(ga-gb);if(ga<140)ta++;if(gb<140)tb++;}
 const mae=soma/n,deltaTinta=Math.abs(ta-tb)/n,erros=[];
 if(mae>maxMae)erros.push(`derivado-rejeitado:mae-${mae.toFixed(2)}`);
 if(deltaTinta>maxDeltaTinta)erros.push(`derivado-rejeitado:densidade-tinta-${deltaTinta.toFixed(4)}`);
 return{ok:!erros.length,erros,mae:+mae.toFixed(3),deltaTinta:+deltaTinta.toFixed(5)};}
export function validarPlanoLatexPagina(plano,{dpiSaida=300}={}){
 const erros=[],ids=new Set(),ordens=new Set();
 if(!plano||!Number.isInteger(plano.pagina)||plano.pagina<1)erros.push('plano:pagina-invalida');
 const origOk=Number.isInteger(plano?.origW)&&plano.origW>0&&
  Number.isInteger(plano?.origH)&&plano.origH>0;
 if(!origOk)erros.push('plano:dimensoes-invalidas');
 if(plano?.tratW!==undefined||plano?.tratH!==undefined){
  if(!(Number.isInteger(plano.tratW)&&plano.tratW>0&&
   Number.isInteger(plano.tratH)&&plano.tratH>0))
   erros.push('plano:dimensoes-leitura-invalidas');}
 if(plano?.upscaleAplicado!==undefined&&
  typeof plano.upscaleAplicado!=='boolean')
  erros.push('plano:upscaleAplicado-invalido');
 for(const campo of ['artePath','mascaraPath','reconstrucaoPath']){
  if(campo==='artePath'&&!plano?.artePath)erros.push('plano:artePath-ausente');
  else if(plano?.[campo]){try{caminhoTexSeguro(plano[campo]);}
   catch{erros.push(`plano:${campo}-caminho-fora-da-allowlist`);}}}
 if(!Array.isArray(plano?.regioes))erros.push('plano:regioes-invalido');
 for(const r of plano?.regioes||[]){if(!r.id)erros.push('regiao:sem-id');
  else if(!/^[A-Za-z0-9_-]+$/.test(r.id))erros.push(`${r.id}:id-invalido-tex`);
  else if(ids.has(r.id))erros.push(`${r.id}:id-duplicado`);else ids.add(r.id);
  if(!Number.isInteger(r.ordem)||r.ordem<1)erros.push(`${r.id}:ordem-invalida`);
  else if(ordens.has(r.ordem))erros.push(`${r.id}:ordem-duplicada`);
  else ordens.add(r.ordem);
  if(!TIPOS_REGIAO_CONTRATO.includes(r.tipo))erros.push(`${r.id}:tipo-invalido:${r.tipo}`);
  const bb=normalizarBboxXYXY(r.bbox);
  if(!bb)erros.push(`${r.id}:bbox-invalido`);
  else if(origOk&&(bb.x0<0||bb.y0<0||bb.x1>plano.origW||bb.y1>plano.origH))
   erros.push(`${r.id}:bbox-fora-da-pagina`);
  if(typeof r.textoOriginal!=='string')erros.push(`${r.id}:textoOriginal-ausente`);
  else if(!r.textoOriginal.trim())erros.push(`${r.id}:textoOriginal-vazio`);
  if(typeof r.traducao!=='string')erros.push(`${r.id}:traducao-ausente`);
  else if(!r.traducao.trim())erros.push(`${r.id}:traducao-vazia`);
  if(r.tipo==='sfx'&&!POLITICAS_SFX_CONTRATO.includes(r.politicaSfx))erros.push(`${r.id}:sfx-sem-politica`);
  if(!r.fonte)erros.push(`${r.id}:fonte-ausente`);
  else if(!FONTES_LATEX_CONTRATO.includes(r.fonte))erros.push(`${r.id}:fonte-fora-da-allowlist`);
  if(!(Number.isFinite(r.tamanhoBp)&&r.tamanhoBp>=4&&r.tamanhoBp<=144))
   erros.push(`${r.id}:tamanhoBp-invalido`);
  else if(bb){const eixoPx=r.tipo==='margem-vertical'?bb.x1-bb.x0:bb.y1-bb.y0;
   if(r.tamanhoBp>eixoPx/dpiSaida*72+0.01)
    erros.push(`${r.id}:tamanhoBp-maior-que-caixa`);}}
 const detectados=plano?.detectados,desc=plano?.descartados;
 if(!Number.isInteger(detectados)||detectados<0)erros.push('plano:detectados-ausente');
 if(!Array.isArray(desc))erros.push('plano:descartados-invalido');
 if(Number.isInteger(detectados)&&Array.isArray(desc)&&
  detectados!==(plano.regioes||[]).length+desc.length)
  erros.push(`regiao-sem-destino:${detectados}!=${(plano.regioes||[]).length}+${desc.length}`);
 return{ok:!erros.length,erros,totalRegioes:(plano?.regioes||[]).length,
  escala:registroEscalaPagina(plano||{})};}
export function auditarMotivosNaoPintado(regioes){const np=regioes.filter(r=>['nota','preservado'].includes(r.destino));
 const contagem={},erros=[];for(const r of np){const m=MOTIVOS_FECHADOS.includes(r.motivo)?r.motivo:'outro';
  if(m!==r.motivo)erros.push(`${r.id}:motivo-invalido:${r.motivo??'vazio'}`);contagem[m]=(contagem[m]||0)+1;}
 const pct=np.length?(contagem.outro||0)/np.length*100:0;
 if(np.length>=5&&pct>10)erros.push(`motivo-outro-acima-teto:${pct.toFixed(1)}%>10%`);
 return{ok:!erros.length,erros,totalNaoPintados:np.length,pctOutro:+pct.toFixed(1),contagem};}
export const escapeLatexDeterministico=t=>String(t??'').normalize('NFC')
 .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').replace(/\r\n?/g,'\n')
 .replace(/\\/g,'\\textbackslash{}').replace(/([{}#$%&_])/g,'\\$1')
 .replace(/~/g,'\\textasciitilde{}').replace(/\^/g,'\\textasciicircum{}')
 .replace(/\n/g,'\\\\ ');
const fmt=v=>(Math.abs(v)<1e-9?0:v).toFixed(4);
export function caminhoTexSeguro(nome){const s=String(nome??'');
 if(!s||s.startsWith('/')||s.includes('..')||s.includes('\\')||!/^[A-Za-z0-9._/-]+$/.test(s))throw new Error(`tex:caminho-fora-da-allowlist:${nome}`);
 return s;}
export function deduplicarLegendasSfx(regioes){const mapa=new Map(),rodape=[],atribuicoes=[],erros=[];
 for(const r of regioes){if(r.tipo!=='sfx'||r.politicaSfx==='manter')continue;
  if(r.politicaSfx==='substituir'&&r.inpaintingAprovado!==true){erros.push(`${r.id}:sfx-substituir-sem-inpainting-aprovado`);continue;}
  if(r.politicaSfx==='substituir')continue; // desenhado no lugar, sem rodape duplicado
  const chave=`${String(r.textoOriginal||'').trim()}|${String(r.traducao||'').trim().toLowerCase()}`;
  if(!mapa.has(chave)){mapa.set(chave,mapa.size+1);rodape.push({num:mapa.get(chave),original:r.textoOriginal,traducao:r.traducao});}
  atribuicoes.push({id:r.id,num:mapa.get(chave)});}
 return{ok:!erros.length,erros,atribuicoes,rodape};}
export function gerarTexDeterministico(paginas,{dpiSaida=300}={}){
 if(!paginas?.length)throw new Error('tex:sem-paginas');
 const ordenadas=[...paginas].sort((a,b)=>a.pagina-b.pagina);
 if(new Set(ordenadas.map(p=>p.pagina)).size!==ordenadas.length)
  throw new Error('tex:pagina-duplicada');
 for(const p of ordenadas){const v=validarPlanoLatexPagina(p,{dpiSaida});if(!v.ok)throw new Error(`tex:plano-invalido-p${p.pagina}:${v.erros.join(',')}`);}
 const m0=criarMapaCoordenadas({origW:ordenadas[0].origW,origH:ordenadas[0].origH,dpiSaida});
 const L=['% Tradutor Universal - contrato v1 - deterministico','\\documentclass{article}',
  `\\usepackage[paperwidth=${fmt(m0.pageWbp)}bp,paperheight=${fmt(m0.pageHbp)}bp,margin=0bp]{geometry}`,
  '\\usepackage{fontspec,graphicx,xcolor,tikz}','\\pagestyle{empty}','\\setlength{\\parindent}{0bp}',
  '\\newcommand{\\sfxHalo}[4]{\\foreach \\dx/\\dy in {-1/-1,-1/0,-1/1,0/-1,0/1,1/-1,1/0,1/1}{\\node[anchor=center,inner sep=0bp,text=white] at ({#2+\\dx*#1},{#3+\\dy*#1}) {#4};}\\node[anchor=center,inner sep=0bp,text=black] at ({#2},{#3}) {#4};}',
  '\\begin{document}'];
 for(const p of ordenadas){const m=criarMapaCoordenadas({origW:p.origW,origH:p.origH,dpiSaida});
  const regs=[...p.regioes].sort((a,b)=>(a.ordem??0)-(b.ordem??0)||String(a.id).localeCompare(String(b.id)));
  const sfx=deduplicarLegendasSfx(regs);if(!sfx.ok)throw new Error(sfx.erros.join(','));
  L.push(`% BEGIN-PAGE ${p.pagina}`,
   `\\newgeometry{paperwidth=${fmt(m.pageWbp)}bp,paperheight=${fmt(m.pageHbp)}bp,margin=0bp}`,
   '\\null\\begin{tikzpicture}[remember picture,overlay,shift={(current page.north west)}]',
   `\\node[anchor=north west,inner sep=0bp,outer sep=0bp] (arte-p${p.pagina}) at (0bp,0bp) {\\includegraphics[width=${fmt(m.pageWbp)}bp,height=${fmt(m.pageHbp)}bp]{${caminhoTexSeguro(p.artePath||`p${String(p.pagina).padStart(3,'0')}-arte.png`)}}};`);
  if(p.mascaraPath)L.push(`\\node[anchor=north west,inner sep=0bp,outer sep=0bp] (mask-p${p.pagina}) at (0bp,0bp) {\\includegraphics[width=${fmt(m.pageWbp)}bp,height=${fmt(m.pageHbp)}bp]{${caminhoTexSeguro(p.mascaraPath)}}};`);
  if(p.reconstrucaoPath)L.push(`\\node[anchor=north west,inner sep=0bp,outer sep=0bp] (rec-p${p.pagina}) at (0bp,0bp) {\\includegraphics[width=${fmt(m.pageWbp)}bp,height=${fmt(m.pageHbp)}bp]{${caminhoTexSeguro(p.reconstrucaoPath)}}};`);
  for(const r of regs){if(r.tipo==='sfx'&&r.politicaSfx==='manter')continue;
   const bb=m.bboxOrigToLatexNW(normalizarBboxXYXY(r.bbox)),est=ESTILOS_CLASSE_LATEX[r.tipo];
   const cx=bb.x0Bp+bb.wBp/2,cy=bb.y0Bp-bb.hBp/2;
   if(r.tipo==='sfx'&&r.politicaSfx==='substituir'){
    L.push(`% SFX-SUBSTITUIR ${r.id}`,`\\sfxHalo{0.6bp}{${fmt(cx)}bp}{${fmt(cy)}bp}{\\fontspec{${r.fonte}}\\fontsize{${fmt(r.tamanhoBp)}bp}{${fmt(r.tamanhoBp*1.15)}bp}\\selectfont ${conteudoDaRegiaoLatex(r)}}`);}
   else if(r.tipo==='sfx'){const num=sfx.atribuicoes.find(a=>a.id===r.id)?.num;
    L.push(`% SFX-LEGENDA ${r.id}`,`\\sfxHalo{0.6bp}{${fmt(cx)}bp}{${fmt(cy)}bp}{\\fontspec{${r.fonte}}\\fontsize{${fmt(r.tamanhoBp)}bp}{${fmt(r.tamanhoBp*1.15)}bp}\\selectfont ${num}}`);}
   else L.push(`% REGIAO ${r.id} (${r.tipo})`,
    `\\node[anchor=center,align=${est.align},rotate=${est.rotate},text width=${fmt(Math.max(1,bb.wBp))}bp,inner sep=0bp,font=\\fontspec{${r.fonte}}\\fontsize{${fmt(r.tamanhoBp)}bp}{${fmt(r.tamanhoBp*1.15)}bp}\\selectfont] (reg-${r.id}) at (${fmt(cx)}bp,${fmt(cy)}bp) {${conteudoDaRegiaoLatex(r)}};`);}
  if(sfx.rodape.length)L.push(`\\node[anchor=south west,align=left,font=\\fontspec{Patrick Hand}\\fontsize{9bp}{11bp}\\selectfont] at (0bp,${fmt(-m.pageHbp)}bp) {${sfx.rodape.map(x=>`${x.num}: ${conteudoDaRegiaoLatex({traducao:x.traducao})}`).join(' \\\\ ')}};`);
  L.push('\\end{tikzpicture}\\clearpage',`% END-PAGE ${p.pagina}`);}
 L.push('\\end{document}','');return L.join('\n');}
export function validarOrdemCamadasTex(tex){const erros=[],blocos=String(tex).split(/% BEGIN-PAGE (\d+)/).slice(1);
 if(!blocos.length)return{ok:false,erros:['tex:sem-blocos-de-pagina']};
 for(let i=0;i<blocos.length;i+=2){const pag=blocos[i],corpo=(blocos[i+1]||'').split(`% END-PAGE ${pag}`)[0];
  const ia=corpo.indexOf(`(arte-p${pag})`),im=corpo.indexOf(`(mask-p${pag})`),ir=corpo.indexOf(`(rec-p${pag})`),ig=corpo.search(/\(reg-|SFX-LEGENDA/);
  if(ia<0)erros.push(`p${pag}:sem-camada-arte`);
  if(im>=0&&im<ia)erros.push(`p${pag}:mask-antes-da-arte`);
  if(ir>=0&&im>=0&&ir<im)erros.push(`p${pag}:reconstrucao-antes-da-mask`);
  if(ig>=0&&im>=0&&ig<im)erros.push(`p${pag}:lettering-antes-da-mask`);
  if(im>=0&&/\\includegraphics[^\n]*arte/i.test(corpo.slice(im)))erros.push(`p${pag}:arte-recolocada-apos-mascara`);}
 return{ok:!erros.length,erros,paginasChecadas:blocos.length/2};}
// Mascara RGBA justa a letra: alpha 0 fora da tinta, cor amostrada.
export function mascaraLetraRGBA(src,w,h,regioes,{limiarTinta=185,dilatacaoPx=1,margemContornoPx=2}={}){
 const dst=new Uint8ClampedArray(w*h*4);let pixelsMascara=0;
 const cinza=(x,y)=>{const i=(y*w+x)*4;return(src[i]+src[i+1]+src[i+2])/3;};
 for(const r of regioes){if(!['fala','legenda'].includes(r.tipo))continue;const b=normalizarBboxXYXY(r.bbox);if(!b)continue;
  const amostras=[];for(let y=b.y0+margemContornoPx;y<b.y1-margemContornoPx;y+=2)
   for(const x of[b.x0+margemContornoPx,b.x1-1-margemContornoPx])
    if(x>=0&&x<w&&y>=0&&y<h&&cinza(x,y)>=limiarTinta){const i=(y*w+x)*4;amostras.push([src[i],src[i+1],src[i+2]]);}
  const med=k=>amostras.length?amostras.map(a=>a[k]).sort((p,q)=>p-q)[amostras.length>>1]:255;
  const bg=[med(0),med(1),med(2)],hits=new Uint8Array(w*h);
  const g=r.tipo==='fala'?caixaComGlifosDoBalao(src,w,h,b,regioes.filter(o=>o!==r).map(o=>normalizarBboxXYXY(o.bbox))):null;
  const caixas=r.lineBoxes?.length?[...r.lineBoxes]:[{x0:b.x0+margemContornoPx,y0:b.y0+margemContornoPx,x1:b.x1-margemContornoPx,y1:b.y1-margemContornoPx}];
  if(g)caixas.push(...(g.componentes?.length?g.componentes:[g]));
  const a={x0:b.x0+margemContornoPx,y0:b.y0+margemContornoPx,x1:b.x1-margemContornoPx,y1:b.y1-margemContornoPx};
  if(g){a.x0=Math.min(a.x0,g.x0-dilatacaoPx);a.y0=Math.min(a.y0,g.y0-dilatacaoPx);a.x1=Math.max(a.x1,g.x1+dilatacaoPx);a.y1=Math.max(a.y1,g.y1+dilatacaoPx);}
  for(const c of caixas)
   for(let y=Math.max(0,c.y0);y<Math.min(h,c.y1);y++)for(let x=Math.max(0,c.x0);x<Math.min(w,c.x1);x++)
    if(cinza(x,y)<limiarTinta)hits[y*w+x]=1;
  for(let y=Math.max(0,a.y0);y<Math.min(h,a.y1);y++)
   for(let x=Math.max(0,a.x0);x<Math.min(w,a.x1);x++){
    let apagar=!!hits[y*w+x];
    if(!apagar)for(let dy=-dilatacaoPx;dy<=dilatacaoPx&&!apagar;dy++)for(let dx=-dilatacaoPx;dx<=dilatacaoPx;dx++){
     const nx=x+dx,ny=y+dy;if(nx>=0&&nx<w&&ny>=0&&ny<h&&hits[ny*w+nx])apagar=true;}
    if(apagar){const i=(y*w+x)*4;dst[i]=bg[0];dst[i+1]=bg[1];dst[i+2]=bg[2];dst[i+3]=255;pixelsMascara++;}}}
 return{data:dst,pixelsMascara};}
export function auditarLogFontesOverflow(log=''){const tofu=[],overfull=[];
 String(log).split(/\r?\n/).forEach((l,i)=>{if(/Missing character:/.test(l))tofu.push({linha:i+1,detalhe:l.trim()});
  const m=l.match(/Overfull \\([hv]box) \(([0-9.]+)pt/);if(m&&+m[2]>1)overfull.push({linha:i+1,excessoPt:+m[2]});});
 return{ok:!tofu.length&&!overfull.length,tofu,overfull};}
