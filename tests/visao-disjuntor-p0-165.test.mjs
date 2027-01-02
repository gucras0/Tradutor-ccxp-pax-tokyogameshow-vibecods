// P0 campo v1.2.166: visao falhou sistemicamente paginas 36-55,
// vinte segundas chances rapidas, uma chamada por pagina. Erro
// sistemico repetido (auth/billing/http/429/5xx/rede) abre
// disjuntor: paginas restantes vao direto p/ OCR local nomeado,
// sem gastar chamada; sucesso zera; erro de conteudo da pagina
// (sem balao) nao abre disjuntor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaVisionCircuitStep } from '../assets/manga.js';

const sig = { code: 'http', status: 400, provider: 'p', model: 'm' };
let s = { consecutivas: 0, aberto: false, assinatura: null };
s = mangaVisionCircuitStep(s, { tipo: 'falha', ...sig });
assert.equal(s.aberto, false, '1 falha nao abre');
s = mangaVisionCircuitStep(s, { tipo: 'falha', ...sig });
assert.equal(s.aberto, false, '2 falhas nao abre');
s = mangaVisionCircuitStep(s, { tipo: 'falha', ...sig });
assert.equal(s.aberto, true, '3 falhas sistemicas iguais abrem');
assert.match(s.assinatura, /code=http status=400 provider=p model=m/);

// Sucesso zera antes de abrir.
let t = { consecutivas: 0, aberto: false, assinatura: null };
t = mangaVisionCircuitStep(t, { tipo: 'falha', ...sig });
t = mangaVisionCircuitStep(t, { tipo: 'falha', ...sig });
t = mangaVisionCircuitStep(t, { tipo: 'sucesso' });
assert.equal(t.consecutivas, 0);
t = mangaVisionCircuitStep(t, { tipo: 'falha', ...sig });
assert.equal(t.aberto, false, 'sucesso no meio nao acumula');

// Erro de conteudo da pagina nao e sistemico.
let u = { consecutivas: 0, aberto: false, assinatura: null };
for (let i = 0; i < 5; i++)
  u = mangaVisionCircuitStep(u, { tipo: 'falha', code: 'sem-balao-valido', status: 0 });
assert.equal(u.aberto, false, 'sem-balao nao abre disjuntor');
assert.equal(u.consecutivas, 0);

// Assinatura diferente recomeca contagem (nao mistura causas).
let v = { consecutivas: 0, aberto: false, assinatura: null };
v = mangaVisionCircuitStep(v, { tipo: 'falha', ...sig });
v = mangaVisionCircuitStep(v, { tipo: 'falha', ...sig });
v = mangaVisionCircuitStep(v, { tipo: 'falha', code: 'auth', status: 401, provider: 'p', model: 'm' });
assert.equal(v.aberto, false);
assert.equal(v.consecutivas, 1);

// Ligacao no caminho real: disjuntor consultado antes de chamar,
// segunda chance pulada com disjuntor aberto, nota sanitizada.
const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(src, /visionCircuit\.aberto/, 'caminho real consulta disjuntor');
assert.match(src, /VISAO_DISJUNTOR_ABERTO/, 'abertura nomeada no log');
assert.match(src, /visionSecondChancesPuladas/, 'segunda chance pulada contada');

console.log('visao-disjuntor-p0-165 ok');
