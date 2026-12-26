import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caixaDoTexto } from '../assets/manga-reconstrucao-textura.js';
const s = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
// ZIP 15:29 v1.2.89: visao guardada 33/33 retornava antes do
// upscale-chegada; upscale nao aplicado 33/33 no Retomar.
assert.match(s, /upscale-chegada-guardado-retomar/);
assert.ok(s.indexOf('upscale-chegada-guardado-retomar') <
  s.indexOf('const vision = options.vision'),
  'upscale na chegada antes da visao/guardado');
// Caixas guardadas (coords da pagina original) reescalam para a
// pagina ampliada; sem isso o desenho sairia no canto.
assert.match(s, /escalarBaloesGuardadosUpscale/);
// Print 15:31: balao refinado com japones vivo dentro (bbox da
// visao truncado); limpeza usa o interior provado do balao.
assert.match(s, /caixaLimpezaBalao/);
// Print 15:31 p.9: coluna fina 30x52, glifo acima do bbox filtrado
// como desenho e QC mediu so dentro da caixa truncada.
const c = caixaDoTexto({ x0: 225, y0: 720, x1: 255, y1: 772 });
assert.ok(c.y0 <= 720 - 24, `caixa fina vertical alarga eixo longo: y0=${c.y0}`);
assert.ok(c.x0 <= 225 - 12, `eixo curto alarga: x0=${c.x0}`);
console.log('zip1529-upscale-guardado-1345 ok');
