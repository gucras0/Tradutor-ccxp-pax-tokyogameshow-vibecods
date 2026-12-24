// Ticket #176 (v1.2.17): visao pagina 21/30, etapa 03:15:40Z,
// clique ticket 03:16:44Z (64s) e o log de sessao do ticket nao
// tinha nenhuma linha de espera entre etapa e clique. O heartbeat
// pintava #detalhe (MutationObserver do gravador so olha #etapa)
// e o 'waiting' unificado nao nomeava a etapa. Teto da visao e
// 60s POR TENTATIVA (vlm-layout timeoutMs 60000 + retry girando
// chave), nao teto da etapa: relogio pode passar de 60s.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { esperaEtapaTexto } from '../assets/basico.js';
import { deveRegistrarEsperaTicket, esperaTicketTexto, logEvent }
  from '../assets/terminal.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Throttle: primeira linha aos 15s, depois no maximo 1 a cada 15s.
ok(!deveRegistrarEsperaTicket(14, 100000, 0), 'antes de 15s nao registra');
ok(deveRegistrarEsperaTicket(15, 100000, 0), 'aos 15s registra');
ok(!deveRegistrarEsperaTicket(20, 110000, 100000), '10s depois nao repete');
ok(deveRegistrarEsperaTicket(30, 115000, 100000), '15s depois registra de novo');
ok(deveRegistrarEsperaTicket(64, 164000, 145000), '64s do ticket registra');

// Linha nomeia etapa + segundos, segundos na frente (corte 120 nao apaga).
const linha = esperaTicketTexto('Visão lendo os balões — página 21 de 30…', 64);
ok(/Esperando há 64s/.test(linha), 'segundos nomeados: ' + linha);
ok(/página 21 de 30/.test(linha), 'etapa nomeada: ' + linha);
ok(linha.length <= 120, 'cabe no label da sessao');

// Waiting unificado tambem nomeia a etapa.
ok(/página 21 de 30/.test(logEvent('pt', 'waiting',
  { seconds: 64, what: 'Visão lendo os balões — página 21 de 30…' }, 0)),
  'waiting unificado nomeia etapa');

// Texto da tela: teto por tentativa, sem prometer teto da etapa.
const tela = esperaEtapaTexto('Visão lendo os balões — página 21 de 30…', 64);
ok(/Esperando a visão há 64s/.test(tela), 'relogio 64s');
ok(/teto 60s por tentativa/.test(tela), 'teto por tentativa nomeado');
ok(/além de 60s/.test(tela), 'etapa pode passar de 60s dito');
ok(!/teto 60s:/.test(tela), 'sem teto falso da etapa');

// Fiacao: heartbeat grava no recorder da sessao, sem checkpoint.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
ok(basico.includes('deveRegistrarEsperaTicket(waited'), 'heartbeat usa throttle');
ok(basico.includes("recorder.record({type:'stage',label:esperaTicketTexto(prepWhat,waited)})"),
  'heartbeat grava etapa+segundos na sessao');
ok(basico.includes("logUnified('waiting', { seconds: waited, what: prepWhat"),
  'waiting unificado recebe etapa');
const trecho = basico.slice(basico.indexOf('deveRegistrarEsperaTicket(waited'),
  basico.indexOf('deveRegistrarEsperaTicket(waited') + 320);
ok(!/persistParts/.test(trecho), 'registro de espera sem checkpoint');

console.log(`ticket176-espera-log: ${n}/${n}`);
