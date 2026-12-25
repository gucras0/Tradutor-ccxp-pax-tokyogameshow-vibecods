import test from 'node:test';
import assert from 'node:assert/strict';
import { mangaBackdropFillStyle, mangaCompositeOverArt, fixMangaProperNameTranslation, fitMangaPaintBox, mangaPixelResidueQC } from '../assets/manga.js';
import { isMangaInvariant } from '../assets/manga-invariante.js';

const measure=(t,s)=>t.length*s*0.52;

test('ZIP92 transparencia no desenho: legenda/nota sem caixa opaca, arte visivel',()=>{
  for(const b of [{type:'legenda'},{type:'titulo'},{type:'fala',action:'note'},{type:'fala'}]){
    const f=mangaBackdropFillStyle(b,{css:'#ffffff',dark:false});
    assert.equal(f.opaque,false); assert.equal(f.alpha,0); // v448 sem fundo branco
    assert.match(f.css,/rgba\(255,255,255,0\)/);
  }
  // Pixel real amostrado da pagina-001.jpg do ZIP92 (100,100)=(223,223,223):
  // composto semitransparente mantem a arte, nao vira branco opaco.
  const out=mangaCompositeOverArt([223,223,223],0.32);
  assert.ok(out[0]>223&&out[0]<245, `arte some: ${out}`);
  const dark=mangaCompositeOverArt([40,60,90],0.32);
  assert.ok(dark[2]<160&&dark[2]>90);
});

test('ZIP92 nota fala/legenda: caixa estreita alarga transparente e cabe no lugar',()=>{
  const box={x:500,y:200,width:90,height:420};
  const fit=fitMangaPaintBox(box,'O verdadeiro poder de Imu esta sendo revelado...!?',1179,1724,[],measure,
    {shape:true,anchor:{...box},transparent:true});
  assert.ok(fit,'fala vertical longa nao coube');
  assert.ok(fit.box.width<=box.width*1.3,'retangulo de antes sem expandir demais');
  assert.ok(fit.layout.size>=12,'fonte legivel');
  assert.ok(Math.abs((fit.box.x+fit.box.width/2)-(box.x+box.width/2))<2,'ancora deslocou');
  const leg=fitMangaPaintBox({x:800,y:1600,width:286,height:28},
    'O Inter-High terminou e a grande virada rumo a formatura!?',1179,1724,[],measure,
    {legend:true,transparent:true});
  assert.ok(leg,'legenda longa nao coube');
});

test('ZIP92 pagina 39: marca/dominio invariante nao e sem traducao',()=>{
  for(const t of ['X（Twitter）','OP.com','Instagram','LINE'])
    assert.equal(isMangaInvariant({type:'legenda',text:t}),true,t);
  assert.equal(isMangaInvariant({type:'fala',text:'Corre agora'}),false);
});

test('ZIP92 Schli vira Shuri pelo nome proprio do original',()=>{
  assert.equal(fixMangaProperNameTranslation('第1201話”シュリ”','Capitulo 1201: "Schli"'),
    'Capitulo 1201: "Shuri"');
  assert.equal(fixMangaProperNameTranslation('シュリ','Shuri'),'Shuri');
});

test('ZIP92 QC pixel: pagina limpa libera, glifo fora de zona barra',()=>{
  const W=200,H=200,clean=new Uint8ClampedArray(W*H*4).fill(255);
  assert.equal(mangaPixelResidueQC(clean,W,H,{zones:[]}).ok,true);
  const dirty=new Uint8ClampedArray(clean);
  for(let y=50;y<80;y++)for(let x=50;x<75;x++){const i=(y*W+x)*4;dirty[i]=dirty[i+1]=dirty[i+2]=0;}
  assert.equal(mangaPixelResidueQC(dirty,W,H,{zones:[]}).ok,false);
  assert.equal(mangaPixelResidueQC(dirty,W,H,{zones:[{x:40,y:40,width:60,height:60}]}).ok,true);
});
