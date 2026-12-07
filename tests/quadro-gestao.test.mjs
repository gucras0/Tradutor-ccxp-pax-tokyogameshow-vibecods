// Quadro de partes estilo gestão de projeto, código próprio:
// colunas por estado, linha do tempo por páginas, carga dos papéis.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
for (const s of ['Progresso por parte','Linha do tempo','Carga de cada papel','board-columns','board-timeline','board-workload','BOARD_STAGES','BOARD_ROLE'])
  assert.ok(app.includes(s), s);
for (const s of ['pendente','traduzindo','auditando','corrigindo','pronto','planejar','traduzir','auditar','corrigir'])
  assert.ok(app.includes(`'${s}'`), s);
assert.ok(app.includes('flexGrow'), 'linha do tempo proporcional às páginas');
assert.ok(app.includes('pageCounts'), 'carga contada em páginas');
for (const s of ['.board-columns','.board-col','.board-card','.board-timeline','.workload-track','scroll-snap-type'])
  assert.ok(css.includes(s), s);
assert.ok(css.includes('@media(max-width:560px)'), 'Android');
console.log('quadro-gestao ok');
