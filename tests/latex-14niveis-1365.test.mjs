import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Analise externa 14 niveis LaTeX (arquivo do Gustavo, 26/12 noite)
// auditada no codigo real. Confirmado: LaTeX nao compoe o manga
// (canvas compoe), gerarLatexManga/Markdown sem chamador, gates so
// reexportados. Tres defeitos reproduzidos e corrigidos aqui:
// 1) ZIP do livro levava imagens que o main.tex nunca incluia;
// 2) "2 * 3 * 4" perdia os asteriscos de multiplicacao;
// 3) .tex do manga gerava pagina em branco (tikz sem baseline no
//    topo + topskip) — compilacao XeLaTeX e prova da externa, aqui
//    so estrutura; campo G15 e compilador real NAO PROVADOS.
// Checklist P0 recebia glossario/RTL fixos true: pronto fingido.
import { gerarLatexDocumento, gerarLatexManga }
  from '../assets/latex-export.js';

// 1) imagem do ZIP entra no main.tex com o mesmo nome do exportar.js
const livro = gerarLatexDocumento({ title: 'T', pages: [
  { number: 1, blocks: [{ type: 'text', text: 'oi' }],
    images: [{ bytes: new Uint8Array([1]), format: 'png' },
             { format: 'jpg' }] },
  { number: 2, blocks: [{ type: 'text', text: '2 * 3 * 4 = 24' }] },
] });
assert.match(livro, /\\includegraphics\[[^\]]*\]\{imagens\/pagina-1-1\.png\}/);
// imagem sem bytes nao vai no ZIP, logo nao entra no tex
assert.doesNotMatch(livro, /pagina-1-2/);

// 2) multiplicacao preservada; enfase markdown continua saindo
assert.match(livro, /2 \* 3 \* 4 = 24/);
const enfase = gerarLatexDocumento({ pages: [{ blocks: [
  { type: 'text', text: 'um *termo* e **forte** fim' }] }] });
assert.match(enfase, /um termo e forte fim/);

// 3) manga: baseline no topo + topskip zero, sem pagina em branco
const manga = gerarLatexManga([{ imagem: 'p1.png', regioes: [
  { type: 'fala', translation: 'oi',
    bbox: { x0: .1, y0: .1, x1: .4, y1: .3 } }] }]);
assert.match(manga, /baseline=\(current bounding box\.north\)/);
assert.match(manga, /\\setlength\{\\topskip\}\{0pt\}/);

// 4) checklist nao finge glossario/RTL medidos
const mangaJs = readFileSync(new URL('../assets/manga.js',
  import.meta.url), 'utf8');
assert.doesNotMatch(mangaJs,
  /glossarioCheckpoint: true, painelSpreadRtl: true/);
assert.match(mangaJs, /glossarioCheckpoint: false, painelSpreadRtl: false/);

console.log('latex-14niveis-1365 ok');
