// ZIP campo 26/12 11:53 (v1.2.85): 36 paginas, 348 baloes, 187
// pintados, 70 nota, 91 preservados, residuo barrando 60. Pagina 1
// voltou com arte (nota gigante nao apaga mais), mas 28 pintados
// sairam com limposPixels=0 e residuo nao medido: caixa fina da
// visao (p.9 balao 6: bbox 11x74) gerava cobertura de 15px e o
// japones vertical ficou vivo ao lado do portugues. Causa: alvo da
// cobertura era lineBox+2 e caixaDoTexto expandia so 10px no eixo
// curto, embora a mascara do plano ja alargue 12px. Correcao:
// cobertura e caixa do texto alargam no eixo curto como a mascara;
// erro de limpeza e nomeado em bubble.limpezaErro, nunca calado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaJapaneseCoverRects, planMangaCleanRects }
  from '../assets/manga.js';
import { caixaDoTexto }
  from '../assets/manga-reconstrucao-textura.js';
const bubble = { type: 'fala', text: 'わーきれい',
  bbox: { x0: 492.036, y0: 369, x1: 503.304, y1: 442.8 },
  bboxOriginal: { x0: 492.036, y0: 369, x1: 503.304, y1: 442.8 },
  lineBoxes: [{ x0: 492.036, y0: 369, x1: 503.304, y1: 442.8 }] };
const plan = { maskRects: [{ x: 480.036, y: 355, width: 35.268, height: 132.08 }] };
const clean = planMangaCleanRects(bubble, plan, 626, 900);
const cover = mangaJapaneseCoverRects(bubble, clean);
assert.ok(cover.length, 'cobertura existe');
assert.ok(Math.max(...cover.map(r => r.width)) >= 35,
  `cobertura alarga como a mascara, nao 15px: ${JSON.stringify(cover)}`);
const caixa = caixaDoTexto(bubble.bboxOriginal);
assert.ok(caixa.x1 - caixa.x0 >= 55,
  `caixa do texto fino alarga no eixo curto: ${JSON.stringify(caixa)}`);
// Caixa normal nao muda de comportamento: folga proporcional.
const normal = caixaDoTexto({ x0: 100, y0: 100, x1: 200, y1: 180 });
assert.equal(normal.x0, 80); assert.equal(normal.y1, 200);
// Erro de limpeza nomeado, nao catch calado.
const fonte = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(fonte, /bubble\.limpezaErro =/);
console.log('zip1153-caixa-fina-1339 ok');
