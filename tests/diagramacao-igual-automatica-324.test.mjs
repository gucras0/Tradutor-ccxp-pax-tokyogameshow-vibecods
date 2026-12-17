// LIC-297: visao automatica propoe, validador deterministico decide.
// Tickets #125/#126: pendente nao contradiz pronta; QA aviso != critico.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exactLayoutDocumentScore, chooseExactLayoutCandidate }
  from '../assets/layout.js';
import { shouldAutoVlmLayout, collectVlmRegions }
  from '../assets/vlm-layout.js';
import { progressoTicketGuardado } from '../assets/sensores-ticket.js';
import { qaIssueCounts } from '../assets/gate.js';

const measureOpts = { language: 'português brasileiro' };
const page = (box) => ({ width: 595, height: 842, columns: 2,
  originalColumns: 2, originalArtCount: 1,
  images: [{ x: 40, y: 120, width: 180, height: 140,
    bytes: new Uint8Array([1]) }],
  blocks: [
    { type: 'heading', text: 'CAPÍTULO UM',
      box: { x: 40, y: 40, width: 515, height: 42, fontSize: 24 } },
    { type: 'paragraph',
      text: 'Maria abriu a porta azul e viu o campo verde além do muro.',
      box },
    { type: 'paragraph',
      text: 'O vilarejo dormia sob um céu quieto enquanto o rio cantava.',
      box: { x: 320, y: 300, width: 235, height: 90 } },
  ] });
const exactDoc = { pages: [page({ x: 40, y: 300, width: 235, height: 90 })] };
const badDoc = { pages: [page({ x: 40, y: 130, width: 515, height: 42 })] };
const exact = exactLayoutDocumentScore(exactDoc, measureOpts, exactDoc.pages);
// Sem expectedPages: NÃO MEDIDO, nunca exact comparando consigo.
assert.equal(exactLayoutDocumentScore(exactDoc, measureOpts).measured, false);
const bad = exactLayoutDocumentScore(badDoc, measureOpts,
  exactDoc.pages);
assert.equal(exact.exact, true, JSON.stringify(exact));
assert.equal(bad.exact, false, JSON.stringify(bad));
assert.ok(bad.score > exact.score);
assert.equal(chooseExactLayoutCandidate([
  { name: 'visao', doc: badDoc, score: bad },
  { name: 'ocr', doc: exactDoc, score: exact },
]).name, 'ocr', 'visao pior nao vence OCR');
assert.equal(chooseExactLayoutCandidate([
  { name: 'ocr', doc: badDoc, score: bad },
  { name: 'visao', doc: exactDoc, score: exact },
]).name, 'visao', 'visao exata vence');

const project = { pages: ['p1'], scannedPages: [1],
  layoutPages: [{ columns: 2 }] };
assert.equal(shouldAutoVlmLayout({ project,
  keyEntries: [{ provider: 'gemini' }] }), true);
assert.equal(shouldAutoVlmLayout({ project, restricted: true,
  keyEntries: [{ provider: 'gemini' }] }), false);
assert.equal(shouldAutoVlmLayout({ project,
  keyEntries: [{ provider: 'deepseek', model: 'deepseek-chat' }] }),
  false);
let confirms = 0;
const semChave = await collectVlmRegions({ project, book: {},
  keyEntries: [], auto: true, confirmFn: () => { confirms++; return true; },
  rendererFactory: () => { throw new Error('sem chave nao renderiza'); } });
assert.equal(semChave.regionsByPage, null);
assert.equal(semChave.reason, '', 'auto sem visao cai no deterministico');
assert.equal(confirms, 0);

const p125 = progressoTicketGuardado({ guardadas: { parts: 1, pages: 1 },
  info: { parts: 2 }, sessaoParts: 2, total: 2, totalPages: 1,
  qa: 3, qaCriticos: 0, qaAvisos: 3 });
assert.equal(p125.partesProntas, 2);
assert.equal(p125.partesPendentes, 0, '#125 pronta nao vira pendente');
assert.equal(p125.invarianteOk, 1);
assert.equal(p125.qaCriticos, 0);
assert.equal(p125.qaAvisos, 3);
assert.deepEqual(qaIssueCounts([
  'Parte 1: Nome próprio/sigla do original sumiu: CHAPTER — conferir.',
  'Parte 1: cor trocada: azul virou preto',
]), { total: 2, criticos: 1, avisos: 1 });

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.ok(basico.includes('auto:true'), 'tela liga visao automatica');
assert.ok(api.includes('chooseExactLayoutCandidate'),
  'exportacao escolhe pelo validador');
console.log('diagramacao-igual-automatica-324 ok');
