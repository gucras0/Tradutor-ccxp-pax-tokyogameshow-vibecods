import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTracker, etaText, logEvent, STR, faseLog } from '../assets/terminal.js';

// Print campo 25/12 18:12: visao p28/36, partes27/36, ETA ~1s-1s,
// 7 min decorridos, tarefas longas 200 total35329 max3710 etapa=preparo.
let t=0; const tr=createTracker({now:()=>t});
tr.setJob('manga',{total:36});
tr.doneUpTo('manga',25,36); // retomada/guardado: base, sem ritmo fingido
t=15000; tr.doneUpTo('manga',26,36);
for(let s=16;s<30;s++){t=s*1000;tr.doneUpTo('manga',26,36);} // heartbeat mesma pagina
t=30000; tr.doneUpTo('manga',27,36); // pagina levou 15s, nao 1s
let snap=tr.snapshot('manga');
assert.equal(snap.done,27); assert.equal(snap.total,36);
assert.ok(snap.eta[0]>=60,`ETA nao pode cair p/ 1s com heartbeat: ${snap.eta}`);
assert.match(etaText('pt',snap),/ETA ~/);
assert.equal(faseLog('Visão lendo os balões — página 28 de 36'),'visao');
assert.equal(faseLog('Lendo os balões (OCR)'),'reconhecendo');
assert.match(logEvent('pt','longtask',{pages:200,ms:35329,maxMs:3710,phase:'visao'}),/mediaMs=177.*etapa=visao/);
assert.match(STR.pt.spent('188–525 tokens','63–75 tokens'),/texto.*visao fora/i);
assert.match(STR.pt.progress(70,27,36),/feitas 27\/36/);
const basico=fs.readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.match(basico,/term\?\.faseLog|faseLog\(stageShown\)/,'basico usa faseLog');
console.log('print-1812 eta/visao/longtask ok');
const { detectMangaBubbleCandidates, detectMangaBubbleCandidatesChunked } = await import('../assets/manga-hibrido.js');
const W=240,H=320,data=new Uint8ClampedArray(W*H*4).fill(255);
for(let y=40;y<140;y++)for(let x=40;x<200;x++){const i=(y*W+x)*4;const edge=x<44||x>195||y<44||y>135;const ink=edge||(x%18<5&&y>60&&y<120);data[i]=data[i+1]=data[i+2]=ink?0:255;}
let yields=0;
const sync=detectMangaBubbleCandidates(data,W,H);
const chunked=await detectMangaBubbleCandidatesChunked(data,W,H,{opsPerChunk:2000,yieldFn:async()=>{yields++}});
assert.deepEqual(chunked,sync,'detector fatiado mesmo resultado');
assert.ok(yields>0,'detector cede thread');
const { canvasBase64Chunked } = await import('../assets/manga.js');
let yields2=0; const bytes=new Uint8Array(90000).map((_,i)=>i%251);
const fakeCanvas={toBlob:cb=>cb(new Blob([bytes])),toDataURL:()=>{throw new Error('toDataURL sincrono proibido')}};
const b64=await canvasBase64Chunked(fakeCanvas,{chunkBytes:8192,yieldFn:async()=>{yields2++}});
assert.equal(Buffer.from(b64,'base64').length,bytes.length);
assert.ok(yields2>3,'base64 fatiado cede thread');
const manga=fs.readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.ok(!/\.toDataURL\(/.test(manga),'manga sem toDataURL sincrono');
assert.match(manga,/detectMangaBubbleCandidatesChunked/);
console.log('chunk/yield detector+base64 ok');
