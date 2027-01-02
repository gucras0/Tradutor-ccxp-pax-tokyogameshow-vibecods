// P0 campo v1.2.166: PP-OCR primario le, pula o bloco Tesseract
// if (!bubbles) {...} e o pageEvent final lia tileFailures fora do
// escopo -> ReferenceError e o catch zerava a pagina ja lida.
// tileFailures tem que viver junto de reconhecerMs/tiles, fora do
// bloco, e telemetria quebrada nunca apaga baloes ja lidos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');

// Uma unica declaracao, antes do PP-OCR primario e fora do if (!bubbles).
const declaracoes = [...src.matchAll(/const tileFailures = \[\];/g)];
assert.equal(declaracoes.length, 1, 'tileFailures declarado uma vez so');
const ancora = src.indexOf('ZIP 16:11: reconhecerMs/tiles');
assert.ok(ancora > 0, 'ancora reconhecerMs/tiles existe');
const ppocr = src.indexOf('if (options._ocrIaLeveSession)', ancora);
assert.ok(ppocr > ancora, 'bloco PP-OCR primario depois da ancora');
const decl = declaracoes[0].index;
assert.ok(decl > ancora && decl < ppocr,
  'tileFailures declarado junto de tiles, antes do PP-OCR e fora do if (!bubbles)');

// Uso final continua existindo (telemetria nao foi apagada).
assert.match(src, /partes: tiles\.length, partesFalhas: tileFailures\.length/);

// Catch nao zera pagina ja lida: preservacao nomeada antes de zerar.
const falha = src.indexOf("pageEvent(pageNumber, 'falha'");
assert.ok(falha > 0, 'catch de falha da pagina existe');
const trechoCatch = src.slice(falha, falha + 1600);
assert.match(trechoCatch, /jaLida/,
  'catch confere pagina ja lida antes de zerar');
assert.doesNotMatch(trechoCatch,
  /ocrFailures\.push\(`Página \$\{pageNumber\}: \$\{reason\}`\);\s*\n\s*pageBubbles\[index\] = \[\];/,
  'catch nao zera pageBubbles incondicionalmente');

console.log('tilefailures-ppocr-p0-165 ok');
