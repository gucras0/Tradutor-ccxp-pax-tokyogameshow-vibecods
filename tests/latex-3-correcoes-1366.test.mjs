import assert from 'node:assert/strict';
import { gerarLatexDocumento, gerarLatexManga } from '../assets/latex-export.js';

// Patch externo latex-3-correcoes auditado 26/12/2026:
// 1) imagens do documento iam no ZIP (imagens/pagina-N-M) mas o
//    main.tex nunca as incluia: orfas, somem do PDF compilado.
const doc = { title: 'Livro', pages: [
  { blocks: [{ type: 'paragraph', text: 'texto' }],
    images: [{ bytes: new Uint8Array([1]), format: 'png' },
             { format: 'png' },
             { bytes: new Uint8Array([2]), format: 'jpeg' }] },
  { blocks: [], images: [{ bytes: new Uint8Array([3]), format: 'webp' }] },
] };
const tex = gerarLatexDocumento(doc);
assert.match(tex, /\\includegraphics\[width=\\linewidth,height=\.9\\textheight,keepaspectratio\]\{imagens\/pagina-1-1\.png\}/);
assert.match(tex, /\{imagens\/pagina-1-2\.jpg\}/, 'segunda com bytes vira -2, igual ao ZIP');
assert.match(tex, /\{imagens\/pagina-2-1\.jpg\}/);
assert.equal((tex.match(/\\includegraphics/g) || []).length, 3,
  'imagem sem bytes nao entra, igual ao filtro do ZIP');

// 2) asterisco de multiplicacao nao e italico: nao pode sumir.
const tex2 = gerarLatexDocumento({ pages: [{ blocks: [
  { type: 'paragraph', text: '2 * 3 * 4 e **negrito** e *italico* e a*b*c fim' },
] }] });
assert.match(tex2, /2 \* 3 \* 4/, 'multiplicacao preservada');
assert.match(tex2, /a\*b\*c/, 'asterisco entre letras preservado');
assert.doesNotMatch(tex2, /\*\*negrito\*\*/, 'negrito markdown sai');
assert.match(tex2, /negrito/);
assert.doesNotMatch(tex2, /\*italico\*/, 'italico markdown sai');
assert.match(tex2, /italico/);

// 3) TikZ do manga com bounding box/clip exatos da pagina:
//    no nao pode estourar a caixa e gerar pagina extra em branco.
const manga = gerarLatexManga([{ imagem: 'p1.png', regioes: [
  { type: 'fala', translation: 'Ola', bbox: { x0: .9, y0: .9, x1: 1, y1: 1 } },
] }]);
assert.match(manga, /\\begin\{tikzpicture\}\[x=170mm,y=-240mm[^\]]*\]\\useasboundingbox \(0,0\) rectangle \(1,1\);\\clip \(0,0\) rectangle \(1,1\);/);

console.log('latex-3-correcoes-1366 ok');
