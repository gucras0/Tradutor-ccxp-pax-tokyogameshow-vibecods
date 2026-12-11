import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createProject, exportReport, mergeOcrPages } from '../assets/api.js';

// Campo moto g15 06:22 11/12/2026: 4 páginas sem texto reconhecido
// (p.7, p.8, p.10, p.186), tradução seguiu. Falha nunca silenciosa:
// relatório diz as páginas mesmo sem nenhuma reconhecida, sem inventar.
const project = createProject({ pages: ['Texto da página um, bastante texto aqui.', '', '', ''], pdfName: 'scan.pdf' });
project.ocrPages = []; project.ocrFailed = [7, 8, 10, 186];
const report = exportReport(project);
assert.match(report, /OCR \(conferir\): 0 páginas escaneadas reconhecidas/);
assert.match(report, /Sem texto reconhecido: p\. 7, p\. 8, p\. 10, p\. 186/);
assert.match(report, /nada foi inventado/);

// Com reconhecidas + falhas, as duas informações seguem juntas.
const merged = mergeOcrPages(['', ''], [{ page: 1, text: 'Texto reconhecido da imagem.', confidence: 80 }, { page: 2, text: '' }]);
const p2 = createProject({ pages: merged.pages, pdfName: 'scan.pdf' });
p2.ocrPages = merged.ocrPages; p2.ocrFailed = merged.failed;
assert.match(exportReport(p2), /1 página escaneada reconhecida \(p\. 1, 80%\)/);
assert.match(exportReport(p2), /Sem texto reconhecido: p\. 2/);

// Fluxo principal (basico.js): merged.failed chega ao projeto e ao
// aviso final — antes só ocrPages era guardado e o Pronto! calava.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /ocrFailed = merged\.failed/);
assert.match(basico, /project\.ocrFailed = ocrFailed/);
assert.match(basico, /sem texto reconhecido \(p\. \$\{ocrFailed\.join/);
console.log('ocr-falha-honesta-11167 ok');
