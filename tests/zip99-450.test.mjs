import fs from 'node:fs';
import assert from 'node:assert';
const basico=fs.readFileSync('assets/basico.js','utf8');
const manga=fs.readFileSync('assets/manga.js','utf8');
let n=0; const ok=(c,m)=>{assert(c,m);n++};
// ZIP99: checkbox ainda nao montado (import async) desligava a visao
// calado e o OCR lixo fragmentou a pagina. Manga: visao ligada por
// padrao, so desliga com desmarque explicito ou modo restrito.
ok(basico.includes("vision:{enabled:!mR&&!!cleanKey&&$('vlm-layout')?.checked!==false"),'visao so com chave');
ok(!basico.includes("vision:{enabled:!!$('vlm-layout')?.checked"),'sem opt-in silencioso');
ok(manga.includes('Visão do mangá desligada nesta rodada'),'motivo nomeado');
ok(manga.includes('OCR local de reserva leu a página'),'reserva nomeada');
console.log(`zip99-450 ${n}/${n}`);
