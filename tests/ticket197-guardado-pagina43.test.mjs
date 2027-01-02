import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { restoredStageLabel, normalizeRestoredDetail } from '../assets/sensores-ticket.js';

// Ticket #197 (v1.2.167): OCR na página 43 de 55, aba reabriu e o
// guardado mostrou detalhe vivo "carregando o motor OCR · página 1
// de 55 · 1s nesta etapa" — parecia recomeço do zero. Restaurado
// não é trabalho vivo: relógio/página da sessão morta não continua,
// e a página da interrupção fica nomeada para Retomar sem fingir.
assert.equal(
  normalizeRestoredDetail('carregando o motor OCR · página 1 de 55 · 1s nesta etapa'),
  'guardado; aperte Retomar.');
assert.equal(
  normalizeRestoredDetail('ppocr-primario · página 43 de 55 · 25s nesta etapa — continuo; se travar, limite nomeado'),
  'guardado; aperte Retomar.');
// Contador de prontas continua sendo a única contagem restaurada.
assert.equal(
  normalizeRestoredDetail('lendo · 140s nesta etapa · 18 de 511 páginas prontas — continuo'),
  '18 de 511 páginas prontas — guardado; aperte Retomar.');
// Detalhe sem marcador vivo não é apagado.
assert.equal(normalizeRestoredDetail('parcial honesto: 2 páginas precisam de revisão'),
  'parcial honesto: 2 páginas precisam de revisão');

// Etapa interrompida nomeia a página guardada (stage ou detail).
assert.equal(
  restoredStageLabel('Lendo os balões (OCR)', 'ppocr-primario · página 43 de 55 · 1s nesta etapa'),
  'Guardado (não está rodando): tradução interrompida na página 43 de 55; aperte Retomar.');
assert.equal(
  restoredStageLabel('Lendo os balões (OCR) — página 43 de 55'),
  'Guardado (não está rodando): tradução interrompida na página 43 de 55; aperte Retomar.');
// Idempotente: restaurar o rótulo mostrado não embrulha nem perde a página.
const shown = restoredStageLabel('Lendo os balões (OCR)', 'página 43 de 55');
assert.equal(restoredStageLabel(shown), shown);
// Sem página conhecida, rótulo antigo permanece (não inventa número).
assert.equal(restoredStageLabel('Traduzindo…'),
  'Guardado (não está rodando): tradução interrompida; aperte Retomar.');

// Fiação real: restaurar passa o detail guardado ao rótulo.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes('restoredStageLabel(form.stage, form.detail)'),
  'restore nomeia a página a partir do detail guardado');
// Raiz: etapa nova também salva o form (throttle 2s), senão o
// detalhe guardado fica preso no começo da rodada.
assert.match(basico, /if \(stageNovo\) \{ persistParts\(false\)[\s\S]{0,600}saveProgress\(\); \}/,
  'stageNovo salva form junto do checkpoint');
console.log('ticket197-guardado-pagina43 ok');
