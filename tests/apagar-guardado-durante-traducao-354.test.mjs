import assert from 'node:assert/strict';
import fs from 'node:fs';
import { eraseSavedRunDecision } from '../assets/ocr-rota.js';

// Apagar guardado durante a tradução: rodando, fechando (Parar
// apertado mas a rodada ainda grava o checkpoint) e apagando
// (segundo toque) barram; parado de verdade libera.
let d = eraseSavedRunDecision({ running: true });
assert.equal(d.allowed, false, 'rodando não apaga');
assert.equal(d.reason, 'rodando');
assert.match(d.message, /nada foi apagado/i);

d = eraseSavedRunDecision({ running: false, closing: true });
assert.equal(d.allowed, false, 'fechando/gravando não apaga');
assert.equal(d.reason, 'fechando');
assert.match(d.message, /nada foi apagado/i);

d = eraseSavedRunDecision({ erasing: true });
assert.equal(d.allowed, false, 'segundo toque não apaga em paralelo');
assert.equal(d.reason, 'apagando');

d = eraseSavedRunDecision({ erasing: true, running: true });
assert.equal(d.reason, 'rodando', 'rodando não fica mascarado pelo apagando');

d = eraseSavedRunDecision({});
assert.equal(d.allowed, true, 'parado libera');
assert.equal(d.reason, 'parado');

// Fiação no basico.js: a decisão recebe o fechamento real
// (activeRunLockRelease), o apagar marca erasingSaved, solta o
// lock no finally, o Traduzir não começa no meio do apagar e
// gravação em voo não ressuscita o guardado apagado.
const basico = fs.readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const handler = basico.slice(basico.indexOf("$('apagar-guardado').addEventListener"));
const handlerBody = handler.slice(0, handler.indexOf('\n  });'));
assert.match(handlerBody, /eraseSavedRunDecision\(\{ running, closing: !!activeRunLockRelease, erasing: erasingSaved \}\)/,
  'handler decide com rodando+fechando+apagando');
assert.match(handlerBody, /erasingSaved = true/, 'apagar marca o estado');
assert.match(handlerBody, /finally \{[^}]*erasingSaved = false;[^}]*releaseEraseLock\?\.\(\)/,
  'finally limpa o estado e solta o lock mesmo se o apagar falhar');
assert.match(handlerBody, /eraseGeneration\+\+/, 'apagar invalida gravação em voo');
assert.match(handlerBody, /clearTimeout\(saveTrailingTimer\)/, 'trailing agendado não ressuscita');

assert.match(basico, /if \(erasingSaved\) \{ naoComecou\('Apagando o guardado/,
  'Traduzir não começa no meio do apagar');
assert.match(basico, /const gen = eraseGeneration;[\s\S]{0,900}if \(gen !== eraseGeneration\) return;/,
  'writeCheckpointRecords desiste se o guardado foi apagado no meio');

console.log('apagar-guardado-durante-traducao-354 OK');
