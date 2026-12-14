import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSinglePdf, multiReport } from '../assets/multilingue.js';

function makeMockPdfLib() {
  const mkDict = () => {
    const map = new Map();
    return { set: (k, v) => map.set(k, v), push: () => {}, _map: map };
  };
  const createOut = () => {
    const pages = [];
    return {
      pages,
      context: { nextRef: () => ({}), assign: () => {} },
      catalog: { set: () => {} },
      registerFontkit: () => {},
      embedFont: async (src) => ({ name: typeof src === 'string' ? src : 'unicode-font' }),
      addPage: (arg) => { const [width, height] = Array.isArray(arg) ? arg : [arg?.width || 595, arg?.height || 842];
        const pg = {
          width, height, drawn: [],
          drawText: (text, opts) => pg.drawn.push({ text, ...opts })
        };
        pages.push(pg);
        return pg;
      },
      getPageCount: () => pages.length,
      getPage: (i) => ({ ref: i, getSize: () => ({ width: pages[i].width, height: pages[i].height }) }),
      copyPages: async (_src, indices) => indices.map(() => ({ width: 595, height: 842 })),
      save: async () => new Uint8Array([37, 80, 68, 70, 45])
    };
  };
  return {
    StandardFonts: { Helvetica: 'Helvetica', HelveticaBold: 'HelveticaBold' },
    PDFName: { of: (v) => v },
    PDFNumber: { of: (v) => v },
    PDFString: { of: (v) => v },
    PDFArray: { withContext: () => ({ push: () => {} }) },
    PDFDict: { withContext: mkDict },
    PDFDocument: {
      create: async () => createOut(),
      load: async () => ({
        getPageCount: () => 1,
        getPage: () => ({ getSize: () => ({ width: 595, height: 842 }) }),
        getPageIndices: () => [0]
      })
    }
  };
}

test('buildSinglePdf normaliza NFD->NFC antes de checar characterSet Unicode e nao corta linha longa de relatorio', async () => {
  const pdfLib = makeMockPdfLib();
  const unicodeBytes = new Uint8Array([1, 2, 3]);
  const fontkit = {
    create: () => ({
      characterSet: [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789áéíóúãõçÁÉÍÓÚÃÕÇ ()-.,:·#'].map(c => c.codePointAt(0))
    })
  };
  const report = multiReport({
    bookName: 'Livro\u0301 Teste',
    rows: [{
      lang: { code: 'x-nfd', name: 'A\u0301gua', ptName: 'A\u0301gua' },
      status: 'pronta',
      file: 'livro-x-nfd.pdf',
      estimate: {
        tokens: {
          input: { min: 1000, max: 1500 },
          output: { min: 1000, max: 1500 },
          total: { min: 2000, max: 3000 }
        },
        calls: { min: 2, max: 4 },
        costRange: null
      }
    }]
  });

  const out = await buildSinglePdf(pdfLib, {
    bookName: 'Livro\u0301 Teste',
    done: [{ item: { lang: { code: 'x-nfd', name: 'A\u0301gua', ptName: 'A\u0301gua' } }, result: { pdfBytes: new TextEncoder().encode('%PDF-1.7'), delivery: { status: 'VERIFIED' } } }],
    report,
    fontkit,
    unicodeFonts: { bold: unicodeBytes, regular: unicodeBytes }
  });

  assert.deepEqual(out.anchoredDividers, []);
  assert.ok(out.pages >= 3);
});

test('buildSinglePdf preserva final da linha longa de Estimativa antes no relatorio paginado', async () => {
  let lastDoc = null;
  const base = makeMockPdfLib();
  const origCreate = base.PDFDocument.create;
  base.PDFDocument.create = async () => (lastDoc = await origCreate());

  const report = '- Estimativa antes: 2.000–3.000 tokens no total (entrada 1.000–1.500, saída 1.000–1.500), 2–4 chamadas, preço desconhecido nesta tabela.';
  await buildSinglePdf(base, {
    bookName: 'Livro',
    done: [{ item: { lang: { code: 'en', name: 'English', ptName: 'inglês' } }, result: { pdfBytes: new TextEncoder().encode('%PDF-1.7'), delivery: { status: 'VERIFIED' } } }],
    report
  });

  const drawnText = lastDoc.pages.flatMap(p => p.drawn.map(d => d.text)).join(' ');
  assert.match(drawnText, /preco|preço desconhecido nesta tabela\./i);
});

import { qaTranslation } from '../assets/api.js';
import { readFileSync } from 'node:fs';
test('qaTranslation não reprova página curta completa (capa/título)', () => {
  const part = { start: 1, end: 1, source: '<!-- página 1 -->\nChapter 1: The Spire',
    translation: '<!-- página 1 -->\nCapítulo 1: O Pináculo' };
  assert.ok(!qaTranslation(part, []).issues.some(i => i.includes('curta demais')));
  const vazia = { ...part, translation: '<!-- página 1 -->\nOi' };
  assert.ok(qaTranslation({ ...part, source: '<!-- página 1 -->\n' + 'word '.repeat(100), translation: vazia.translation }, [])
    .issues.some(i => i.includes('curta demais')));
});
test('imageToPngBytes guarda pixels nulos sem derrubar a página', () => {
  const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
  assert.match(api, /const pixels = pdfImagePixelsToRgba\(image\);\s*\n\s*if \(!pixels\) return null;/);
});
test('velocidade: cache de imagem por objId e prévia da primeira parte', () => {
  const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(api, /imageCache\.get\(objId\)/);
  assert.match(api, /imageCache\.set\(objId, encoded\)/);
  assert.match(basico, /previewShown/);
  assert.match(basico, /Prévia:/);
});
