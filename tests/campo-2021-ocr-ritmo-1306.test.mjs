import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const manga = await import('../assets/manga.js');
const term = await import('../assets/terminal.js');
// Campo 20:21: releitura vertical nao relê pagina inteira quando
// fragmentos ocupam area menor; recorte uniao com margem.
const frag = Array.from({length:6},(_,i)=>({ text:'あ い う え', confidence:40,
  bbox:{x0:700,y0:100+i*90,x1:780,y1:150+i*90} }));
const plano = manga.planReleituraVertical(frag, 1000, 1400);
assert.equal(plano.reler, true);
assert.ok(plano.crop.width < 300, 'recorte estreito');
assert.ok(plano.crop.height < 700, 'recorte nao e pagina inteira');
assert.ok(plano.areaRatio < 0.25);
assert.ok(plano.timeoutMs < 30000, 'timeout proporcional ao recorte');
// ETA nao diz 1s com etapa parada ha 25s e trabalho restante.
let agora = 0;
const tracker = term.createTracker({ now: () => agora });
tracker.setJob('manga', { total: 36 });
for (let p=1;p<=35;p++){ agora += 100; tracker.doneUpTo('manga', p, 36); }
agora += 25000;
const snap = tracker.snapshot('manga');
assert.ok(snap.eta[1] >= 25, 'ETA piso pela idade da etapa: '+snap.eta);
const src = readFileSync(new URL('../assets/manga.js', import.meta.url),'utf8');
assert.match(src, /planReleituraVertical\(bubbles/);
assert.doesNotMatch(src, /releitura vertical dos balões',\s*\(\) => session\.recognize\(pre\.canvas/);
console.log('campo-2021-ocr-ritmo-1306 ok');
