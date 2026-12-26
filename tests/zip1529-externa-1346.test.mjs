import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateMangaVisionBubbles } from '../assets/vlm-layout.js';
import { sfxNotaLixoPt } from '../assets/manga-page-pipeline.js';
const s = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
// p.12: box_2d pagina inteira fundindo dois baloes
const r = validateMangaVisionBubbles({ bubbles: [
  { text: 'マルくん よっしゃあ', translation: 'Maru, beleza',
    type: 'fala', box_2d: [0,0,1000,1000], confidence: 0.95 }] },
  626, 900, { targetLanguage: 'português brasileiro' });
assert.equal(r.bubbles[0].caixaPaginaInteira, true);
assert.equal(r.salvagedReasons['caixa-pagina-inteira'], 1);
assert.match(s, /isWeakBubble = b => !!b\.caixaPaginaInteira/);
// SFX Qwen lixo do ZIP 15:29
for (const lixo of ['GOSTA','Gasserão','GÁS GÁS','GAGA SIA','Dadau'])
  assert.equal(sfxNotaLixoPt(lixo, 'português brasileiro'), true, lixo);
for (const bom of ['Pá, pá, pá','Mexendo-se','Tamanho grande!!','Vapt'])
  assert.equal(sfxNotaLixoPt(bom, 'português brasileiro'), false, bom);
assert.match(s, /localPuladosSfxVisao/);
// logo p.1: nota de titulo nao apaga
assert.match(s, /titulo-nota-nao-apaga-logo/);
console.log('zip1529-externa-1346 ok');
