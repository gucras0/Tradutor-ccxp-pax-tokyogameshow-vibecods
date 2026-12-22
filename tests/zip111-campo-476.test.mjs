import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isMangaInvariantText } from '../assets/manga-invariante.js';
import { limparTraducaoOnomatopeia } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
// ZIP campo v475 p6: URL contada eco-ia/sem traducao
ok(isMangaInvariantText('https://www.shonenjump.com/'),'URL invariante');
ok(isMangaInvariantText('www.exemplo.com.br'),'www invariante');
// SFX traducao com CJK/caixa: Zu...m limpo, sem japones renderizado
ok(limparTraducaoOnomatopeia('Zu│││ーーm...')==='Zum...','sfx limpo: '+limparTraducaoOnomatopeia('Zu│││ーーm...'));
ok(!/[\u3040-\u30ff\u4e00-\u9fff│]/.test(limparTraducaoOnomatopeia('Gu│ーーn')),'sfx sem CJK');
ok(limparTraducaoOnomatopeia('Bum!!')==='Bum!!','sfx normal intacto');
// QC pixels nao barra nomeando 0 tinta (residuo ja nomeado a parte)
const src=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
ok(src.includes('pixelFalhas.filter(q => (q.sobrou || []).length > 0)'),'qc pixels so com tinta');
ok(src.includes('limparTraducaoOnomatopeia(b.translation)'),'fiacao sfx na traducao final');
console.log('zip111-campo-476: '+n+'/'+n);
