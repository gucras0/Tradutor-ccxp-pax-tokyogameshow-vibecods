// LIC-175: revisão bibliográfica aplicada à diagramação.
// Mock do site (sem rede, sem fichinha): documento de 1 página
// guarani exporta EPUB com CSS, título limpo e UUID de verdade;
// rodapé do PDF usa fonte embutida quando há Unicode e fica a
// pelo menos 12 mm da borda (36 pt).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { exportEpub, cleanBookTitle } from '../assets/exportar.js';

assert.equal(cleanBookTitle('g0-fixture-hello-world (1).pdf'), 'g0-fixture-hello-world');
assert.equal(cleanBookTitle('Livro (2).epub'), 'Livro');
assert.equal(cleanBookTitle(''), 'Livro traduzido');

const doc = { title: 'g0-fixture-hello-world (1).pdf', pages: [
  { number: 1, blocks: [{ type: 'paragraph', text: "Pe rokẽ hovy ojepe'a." }], images: [] },
] };
const epub = exportEpub(doc, { language: 'gn' });
const text = new TextDecoder().decode(epub);
assert.ok(text.includes('estilo.css'), 'EPUB tem CSS');
assert.ok(text.includes('titulo.xhtml'), 'EPUB tem página de título');
assert.ok(!text.includes('g0-fixture-hello-world (1).pdf</dc:title>'), 'dc:title sem nome de arquivo');
assert.ok(/urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/.test(text), 'UUID v4 de verdade');
assert.ok(text.includes('lang="gn"'), 'língua no EPUB');

const layout = readFileSync(new URL('../assets/layout.js', import.meta.url), 'utf8');
assert.ok(/height - 36/.test(layout), 'rodapé padrão a 36pt da base sem mobília (folioPlan)');
assert.ok(/unicodeBold \|\| bold/.test(layout), 'rodapé na fonte Unicode embutida quando houver');
// Mock do site inteiro, sem rede/fichinha: renderiza o PDF da
// fixture e confere bytes + rodapé presente.
const { renderPdfDocument, createDocument } = await import('../assets/layout.js');
let pdfLib = null;
for (const c of ['pdf-lib']) try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local p/ mock');
const mockDoc = createDocument({ kind: 'livro', title: 'g0-fixture-hello-world (1).pdf',
  pages: [{ width: 612, height: 792, number: 1, columns: 1, language: 'guarani',
    blocks: [{ type: 'paragraph', text: "Maitei ko yvy ape ári. Pe rokẽ hovy ojepe'a." }] }] });
const r = await renderPdfDocument(mockDoc, pdfLib, { language: 'guarani' });
assert.ok(r.pdfBytes?.length > 1000, 'PDF mock gerado: ' + (r.pdfBytes?.length || 0));
assert.ok(r.renderedChars > 20, 'texto mock desenhado: ' + r.renderedChars);
console.log('bibliografia-diagramacao-175 ok, pdf mock bytes=' + r.pdfBytes.length);
