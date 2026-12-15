// LIC-274: ataques à cápsula 273 auditados no código real.
// 1) hovy cobre azul E verde: verde->hũ acusa, azul/verde->hovy não,
//    preto->hũ legítimo não acusa. 2) suspeita corrigida libera.
// 3) vizinha intacta. 4) continuação muda contagem: preflight reprova.
// 5) piso 8,5pt com guarani longo: overflow contado, sem fonte miúda.
import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { gateParts, completeByVerdict, exportDecision } from '../assets/gate.js';
import { qaTranslation } from '../assets/api.js';
import { finalizeLocalProject } from '../assets/basico.js';
import * as api from '../assets/api.js';
import { layoutBookPage, buildPhysicalPlan, preflightDocument, createDocument } from '../assets/layout.js';

const gn = (s, t) => semanticContrastCheck({ source: s, translation: t,
  sourceLanguage: 'english', targetLanguage: 'guarani' });
assert.deepEqual(gn('The green door is open.', "Pe rokẽ hovy ojepe'a."), []);
assert.ok(gn('The green door is open.', "Pe rokẽ hũ ojepe'a.").length,
  'verde virando preto tem que acusar');
assert.deepEqual(gn('The blue door is open.', "Pe rokẽ hovy ojepe'a."), []);
assert.deepEqual(gn('The black door is closed.', "Pe rokẽ hũ oñemboty."), [],
  'hũ legítimo com black no original não acusa');
assert.deepEqual(gn('The blue and green doors are open.',
  "Pe rokẽ hovy ha hovy ojepe'a."), []);

// Suspeita corrigida libera complete/exportação e sai das listas
const src = 'Hello world. The blue door is open.';
const good = { source: src, start: 1, end: 1,
  translation: "<!-- página 1 -->\nMaitei ko yvy ape ári. Pe rokẽ hovy ojepe'a." };
const neighbor = { source: 'Hello world.', start: 2, end: 2,
  translation: '<!-- página 2 -->\nMaitei mundora.' };
const neighborText = neighbor.translation;
const project = { targetLanguage: 'guarani', sourceLanguage: 'english',
  glossary: [], suspectParts: [1], pendingRepair: [1],
  parts: [structuredClone(good), neighbor] };
finalizeLocalProject(api, project, { language: 'guarani' });
assert.deepEqual(project.suspectParts, [], 'bloqueio não fica preso');
assert.deepEqual(project.pendingRepair, []);
assert.equal(project.verifyFix.ok, true);
assert.equal(neighbor.translation, neighborText, 'vizinha intacta');
const qa = qaTranslation(good, [], { targetLanguage: 'guarani', sourceLanguage: 'english' });
const records = gateParts([good], { targetLanguage: 'guarani',
  sourceLanguage: 'english', qaIssuesByIndex: [qa.issues] });
assert.equal(completeByVerdict(records).complete, true);
assert.equal(exportDecision(records).allowed, true);

// Reflow/continuação: contagem muda, preflight reprova honesto
const measure = (t, s) => String(t).length * s * 0.5;
const para = "Pe rokẽ hovy ojepe'a ha pe óga guasu oñangareko pe mapa tuja rehe. ";
const doc = createDocument({ kind: 'livro', title: 'Ataques', pages: [
  { width: 612, height: 792, columns: 2,
    blocks: [{ type: 'paragraph', text: para.repeat(200) }] }] });
const built = buildPhysicalPlan(doc, { measure });
assert.ok(built.continuations >= 1);
const pf = preflightDocument(doc, { measure });
assert.equal(pf.ok, false, 'continuação quebra página por página: reprova');
assert.ok(pf.checks.some(c => c.id === 'paginas-extras' && c.level === 'erro'));

// Piso 8,5pt, guarani mais longo que o original, caixa densa
const dense = layoutBookPage({ width: 612, height: 792, columns: 1, blocks: [
  { type: 'box', text: para.repeat(20),
    box: { x: 40, y: 100, width: 240, height: 60 } }] },
  measure, { minFontSize: 8.5 });
assert.ok(dense.placed.every(l => !l.text || l.size >= 8.5));
assert.ok((dense.overflow || []).length > 0, 'excedente contado');
console.log('ataques-capsula273-274 ok');
