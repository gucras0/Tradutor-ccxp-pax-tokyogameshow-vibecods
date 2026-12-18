import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { restoredStageLabel, normalizeSavedStage, normalizeRestoredDetail, novaVersaoDecisao } from '../assets/sensores-ticket.js';
import { cleanForm, progressSnapshot, restoreSnapshot, parsePastedKeys, mergePastedKeys, pastedKeysStatus, readClipboardText } from '../assets/basico.js';

// Print 18/12 12:04: mensagem recursiva já guardada normaliza sem perder contadores.
const recursiva = 'Guardado (não está rodando): última etapa registrada foi "última etapa registrada foi "última etapa registrada foi "tradução interrompida; aperte Retomar.""; aperte Retomar."; aperte Retomar.';
assert.equal(restoredStageLabel(recursiva), 'Guardado (não está rodando): tradução interrompida; aperte Retomar.');
assert.equal(normalizeSavedStage(recursiva), 'tradução interrompida');
let stage = 'tradução interrompida; aperte Retomar.';
for (let i = 0; i < 8; i++) {
  const shown = restoredStageLabel(stage);
  assert.equal(restoredStageLabel(shown), shown, 'restaurar é idempotente');
  stage = normalizeSavedStage(shown);
  assert.equal(stage, 'tradução interrompida', 'salvar de novo não embrulha');
}
assert.equal(normalizeRestoredDetail('lendo a página 21 · 140s nesta etapa · 18 de 511 páginas prontas — continuo; página pronta fica guardada'),
  '18 de 511 páginas prontas — guardado; aperte Retomar.');
const snap = restoreSnapshot(progressSnapshot({ form: { stage: recursiva, detail: 'lendo a página 21 · 140s nesta etapa · 18 de 511 páginas prontas — continuo' },
  parts: { job: ['pronta'] } }));
assert.equal(snap.form.stage, 'tradução interrompida');
assert.match(snap.form.detail, /^18 de 511 páginas prontas/);
assert.deepEqual(snap.parts, { job: ['pronta'] }, 'checkpoint preservado na normalização');
assert.equal(cleanForm({ stage: recursiva }).stage, 'tradução interrompida');

// Atualização: aba antiga avisa sem recarregar com livro/guardado; ativa nunca troca.
assert.equal(novaVersaoDecisao({ atual: '1.1.392', publicada: '1.1.393', running: true }), 'esperar');
assert.equal(novaVersaoDecisao({ atual: '1.1.392', publicada: '1.1.393', extracted: true }), 'avisar');
assert.equal(novaVersaoDecisao({ atual: '1.1.392', publicada: '1.1.393' }), 'atualizar');
assert.equal(novaVersaoDecisao({ atual: '1.1.393', publicada: '1.1.393' }), 'igual');

// Botão tirar aviso: só esconde a caixa; apagar guardado continua separado.
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(index, /id=tirar-aviso-guardado[^>]*>Tirar este aviso</);
assert.match(index, /id=apagar-guardado[^>]*>Apagar guardado</);
assert.match(basico, /tirar-aviso-guardado/);
assert.doesNotMatch(basico.match(/tirar-aviso-guardado[\s\S]{0,700}/)?.[0] || '', /eraseSaved|localStorage\.removeItem\(KEYS|savedParts\.clear|store\.delete/);

// Colar todas: existentes preservadas, duplicata exata só, formatos com prefixo e |.
const existentes = ['gemini:chave-existente-1', 'qwen:sk-existente-1234567890'];
const colado = [
  'gemini:chave-existente-1',
  'groq:gsk_nova1234567890, azure:recurso/gpt-4o:chave-azure-123',
  'vertex:projeto-123/us-central1:ya29.token-123; nec:https://exemplo.invalid/v1|cotomi-fast-v2.0|chave-nec-123',
  'gateway:https://exemplo.invalid/v1|modelo-x|chave-gateway-123',
  'linha sem chave reconhecida',
].join('\n');
const parsed = parsePastedKeys(colado);
assert.equal(parsed.keys.length, 6);
assert.equal(parsed.unrecognized, 1);
const merged = mergePastedKeys(existentes, colado);
assert.deepEqual(merged.keys.slice(0, 2), existentes, 'existentes intactas e na ordem');
assert.equal(merged.added, 5);
assert.equal(merged.duplicates, 1);
assert.equal(merged.unrecognized, 1);
const status = pastedKeysStatus(merged, { saved: true });
assert.match(status, /Entraram 5/); assert.match(status, /1 já estava/); assert.match(status, /1 linha/);
for (const secret of [...existentes, ...merged.addedKeys]) assert.ok(!status.includes(secret), 'status sem valor de chave');
assert.match(index, /id=.colar-chaves.[^>]*>Colar todas as chaves</);
assert.match(basico, /btn\.textContent = 'Adicionar chaves coladas'/);
assert.deepEqual(await readClipboardText({ readText: async () => 'x' }), { ok: true, text: 'x', reason: '' });
assert.equal((await readClipboardText({ readText: async () => { throw new Error('negado'); } })).ok, false);
assert.equal((await readClipboardText(null)).reason, 'sem-suporte');
assert.equal((await readClipboardText({ readText: async () => '  ' })).reason, 'vazia');
console.log('guardado-aviso-chaves-393 ok');
