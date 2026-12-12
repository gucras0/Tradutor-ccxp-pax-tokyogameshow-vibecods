// 1.1.56 campo: 186s "preparing on this device", nenhum despacho,
// log só com heartbeat genérico. Causa: extração iniciada na
// restauração sem onProgress; auto-referência recebia a Promise em
// voo sem progresso. Agora: fan-out de ouvintes + última página na
// hora, auto-ref em fatias com progresso, heartbeat nomeia a etapa.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';
import { selfReferenceTerms, selfReferenceTermsAsync } from '../assets/basico.js';
import { logEvent } from '../assets/terminal.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// auto-ref assíncrona: mesmo resultado, progresso página a página
const pages = Array.from({ length: 45 }, (_, i) =>
  i === 0 ? 'Glossário\nStrength,Força\nAgility,Agilidade\n' : `Página ${i} texto comum.`);
const seen = [];
const asyncTerms = await selfReferenceTermsAsync(api, pages, 'livro.pdf',
  (done, total) => seen.push([done, total]));
assert.deepEqual(asyncTerms, selfReferenceTerms(api, pages, 'livro.pdf'));
assert.deepEqual(seen, [[20, 45], [40, 45], [45, 45]], 'progresso em fatias: ' + JSON.stringify(seen));

// heartbeat de preparo nomeia onde está (página), pt/en, sanitizado
assert.match(logEvent('en', 'preparing',
  { seconds: 186, what: 'Lendo o original como referência… — página 120 de 294' }, 0),
  /preparing on this device 186s.*página 120 de 294/);
assert.match(logEvent('pt', 'preparing', { seconds: 30, what: 'Extraindo… Página 9 de 294' }, 0),
  /preparando neste aparelho 30s.*Página 9 de 294/);

// fiação: fan-out + replay da última página + runOne com progresso
const basico = read('assets/basico.js');
assert.match(basico, /entry\.listeners\.add\(onProgress\)/);
assert.match(basico, /if \(entry\.last\) \{ try \{ onProgress\(entry\.last\)/);
assert.match(basico, /selfReferenceTermsAsync\(api, doc\.pages/);
assert.match(basico, /logUnified\('preparing', \{ seconds: waited, what: prepWhat, heapMB:/);
assert.doesNotMatch(basico, /await extractingMap\.get\(book\)/,
  'ninguém espera extração sem progresso');
console.log('campo-1156 extração com progresso + heartbeat nomeado ok');
