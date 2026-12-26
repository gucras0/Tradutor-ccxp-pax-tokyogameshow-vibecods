// Ordem layout/capa/imagens no EPUB: capa primeiro no spine,
// titulo depois, paginas na ordem; dentro da pagina, imagem
// entre paragrafos (posicao y do layout) nao sobe para o topo
// nem desce para o fim; capa nao duplica na pagina 1.
import assert from 'node:assert';
import { exportEpub } from '../assets/exportar.js';
const img = (n, y) => ({ bytes: new Uint8Array([137, 80, 78, 71, n]),
  format: 'png', y, width: 100, height: 80 });
const doc = { title: 'Livro', pages: [
  { number: 1, blocks: [{ type: 'paragraph', text: 'capa texto', y: 10 }],
    images: [img(1, 0)] },
  { number: 2, blocks: [
      { type: 'paragraph', text: 'antes da arte', y: 10 },
      { type: 'paragraph', text: 'depois da arte', y: 300 }],
    images: [img(2, 150)] },
] };
const epub = new TextDecoder('latin1').decode(exportEpub(doc));
const spine = epub.match(/<spine[^>]*>([\s\S]*?)<\/spine>/)[1];
assert.ok(spine.indexOf('idref="capa"') < spine.indexOf('idref="titulo"'),
  'capa antes do titulo no spine');
assert.ok(spine.indexOf('idref="titulo"') < spine.indexOf('idref="pagina-1"'));
assert.ok(spine.indexOf('idref="pagina-1"') < spine.indexOf('idref="pagina-2"'));
const p2 = epub.slice(epub.indexOf('antes da arte') - 400,
  epub.indexOf('depois da arte') + 50);
assert.ok(p2.indexOf('antes da arte') < p2.indexOf('src="images/arte-2'),
  'imagem depois do paragrafo de cima');
assert.ok(p2.indexOf('src="images/arte-2') < p2.indexOf('depois da arte'),
  'imagem antes do paragrafo de baixo');
// Capa aparece uma vez como imagem na capa.xhtml, nao na pagina 1.
assert.equal((epub.match(/arte-1\.png/g) || []).length >= 2, true);
const p1 = epub.slice(epub.indexOf('capa texto') - 400,
  epub.indexOf('capa texto') + 50);
assert.ok(!p1.includes('<img'), 'capa nao duplica na pagina 1');
console.log('layout-capa-imagens-ordem-1314 ok');
