import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {criarMapaCoordenadas,gerarTexDeterministico,validarOrdemCamadasTex,validarPlanoLatexPagina,mascaraLetraRGBA,deduplicarLegendasSfx,auditarMotivosNaoPintado} from '../assets/latex-pr1-pr2.js';
const up=readFileSync(new URL('../assets/upscale-ia.js',import.meta.url),'utf8');
assert.match(up,/largura.*>= 3840/);assert.match(up,/dx1 - dx0/);
const m=criarMapaCoordenadas({origW:2000,origH:3000,tratW:6400,tratH:9600});
for(const[x,y]of[[0,0],[2000,0],[0,3000],[2000,3000],[400,300]]){
 const l=m.origToLatexNW(x,y),b=m.latexNWToOrig(l.xBp,l.yBp);
 assert.ok(Math.abs(b.x-x)<=1&&Math.abs(b.y-y)<=1);}
const reg=(id,tipo,extra={})=>({id,tipo,bbox:{x:10,y:10,width:100,height:50},textoOriginal:'あ',traducao:'Olá 100% #1 $50_a {x}',fonte:'Comic Neue',tamanhoBp:10,ordem:1,...extra});
const pagina={pagina:1,origW:1000,origH:1500,artePath:'p001-arte.png',mascaraPath:'p001-mask.png',detectados:3,descartados:[],
 regioes:[reg('r1','fala'),reg('r2','sfx',{politicaSfx:'legenda',traducao:'estrondo',ordem:2}),reg('r3','sfx',{politicaSfx:'legenda',traducao:'estrondo',ordem:3})]};
assert.equal(validarPlanoLatexPagina(pagina).ok,true);
const tex1=gerarTexDeterministico([pagina]);
const embaralhada={...pagina,regioes:[...pagina.regioes].reverse()};
assert.equal(gerarTexDeterministico([embaralhada]),tex1);
assert.match(tex1,/100\\% \\#1 \\\$50\\_a \\\{x\\\}/);
assert.equal(validarOrdemCamadasTex(tex1).ok,true);
assert.equal(validarOrdemCamadasTex(tex1.replace('(mask-p1)','(mask-p1) \\includegraphics{p001-arte.png}')).ok,false);
assert.equal(deduplicarLegendasSfx(pagina.regioes).rodape.length,1);
assert.equal(auditarMotivosNaoPintado(Array.from({length:6},(_,i)=>({id:i,destino:'nota',motivo:'x'}))).ok,false);
// mascara: fundo cinza, borda preta, letra preta centro
const w=40,h=40,src=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;const v=(x<2||y<2||x>=38||y>=38||(x>18&&x<22&&y>18&&y<22))?0:238;src[i]=src[i+1]=src[i+2]=v;src[i+3]=255;}
const mask=mascaraLetraRGBA(src,w,h,[{tipo:'fala',bbox:{x0:0,y0:0,x1:40,y1:40}}]);
assert.ok(mask.pixelsMascara>0);assert.equal(mask.data[3],0); // contorno intacto
console.log('latex-pr1-pr2-1319 ok');
