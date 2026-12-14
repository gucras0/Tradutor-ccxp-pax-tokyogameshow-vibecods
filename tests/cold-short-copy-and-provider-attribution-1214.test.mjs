import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { untranslatedIssues } from '../assets/api.js';

// Campo 14/12: sentença real de 35 caracteres não pode escapar do QA
// apenas por ser curta. Ficha/tabela continua protegida pela classificação.
const short = 'Hello world. The blue door is open.';
assert.equal(short.length, 35);
assert.ok(
  untranslatedIssues(short, short, 'guarani', 'inglês').length,
  'cópia de 35 caracteres escapou do QA'
);

const ficha = 'STR 18 DEX 14 CON 16 | HP 42 | AC 15';
assert.deepEqual(
  untranslatedIssues(ficha, ficha, 'guarani', 'inglês'),
  [],
  'ficha curta idêntica foi tratada como texto corrido'
);

// Tabela curta em cirílico idêntica é ficha, não texto corrido
// (fixture benchmark ucraniano-uah-tabela; classify não via cirílico).
const tabela = '# Розділ 1\n\n| Місто | Сума |\n|---|---|\n| Харків | 150 ₴ |';
assert.deepEqual(
  untranslatedIssues(tabela, tabela, 'ucraniano', ''),
  [],
  'tabela cirílica curta foi tratada como texto corrido'
);

assert.deepEqual(
  untranslatedIssues(short, short, 'inglês', 'inglês'),
  [],
  'mesma língua não deve acusar cópia'
);

// Atribuição: quem respondeu (ttft/stream/done) atualiza a prévia e o
// progresso final; despacho/erro de quem falhou NÃO sobrescreve.
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, /actualCall/, 'actualCall ausente');
assert.match(api, /api-ttft[\s\S]{0,120}api-stream[\s\S]{0,120}api-done|RESPONDER_KINDS/,
  'actualCall deve atualizar só em evento de quem respondeu');
assert.ok((api.match(/actualCall\.provider/g) || []).length >= 2,
  'prévia e progresso final devem usar actualCall');

console.log('cold-short-copy-and-provider-attribution ok');
