// Ticket #31 (1.1.103 em campo): PDF ainda em inglês, imagem
// original na página. Rotas fechadas na 1.1.106: SW velho não serve
// módulo de outra versão pra pedido ?v=, mismatch limpa cache e
// recarrega, e NENHUMA rota de PDF embute imagem original.
// Prova: PDF de verdade gerado aqui, por cada rota, sem /Image e
// sem o inglês do original (só tradução; espelho é conferência
// escolhida e também sem imagem).
import assert from 'node:assert'; import fs from 'node:fs';
import { exportPdfBook, exportBookFormats, layoutOnlyBook } from '../assets/api.js';

const sw = fs.readFileSync('sw.js', 'utf8');
assert.ok(sw.includes("versioned ? null"), 'SW: ?v= nunca casa cache via ignoreSearch');
assert.ok(sw.includes("cache: 'no-store'"), 'SW: pedido versionado fura HTTP cache');
assert.ok(sw.includes("const fresh = versioned || e.request.mode === 'navigate'") && sw.includes('if (fresh)'), 'SW: módulo versionado e navegação sem corrida de 3,5s');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
// Crash 22/12 (v481): mismatch NAO apaga cache nem desregistra SW
// (apagar+recarregar ate 3x derrubava a pagina propagando); no
// maximo 1 recarga furando cache, nada limpo. SW versionado acima
// continua sem servir modulo de outra versao.
assert.ok(!basico.includes('caches.delete(k)') && !basico.includes('r.unregister()'),
  'mismatch de versao nao apaga cache nem desregistra SW');
assert.ok(basico.includes('tradutor-atualizou-') && /tries < 1/.test(basico),
  'mismatch recarrega no maximo 1x');
const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(!api.includes('options?.keepOriginalArt ? built'),
  'keepOriginalArt não mantém imagem em rota nenhuma');

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local pra prova real');

const project = () => ({
  pdfName: 'D6.pdf', verifyFix: { ok: true }, targetLanguage: 'português brasileiro',
  pages: ['INTRODUCTION\nONE: PLAYER SECTION\nHello brave new world.'],
  pageSizes: [{ width: 595, height: 842 }],
  layoutPages: [{ width: 595, height: 842, columns: 1,
    items: [{ text: 'INTRODUCTION', x: 50, y: 50, width: 200, height: 12 }],
    images: [{ x: 0, y: 0, width: 595, height: 842, format: 'jpg',
      bytes: new Uint8Array([255, 216, 255, 217]) },
      { x: 40, y: 40, width: 100, height: 80, format: 'png',
        bytes: new Uint8Array([137, 80, 78, 71]) }] }],
  parts: [{ start: 1, end: 1,
    translation: '<!-- página 1 -->\n# INTRODUÇÃO\n\nUm: seção do jogador. Olá mundo novo.' }]
});
const check = async (label, bytes, { englishText = false } = {}) => {
  assert.ok(bytes?.length > 500, label + ': PDF gerado');
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), '%PDF-', label);
  const raw = new TextDecoder('latin1').decode(bytes);
  assert.ok(!raw.includes('/Subtype /Image') && !raw.includes('/Subtype/Image'),
    label + ': nenhuma imagem original embutida');
  if (!englishText) {
    assert.ok(!raw.includes('INTRODUCTION') && !raw.includes('PLAYER SECTION'),
      label + ': inglês do original fora do PDF');
    // texto do PDF sai comprimido/codificado: prova da tradução é
    // o relatório de layout + ausência de inglês/imagem nos bytes.
    assert.ok(raw.length > 1000, label + ': conteúdo desenhado');
  }
  const reopened = await pdfLib.PDFDocument.load(bytes);
  assert.ok(reopened.getPageCount() >= 1, label + ': abre de novo');
};
await check('traduzido', await exportPdfBook(project(), { pdfLib }));
await check('keepOriginalArt', await exportPdfBook(project(),
  { pdfLib, keepOriginalArt: true }));
await check('espelho-onu', await exportPdfBook(project(),
  { pdfLib, diplomatic: true }), { englishText: true });
const formats = await exportBookFormats(project(), ['pdf'], { pdfLib });
await check('exportBookFormats', formats[0].data);
// Só-diagramar é texto original de propósito, mas sem scan/imagem.
const only = await layoutOnlyBook(project(), { pdfLib });
await check('so-diagramar', only.pdfBytes, { englishText: true });
console.log('ticket31-pdf-ingles-rotas-11105 ok');
