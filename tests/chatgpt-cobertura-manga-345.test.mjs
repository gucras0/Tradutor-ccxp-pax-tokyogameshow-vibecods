import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarizeMangaAudit, comicInfoXml } from '../assets/manga.js';

// Auditoria da resposta ChatGPT (16/12 21:59): a visão já existe na
// árvore (v1.1.343/344), mas cobertura ainda não era provada —
// página OCR com zero balões virava "pronto" silencioso e balão
// rejeitado pela visão não derrubava o completo. Sem texto só é
// comprovado pela visão (noText) ou por página branca medida.
const base = { pages: 2, outputPages: 2, bubbles: 1, aiCalls: 0,
  visionCalls: 1, visionPages: 1 };
const oneBubble = [[{ text: 'a', translation: 'A', redraw: 'paint' }], []];

const ocrZero = summarizeMangaAudit({
  stats: { ...base, pageCoverage: ['visao', 'ocr-nao-encontrou-texto'] },
  pageBubbles: oneBubble,
});
assert.equal(ocrZero.complete, false,
  'OCR zero não é página sem texto comprovada');
assert.deepEqual(ocrZero.metricas.paginasParaRevisao, [2]);
assert.ok(ocrZero.falhas.some(f => /cobertura|cobertura não provada/i.test(f)
  && /2/.test(f)), 'falha nomeia a página para revisar');

const visionBlank = summarizeMangaAudit({
  stats: { ...base, visionNoTextPages: 1,
    pageCoverage: ['visao', 'sem-texto-comprovado-visao'] },
  pageBubbles: oneBubble,
});
assert.equal(visionBlank.complete, true, 'noText da visão comprova sem texto');
assert.equal(visionBlank.metricas.paginasSemTextoComprovado, 1);
assert.deepEqual(visionBlank.metricas.paginasParaRevisao, []);

const ocrBlank = summarizeMangaAudit({
  stats: { ...base, pageCoverage: ['visao', 'sem-texto-comprovado-branco'] },
  pageBubbles: oneBubble,
});
assert.equal(ocrBlank.complete, true, 'página branca medida comprova sem texto');

const rejected = summarizeMangaAudit({
  stats: { pages: 1, outputPages: 1, bubbles: 1, visionCalls: 1,
    visionPages: 1, visionRejected: 1, pageCoverage: ['visao'] },
  pageBubbles: [[{ text: 'a', translation: 'A', redraw: 'paint' }]],
});
assert.equal(rejected.complete, false,
  'balão candidato rejeitado = cobertura não provada');
assert.ok(rejected.falhas.some(f => /rejeit/i.test(f)));

assert.match(comicInfoXml({ language: 'português brasileiro', pages: 52 }),
  /<LanguageISO>pt-BR<\/LanguageISO>/, 'LanguageISO é código, não nome');
assert.match(comicInfoXml({ language: 'japonês', pages: 1 }),
  /<LanguageISO>ja<\/LanguageISO>/);
assert.match(comicInfoXml({ language: 'pt-BR', pages: 1 }),
  /<LanguageISO>pt-BR<\/LanguageISO>/, 'código já pronto fica');

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(manga, /pageCoverage/, 'estado de cobertura por página no caminho real');
assert.match(manga, /ocr-nao-encontrou-texto/);
assert.match(manga, /sem-texto-comprovado-branco/);
assert.match(manga, /mangaOcrWeakDevice\(\) \? 1 : 2/,
  'visão em aparelho fraco: uma página por vez (calor)');
assert.doesNotMatch(basico, /String\(t\.original\|\|''\)\.length\+String\(t\.translation\|\|''\)\.length/,
  'hash do glossário no cache não é só comprimento');
console.log('chatgpt-cobertura-manga-345 ok');
