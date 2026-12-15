// LIC-280 campo ZIP38 v1.1.304: texto certo, PDF sem imagem,
// gateComplete=1 e nota genérica sobrando na frase verde.
// Causas: extractPdfArt nunca chamada no baixar PDF (arte adiada
// nunca voltava) e nota placeholder só reprovava com inglês junto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBookDocument, englishResidueIssues, repairWorthy } from '../assets/api.js';
import { layoutBookPage, diagramacaoOriginalCheck } from '../assets/layout.js';

const measure = (t, s) => String(t).length * s * 0.5;
const ocrLines = [
  { text: 'G0 NOVO', x: 0.11, y: 0.09, width: 0.30, height: 0.03 },
  { text: 'Hello world.', x: 0.50, y: 0.24, width: 0.28, height: 0.025 },
  { text: 'The blue door isopen.', x: 0.50, y: 0.285, width: 0.34, height: 0.025 },
  { text: 'The green door isclosad.', x: 0.50, y: 0.33, width: 0.36, height: 0.025 },
];
const translated = ["Mba'éichapa yvy.", "Pe okẽ hovy ojepe'a.",
  "Pe okẽ hovy oñemboty. [N. do T.: sem equivalente consagrado; explicação curta]"];

// Nota placeholder sobrando reprova e entra em reparo, mesmo sem
// inglês junto; nota específica de termo real não acusa.
const src = ocrLines.map(l => l.text).join('\n');
const issues = englishResidueIssues(translated.join('\n\n'), 'guarani', src, []);
assert.ok(issues.some(i => /Nota do tradutor sobrando/.test(i)),
  `nota genérica tem que reprovar: ${JSON.stringify(issues)}`);
assert.equal(repairWorthy(issues), true, 'nota sobrando entra em reparo');
const legit = englishResidueIssues(
  "Pe okẽ hovy oñemboty. [N. do T.: 'rokẽ' cobre porta e entrada neste uso.]",
  'guarani', src, []);
assert.ok(!legit.some(i => /Nota do tradutor sobrando/.test(i)),
  `nota específica não acusa: ${JSON.stringify(legit)}`);

// Retomar: arte adiada/apagada + caixas OCR = arte declarada;
// sem fundo recolocado o validador reprova (não sai conferido).
const project = {
  pdfName: 'G0 novo com imagem.pdf', targetLanguage: 'guarani',
  pages: [src],
  parts: [{ start: 1, end: 1, translation: translated.join('\n\n') }],
  pageSizes: [{ width: 595.2, height: 841.92 }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, items: [],
    images: [], boxes: [], ocrLines, artDeferred: true }],
};
const page = buildBookDocument(project).pages[0];
assert.equal(page.originalArtCount, 1,
  'página OCR sem arte recolocada declara arte esperada');
const chk = diagramacaoOriginalCheck(page, layoutBookPage(page, measure, {}), 0);
assert.equal(chk.ok, false, 'sem imagem no PDF não sai conferido');
assert.ok(chk.divergences.some(d => /arte perdida/.test(d)),
  JSON.stringify(chk.divergences));

// Baixar PDF chama extractPdfArt com o arquivo original antes de
// exportar (arte adiada volta; sem isso reconstrução nunca dispara).
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const lazy = basico.slice(basico.indexOf('const lazyPdf'));
assert.ok(/extractPdfArt\(book/.test(lazy.slice(0, 4000)),
  'lazyPdf tem que extrair a arte adiada antes do exportPdfBook');
console.log('campo-zip38-305 ok');
