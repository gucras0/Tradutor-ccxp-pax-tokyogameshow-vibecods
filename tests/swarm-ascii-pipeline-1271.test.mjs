import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { auditoriaCodigoExternoSuperego }
  from '../assets/manga-page-pipeline.js';

// Swarm ASCII pipeline externa 24/12 19:07: case flip ^0x20 nao
// traduz, checkpoint(label,state) declara confirmed:true sem
// transacao, cache 128 com chave caractere|posicao nunca reusa
// traducao, qwenReview so compara comprimento. Auditoria nomeia.
const estados = ['certo','errado','falta','arquivo-real','entrada',
  'saida','erro-nomeado','teste-sintetico','conta-nao-medida',
  'codigo-corrigido'];
test('pipeline ascii defeitos nomeados', () => {
  const codigo = [
    'const toggled = m.code ^ 0x20; // case flip',
    'checkpoint(label, state) { const cp = { label, ops: this.ops, state, confirmed: true }; }',
    'const cache = new ExactCache(128); const key = ch + "|" + i;',
    'function qwenReview(source, target) { return { reviewer: "QWEN", identical: source === target }; }',
  ].join('\n');
  const a = auditoriaCodigoExternoSuperego({ codigo,
    arquivoReal: 'assets/manga-page-pipeline.js', estados });
  assert.ok(a.defeitos.includes('troca-caixa-nao-traduz'));
  assert.ok(a.defeitos.includes('checkpoint-memoria-fingido'));
  assert.ok(a.defeitos.includes('cache-chave-posicao-inutil'));
  assert.ok(a.defeitos.includes('revisao-qwen-estrutura'));
  assert.equal(a.medido, null);
  assert.equal(a.decisaoPendente, true);
  assert.equal(a.fechamentoBloqueado, true);
});
test('diario entrada pipeline ascii case flip', () => {
  const d = readFileSync(new URL(
    '../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('Swarm ASCII pipeline, troca de caixa'));
  assert.ok(d.includes('checkpoint declarado confirmado'));
});
