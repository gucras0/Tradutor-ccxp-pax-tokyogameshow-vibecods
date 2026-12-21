// Ticket #163 (v448): visao pagina 1 de 1 por 53s sem relogio
// visivel (teto 60s nao tinha chegado), Parar->Retomar repetia
// erro de fechamento (17-19s > teto antigo 15s), 4 toques em
// Prova local sem resposta. prev=ERR_SUDDEN_DEATH era historico
// da sessao anterior; code atual era STATE_USER_STOPPED.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { esperaEtapaTexto, fechamentoRetomarTexto, decisaoCliqueTraduzir }
  from '../assets/basico.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

ok(/Esperando a visão há 53s/.test(esperaEtapaTexto('Visão lendo os balões — página 1 de 1…', 53)), 'relogio visao 53s');
ok(/teto 60s/.test(esperaEtapaTexto('Visão lendo os balões', 53)), 'teto nomeado');
ok(/gira a chave ou entra a reserva/.test(esperaEtapaTexto('Visão lendo os balões', 61)), 'proximo passo nomeado');
ok(/não está parada em silêncio/.test(esperaEtapaTexto('detectando…', 9)), 'etapa generica com relogio');
ok(/Retomar já está na fila/.test(fechamentoRetomarTexto(18)), 'fila nomeada 18s');
ok(/sem apertar de novo/.test(fechamentoRetomarTexto(18)), 'sem novo toque');
ok(decisaoCliqueTraduzir({ phase: 'fechando', running: false }) === 'enfileirar-retomar', 'fechando enfileira');
ok(decisaoCliqueTraduzir({ phase: 'preparando', running: false }) === 'ja-preparando', 'preparando nao duplica');
ok(decisaoCliqueTraduzir({ phase: 'rodando', running: true }) === 'parar', 'rodando para');
ok(decisaoCliqueTraduzir({ phase: '', running: false }) === 'comecar', 'livre comeca');

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
ok(basico.includes('waitMs: activeRunLockRelease ? 120000 : 0'), 'fechamento espera 120s, nao 15s');
ok(basico.includes("esperaEtapaTexto(prepWhat, waited)"), 'heartbeat pinta detalhe');
ok(basico.includes('retomarNaFila'), 'fila de retomar ligada');
ok(!basico.includes('espera um instante e aperta Retomar de novo'), 'erro repetido removido');

const modelo = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
ok(modelo.includes('Provando neste aparelho…'), 'prova local feedback imediato');
ok(modelo.includes('prova-webgpu-timeout-5s'), 'prova local teto nomeado');
ok(modelo.includes('btnP.disabled = true'), 'prova local sem toque repetido');

console.log(`ticket163-449: ${n}/${n}`);
