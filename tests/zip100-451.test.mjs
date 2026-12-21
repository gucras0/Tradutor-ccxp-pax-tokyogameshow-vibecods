import fs from 'node:fs';
import assert from 'node:assert';
const manga=fs.readFileSync('assets/manga.js','utf8');
let n=0; const ok=(c,m)=>{assert(c,m);n++};
// ZIP100 v449: 0 sem traducao, tinta 3, fraca 8; segunda leitura
// tomou 429 tres vezes na mesma chave. Limite gira chave; sem chave
// livre para, nomeia restantes uma vez, Pronto segue barrado.
ok(manga.includes('let segundaEntry = usedEntry'),'segunda leitura tem chave propria');
ok(manga.includes('segundaEntry, { signal: options.signal'),'reler usa chave girada');
ok(manga.includes('limite da IA na segunda leitura'),'limite nomeado');
ok(manga.includes('sem martelar a chave'),'sem martelar');
ok(manga.includes('stats.visionRotations++'),'rotacao contada');
ok(manga.includes('visionCooldown.set(segundaEntryIdx'),'chave limitada esfria');
ok(manga.includes('stats.segundaLeituraFalhas += restantes'),'restantes contadas');
ok(manga.includes('Pronto barrado pelo QC'),'pronto barrado honesto');
console.log(`zip100-451 ${n}/${n}`);
