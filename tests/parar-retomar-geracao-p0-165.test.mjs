// Campo 22:14:14 Parar, 22:14:18 Retomar sozinho desfaz o toque;
// progresso preso alternando 18/91%. Causa: retomarNaFila era um
// booleano sem dono/geracao — toque durante o fechamento (botao
// ainda pintado "Parar" ate o persist terminar) enfileirava o
// Retomar automatico, sem jeito de cancelar; e o onStage da rodada
// velha pintava etapa/barra por cima da rodada nova.
// Correcao: token de geracao puro — Parar cancela o Retomar
// automatico e invalida a geracao; resultado tardio da geracao
// velha e descartado; progresso so anda pra frente por fase.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarControleGeracao, decisaoCliqueTraduzir }
  from '../assets/basico.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.equal(a, b, m); n++; };

// 1) Parar cancela Retomar automatico ja enfileirado.
{
  const c = criarControleGeracao();
  const token = c.novaGeracao();
  eq(c.enfileirarRetomar(token), true, 'enfileira na geracao atual');
  eq(c.retomarNaFila(), true, 'fila armada');
  c.parar();
  eq(c.retomarNaFila(), false, 'parar cancela retomar automatico');
  eq(c.consumirRetomar(), false, 'nada pra consumir depois do parar');
}

// 2) Resultado tardio da geracao velha e descartado; o da nova vale.
{
  const c = criarControleGeracao();
  const velho = c.novaGeracao();
  c.parar(); // 22:14:14
  eq(c.geracaoSubstituida(velho), false, 'parada sem substituta fecha honesto (saidas guardadas)');
  const novo = c.novaGeracao(); // Retomar manual depois
  eq(c.geracaoSubstituida(velho), true, 'substituida pela nova: tardio descartado');
  eq(c.geracaoSubstituida(novo), false, 'geracao nova nao e substituida');
  eq(c.aceitaResultado(velho), false, 'resultado tardio velho descartado');
  eq(c.aceitaResultado(novo), true, 'resultado da geracao nova aceito');
  eq(c.enfileirarRetomar(velho), false, 'geracao velha nao enfileira retomar');
  eq(c.retomarNaFila(), false, 'fila nao ressuscita pela geracao velha');
}

// 3) Toque com Retomar ja na fila cancela (escape do toque errado);
//    sem fila, toque no fechamento enfileira como antes (#163).
eq(decisaoCliqueTraduzir({ phase: 'fechando', running: false, retomarNaFila: true }),
  'cancelar-retomar', 'segundo toque cancela o retomar automatico');
eq(decisaoCliqueTraduzir({ phase: 'fechando', running: false, retomarNaFila: false }),
  'enfileirar-retomar', 'fechando sem fila enfileira');
eq(decisaoCliqueTraduzir({ phase: 'rodando', running: true }), 'parar', 'rodando para');

// 4) Fila consome uma vez so; cancelar manual tambem desarma.
{
  const c = criarControleGeracao();
  c.novaGeracao();
  eq(c.enfileirarRetomar(), true, 'enfileira geracao atual por padrao');
  eq(c.consumirRetomar(), true, 'consome uma vez');
  eq(c.consumirRetomar(), false, 'nao consome duas vezes');
  c.enfileirarRetomar();
  eq(c.cancelarRetomar(), true, 'cancelar desarma a fila');
  eq(c.retomarNaFila(), false, 'fila vazia apos cancelar');
}

// 5) Progresso monotonico por fase: 18 -> 50 -> tardio 18 nao volta;
//    reparo 91, traducao tardia 18 nao derruba pra 18 (preso 18/91);
//    geracao velha nao pinta (null); geracao nova recomeca do seed.
{
  const c = criarControleGeracao();
  const token = c.novaGeracao();
  eq(c.progressoMonotonico(token, 'traducao', 18), 18, 'traducao comeca 18');
  eq(c.progressoMonotonico(token, 'traducao', 50), 50, 'traducao anda');
  eq(c.progressoMonotonico(token, 'traducao', 18), 50, 'tardio 18 nao volta');
  eq(c.progressoMonotonico(token, 'reparo', 91), 91, 'reparo 91');
  eq(c.progressoMonotonico(token, 'traducao', 18), 91, 'fase velha nao derruba 91 pra 18');
  eq(c.progressoMonotonico(token, 'extracao', 5), 91, 'extracao tardia nao volta');
  eq(c.progressoMonotonico(token, 'reparo', 999), 100, 'teto 100');
  c.parar();
  eq(c.progressoMonotonico(token, 'traducao', 18), null, 'geracao parada nao pinta progresso');
  const novo = c.novaGeracao();
  eq(c.progressoMonotonico(novo, 'traducao', 18), 18, 'geracao nova nao fica presa no 91 velho');
  eq(c.progressoMonotonico(novo, 'traducao', NaN), 18, 'NaN nao derruba nem inventa');
}

// 6) Fiacao real no basico.js (nao so a funcao pura):
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const stopIdx = basico.indexOf('const stopNow');
ok(stopIdx > 0, 'stopNow existe');
const stopTrecho = basico.slice(stopIdx, stopIdx + 1400);
ok(stopTrecho.includes('controleGeracao.parar()'), 'stopNow cancela geracao/fila');
ok(stopTrecho.indexOf('controleGeracao.parar()') < stopTrecho.indexOf('persistParts(true)'),
  'parar cancela antes de esperar o persist');
ok(stopTrecho.indexOf('paintRetomar()') < stopTrecho.indexOf('persistParts(true)'),
  'botao repinta Retomar na hora, nao fica Parar durante o persist');
ok(basico.includes('aceitaResultado(tokenRodada)'), 'onStage/heartbeat descartam geracao velha');
ok(basico.includes('progressoMonotonico(tokenRodada'), 'barra usa progresso monotonico');
ok(basico.includes('controleGeracao.consumirRetomar()'), 'loop consome fila pela geracao');
ok(!/\bretomarNaFila = (true|false)/.test(basico), 'sem booleano solto retomarNaFila');

console.log(`parar-retomar-geracao-p0-165: ${n}/${n}`);
