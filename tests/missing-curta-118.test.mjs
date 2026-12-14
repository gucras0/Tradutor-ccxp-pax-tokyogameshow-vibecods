// LIC-118: fonte curta com letra e tradução vazia é faltando,
// sem piso de 40 caracteres (caso 35 do campo 14/12). Vazio
// legítimo é só fonte sem letras (branco/dígitos/símbolos).
import assert from 'node:assert/strict';
import { createProject, verifyFixLoop, exportPdfBook } from '../assets/api.js';
import { missingPartNumbers, legitEmptyPartNumbers, completenessDecision }
  from '../assets/ocr-rota.js';

const short = 'Hello world. The blue door is open.';
assert.equal(short.length, 35);
const parts = [
  { source: short, translation: '' },
  { source: 'Oi.', translation: '<!-- página 2 -->' },
  { source: '42 | 15', translation: '' },
  { source: '', translation: '' },
  { source: short, translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a." },
];
assert.deepEqual(missingPartNumbers(parts), [1, 2],
  'fonte curta com letra e tradução vazia escapou de faltando');
assert.deepEqual(legitEmptyPartNumbers(parts), [3, 4],
  'fonte sem letras deixou de ser vazio legítimo');
const d = completenessDecision({ parts, totalParts: parts.length,
  legitEmpty: legitEmptyPartNumbers(parts) });
assert.deepEqual(d.faltando, [1, 2]);
assert.equal(d.complete, false);

// verifyFixLoop: a página de 35 vazia não é ok nem vazio legítimo.
{
  const project = createProject({ pages: [short], glossary: [], pagesPerPart: 1 });
  const r = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'g0',
    targetLanguage: 'guarani', maxFixRounds: 0,
    fetchImpl: async () => { throw new Error('não devia chamar'); } });
  assert.equal(r.ok, false, '35 caracteres vazios viraram ok');
  assert.deepEqual(r.missingParts, [1]);
}

// pdfReal: números e contagem contam a mesma falta curta.
{
  let pdfLib = null;
  try { pdfLib = await import('pdf-lib'); } catch {}
  assert.ok(pdfLib, 'pdf-lib de teste presente (npm ci)');
  const project = createProject({ pages: [short], glossary: [], pagesPerPart: 1 });
  project.targetLanguage = 'guarani';
  const bytes = await exportPdfBook(project, { pdfLib, diagnostic: true }) // LIC-144 parcial só diagnóstico;
  assert.ok(bytes.length > 0, 'PDF parcial marcado continua saindo');
  assert.deepEqual(project.pdfReal.missingPartNumbers, [1]);
  assert.equal(project.pdfReal.missingParts, 1);
  assert.equal(project.pdfReal.complete, false);
}

console.log('missing-curta-118 OK');
