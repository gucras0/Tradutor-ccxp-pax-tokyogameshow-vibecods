// Mangit (Apache-2.0) lido 17/12/2026: ideia geral de detector sem
// modelo + roteamento por dificuldade + segunda opinião com teto.
// Nenhum código copiado; reimplementação original, sombra/auditoria.
import assert from 'node:assert/strict';
import { detectMangaBubbleCandidates, compareDetectorCoverage,
  planMangaHybridRouting } from '../assets/manga-hibrido.js';

function page(W = 400, H = 560, bg = 150) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { d[i*4]=d[i*4+1]=d[i*4+2]=bg; d[i*4+3]=255; }
  const set=(x,y,v)=>{const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=v;};
  const rect=(x0,y0,x1,y1,v)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)set(x,y,v);};
  // balão oval branco com borda preta, texto vertical (colunas)
  for(let y=60;y<300;y++)for(let x=220;x<370;x++){
    const dx=(x-295)/75, dy=(y-180)/120;
    if(dx*dx+dy*dy<=1) set(x,y,255);
    if(dx*dx+dy*dy>0.92&&dx*dx+dy*dy<=1.08) set(x,y,0);
  }
  for(const cx of [330,300,270]) for(let y=100;y<260;y+=18) rect(cx,y,cx+12,y+12,0);
  // balão retangular horizontal
  rect(40,360,220,470,0); rect(44,364,216,466,255);
  for(const cy of [390,420]) for(let x=60;x<200;x+=18) rect(x,cy,x+12,cy+10,0);
  return { data:d, width:W, height:H };
}
const p = page();
const cand = detectMangaBubbleCandidates(p.data, p.width, p.height);
assert.equal(cand.length, 2, JSON.stringify(cand));
assert.ok(cand.some(c=>c.orientation==='vertical'&&c.shape==='oval'));
assert.ok(cand.some(c=>c.orientation==='horizontal'));
assert.ok(cand.every(c=>c.inkRatio>0.005&&c.bbox.x1>c.bbox.x0));

// página branca sem borda: fundo toca a margem, nenhum balão inventado
const white = page(200,280,255);
assert.equal(detectMangaBubbleCandidates(white.data,200,280).length,0);

// cobertura sombra: candidato sem balão da visão/OCR é nomeado, não pintado
const cov = compareDetectorCoverage(cand,[{bbox:cand[0].bbox}]);
assert.equal(cov.candidates,2); assert.equal(cov.matched,1);
assert.equal(cov.missed.length,1); assert.equal(cov.shadow,true);

// roteamento Mangit adaptado: vertical CJK -> visão; horizontal
// confiante -> local; incerto -> segunda opinião com teto por página
const bubbles=[
 {text:'縦',orientation:'vertical',confidence:90,page:1},
 {text:'hello',orientation:'horizontal',confidence:95,page:1},
 {text:'?',orientation:'horizontal',confidence:40,page:1},
 {text:'',orientation:'horizontal',confidence:null,page:1},
 {text:'x',orientation:'horizontal',confidence:10,page:1},
];
const plan=planMangaHybridRouting(bubbles,{secondOpinionBudget:1});
assert.deepEqual(plan.routes.map(r=>r.route),
 ['visao-nuvem','local','segunda-opiniao','local-revisar','local-revisar']);
assert.equal(plan.counts['visao-nuvem'],1);
assert.equal(plan.secondOpinionsUsed,1);

// restrito/local: nunca nuvem, nem vertical, nem segunda opinião
const restrito=planMangaHybridRouting(bubbles,{restricted:true,secondOpinionBudget:9});
assert.ok(restrito.routes.every(r=>!r.route.includes('nuvem')&&r.route!=='segunda-opiniao'));
console.log('manga-hibrido-mangit-370 ok');
