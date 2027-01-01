// Gustavo aprovou: delta sem base64 no arrasto, dano 10d6 +
// envio sala, salvar leve. Sem aviso oficial.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync('mesa-livre.html', 'utf8');
assert.match(mesa, /__mesaEstadoLeve/, 'estado leve sem base64');
assert.match(mesa, /semSrc/, 'marca peca sem foto p/ mesclar ao receber');
assert.match(mesa, /final\?window\.__mesaEstado\(\):window\.__mesaEstadoLeve\(\)/,
  'arrasto leve, fim do gesto completo');
assert.match(mesa, /\\d\{1,2\}d\(4\|6\|8\|10\|12\)/, 'dano aceita 10d6');
assert.match(mesa, /__mesaRolagem&&window\.__mesaRolagem\(\{lados:6,resultado:tot,rotulo:"Dano "/,
  'dano enviado para a sala');
assert.match(mesa, /salvarPendente/, 'salvar com debounce, sem travar toque');
assert.ok(!/Pinnacle|RetroPunk/.test(mesa), 'aviso oficial nenhum');
console.log('mesa-delta-dano-12155: ok');
// Externo auditado: aplicar remoto nao ecoa streaming, musica
// so carrega no toque, dano tem teto de dados.
assert.ok(!/__mesaAplicar=d=>\{[^}]*fim\(\)/.test(mesa), 'aplicar remoto sem eco');
assert.equal((mesa.match(/import\("\.\/assets\/musica\.js/g) || []).length, 1,
  'musica nao importa antes do toque');
assert.match(mesa, /qtdDano>50/, 'teto de dados do dano');
