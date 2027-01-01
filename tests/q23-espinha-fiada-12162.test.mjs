import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';
import { aplicarDecisaoContextualQwen } from '../assets/manga-page-pipeline.js';
import { gerarLatexDocumento, gerarLatexManga } from '../assets/latex-export.js';
import { renderizarConteudoLatex } from '../assets/latex-ir.js';
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /onEvidence/); assert.match(manga, /evidence:\s*\{/);
const ev = [];
await executarJanelaPaginas([{ id: 'p1' }], { total: 1, concluidasIds: ['p1'],
  evidence: { version: '1.2.162', runId: 'r1' }, onEvidence: e => ev.push(e), pesada: async i => i });
assert.equal(ev.length, 1); assert.equal(ev[0].denominator.retomadas, 1);
const r = aplicarDecisaoContextualQwen(
  [{ id_regiao: 'r1', text: 'x', bbox: { x0:0,y0:0,x1:9,y1:9 } }],
  [{ id_regiao: 'r1', latex: '\\input{segredo}', mathKind: 'math', confidence: .9 }]);
assert.equal(r.pronto, false); assert.equal(r.needsReview, 1);
const tex = gerarLatexDocumento({ pages: [{ blocks: [
  { type: 'paragraph', text: '$\\dfrac{1}{2}+\\mathbb{R}$' }] }] });
assert.match(tex, /amsmath/); assert.match(tex, /amssymb/);
assert.match(gerarLatexManga([]), /amsmath/);
assert.match(renderizarConteudoLatex('a \\begin{equation}x=\\frac{1}{2}\\end{equation} b'),
  /\\begin\{equation\}|\\\[x=/);
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /restricted:localRestricted\|\|missionOn/);
const dir = readFileSync(new URL('../assets/document-ir.js', import.meta.url), 'utf8');
assert.doesNotMatch(dir, /title: project\.pdfName/);
console.log('q23 espinha fiada 1.2.162 ok');
