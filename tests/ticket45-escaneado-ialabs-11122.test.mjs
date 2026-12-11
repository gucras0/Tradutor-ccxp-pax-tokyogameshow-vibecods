// Ticket #45 (1.1.120, campo): D6 escaneado — só a licença 81-83
// tinha camada de texto (firstPage=81, selfMatch=2/2, placed=8530),
// páginas 1-80 vazias, PDF branco, "11/11 prontas" de marcador-só.
// Causa: pré-extração local ao adicionar/restaurar (IA Labs só na
// rodada) reusada na rodada + cache/checkpoint envenenados.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scannedMajority, usableCachedExtracted, extractedCacheRecord,
  savedPartsInfo, countTranslatedParts, translateBasic } from '../assets/basico.js';
import { applyPreTranslations, orderProof } from '../assets/diagrama.js';

// 83 páginas: 80 vazias + 3 de licença com texto.
const pages = Array.from({ length: 83 }, (_, i) =>
  i >= 80 ? 'Open Game License designation of product identity '.repeat(30) : '');
assert.equal(scannedMajority(pages), true, 'maioria escaneada detectada');
assert.equal(scannedMajority(pages, 0.7), true);
assert.equal(scannedMajority(['texto '.repeat(50), 'outro '.repeat(50),
  'mais '.repeat(50), 'fim '.repeat(50)]), false, 'livro com texto não é escaneado');
assert.equal(scannedMajority(['', '']), false, 'livro curto não julga');

// Cache envenenado não volta nem é gravado.
assert.equal(usableCachedExtracted({ v: 1, pages, layoutPages: [] }), null,
  'cache escaneado vazio descartado');
assert.equal(extractedCacheRecord({ pages, layoutPages: [] }), null,
  'escaneado vazio não entra no cache');
const good = Array.from({ length: 10 }, () => 'texto da página '.repeat(40));
assert.ok(usableCachedExtracted({ v: 1, pages: good, layoutPages: [] }),
  'cache com texto continua valendo');

// Checkpoint marcador-só não conta pronta e não bloqueia fonte cheia.
assert.equal(savedPartsInfo(['<!-- página 1 -->\n<!-- página 2 -->', 'tradução real aqui']).parts, 1);
assert.equal(countTranslatedParts({ parts: [
  { translation: '<!-- página 1 -->' }, { translation: 'texto' }] }), 1);
const project = { pages: good, parts: [
  { index: 0, start: 1, end: 8, source: 'Original text '.repeat(80), translation: '' },
  { index: 1, start: 9, end: 10, source: 'License text '.repeat(80), translation: '' }] };
applyPreTranslations(project, [
  '<!-- página 1 -->\n<!-- página 2 -->',
  '<!-- página 9 -->\nLicença traduzida de verdade, com texto bastante para contar como pronta aqui.']);
assert.equal(project.parts[0].translation, '',
  'marcador-só com fonte cheia (OCR leu) não entra: parte volta pra IA');
assert.ok(project.parts[1].translation.includes('Licença traduzida'),
  'tradução real do checkpoint continua entrando');
assert.equal(orderProof(project).readyParts, 1, 'prova não conta marcador-só');

// 1.1.145: translateBasic tenta OCR automático sozinho; se não
// reconhecer, para honesto sem mandar ninguém a Mais opções.
const api = {
  extractPdfDocument: async () => ({ pages, layoutPages: [], pageSizes: [] }),
  scannedPageNumbers: p => p.map((t, i) => t.trim().length < 20 ? i + 1 : 0).filter(Boolean),
  mergeOcrPages: (pagesIn, ocr) => ({ pages: pagesIn, ocrPages: [], failed: ocr.failed }),
  createProject: () => { throw new Error('não devia criar projeto'); },
};
await assert.rejects(
  translateBasic(api, { book: { name: 'D6.pdf' }, key: '', language: 'português brasileiro' },
    { ocrPagesFn: async () => ({ failed: [1, 2, 3] }) }),
  /leitura automática não reconheceu/,
  'escaneado tenta automático e para honesto sem Pronto');

// Fiação na tela: pré-extração escaneada reextrai na rodada com IA
// Labs; chave Gemini vale em qualquer linha, não só a principal.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /scannedMajority\(doc\.pages\)[\s\S]{0,1600}extractingMap\.delete\(book\)/,
  'rodada reextrai escaneado com IA Labs em vez de reusar doc vazio');
assert.match(basico, /allKeyRaws\(\)\.some\(k => labs\.parseGeminiKey\(k\)\)/,
  'chave Gemini em qualquer linha liga a IA Labs');
assert.match(basico, /allKeyRaws\(\)\.map\(k => labs\.parseGeminiKey\(k\)\)\.find\(Boolean\)/,
  'extração IA Labs usa a chave Gemini de qualquer linha');
console.log('ticket45 escaneado/IA Labs 1.1.122 ok');
