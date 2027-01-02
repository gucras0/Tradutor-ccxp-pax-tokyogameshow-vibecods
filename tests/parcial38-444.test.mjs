import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaSfxRodapePt, planMangaSfxFootnotes } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
// rodapé SFX PT: mapa maior, pontuação/coração preservados
ok(mangaSfxRodapePt('Slop ♡')==='chuap ♡','slop PT coracao');
ok(mangaSfxRodapePt('thump, boom!')==='tum, bum!','pontuacao preservada');
ok(mangaSfxRodapePt('gulp sigh wow')==='glup suspiro uau','mapa PT');
const fp=planMangaSfxFootnotes([{translation:'slop',bbox:{x0:1,y0:1,x1:9,y1:9}},{translation:'chuap',bbox:{x0:2,y0:2,x1:9,y1:9}}],768,1024);
ok(fp.footer.semFaixa===true && fp.footer.lines.length===1,'dedup sem faixa');
// música sempre leve: ligada por padrão, só botão desliga, idle
const basico=readFileSync('assets/basico.js','utf8');
ok(basico.includes("const on = prefMusica !== 'off'"),'musica padrao ligada');
ok(basico.includes('requestIdleCallback(startBackground'),'musica leve idle');
const musica=readFileSync('assets/musica.js','utf8');
ok(musica.includes('if (enabled && (consent || interacted)) load()'),'musica sempre: zero terceiro antes do toque');
// consistência: títulos CHANGELOG e rollback definido
const cl=readFileSync('CHANGELOG.md','utf8');
for (const v of ['1.2.1','1.1.462','1.1.457','1.1.456','1.1.455','1.1.452','1.1.443','1.1.442','1.1.441','1.1.440','1.1.439'])
  ok(cl.includes('## '+v+' —'), 'changelog '+v);
const st=readFileSync('campo/STATUS.md','utf8');
ok(st.includes('ponto seguro de volta'),'rollback definido');
ok(st.includes('NAO PROVADO (v1.2.1)'),'nao provado explicito');
const manga=readFileSync('assets/manga.js','utf8');
ok(manga.includes("jpn+jpn_vert+eng"),'ticket157 um worker fraco');
ok(manga.includes('probeSession !== session'),'ticket157 sem encerrar worker unico');
const sched=readFileSync('assets/scheduler.js','utf8');
ok(sched.includes('Math.min(base, 6)'),'calor lote menor');
ok(manga.includes('? 1152 : 2200'),'calor OCR menor');
console.log(`parcial38-444 ${n}/${n}`);
