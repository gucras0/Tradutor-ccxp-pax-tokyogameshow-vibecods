// LIC-227: preparar a diagramação sem perder linha de caixa.
// Caixa original pequena demais p/ o texto traduzido: o excedente
// não pode ser cortado em silêncio — reflui p/ a página de
// continuação (reflow ligado) e o preflight barra como erro
// quando o reflow está desligado (seria corte de texto).
import assert from 'node:assert/strict';
import { layoutBookPage, buildPhysicalPlan, preflightDocument, createDocument } from '../assets/layout.js';
const measure = (t, s) => String(t).length * s * 0.5;
const denseText = 'Regra de combate densa em caixa lateral com muitos detalhes importantes para caber no retângulo exato sem vazar para o corpo. ';
const page = { width: 595, height: 842, columns: 1, blocks: [
  { type: 'box', text: denseText.repeat(6), box: { x: 40, y: 100, width: 100, height: 24 } },
  { type: 'paragraph', text: 'Texto normal do corpo que continua na página.' }] };
const lay = layoutBookPage(page, measure, { minFontSize: 8.5 });
assert.equal(lay.boxStats.overflowed, 1, 'caixa estourou');
assert.ok(lay.boxStats.overflowLines > 0, 'excedente contado');
// Nenhuma linha da caixa some: colocadas + excedente = texto inteiro.
const placedBoxWords = lay.placed.filter(l => l.boxFitted).map(l => l.text).join(' ');
const overflowWords = (lay.overflow || []).map(l => l.text).join(' ');
assert.ok(overflowWords.length > 0, 'excedente da caixa vai p/ overflow, não é cortado');
assert.equal(lay.fits, false, 'com excedente de caixa a página não declara fits');
const allWords = `${placedBoxWords} ${overflowWords}`.replace(/-\s+/g, '').split(/\s+/).filter(Boolean); // LIC-273: hífen de quebra não é perda
const wantWords = denseText.repeat(6).trim().split(/\s+/);
assert.deepEqual(allWords, wantWords, 'todas as palavras da caixa sobrevivem à diagramação');
// Plano físico: excedente reflui p/ continuação, nenhuma linha perdida.
const doc = createDocument({ kind: 'livro', title: 'Caixa', pages: [page] });
const built = buildPhysicalPlan(doc, { measure });
assert.ok(built.continuations >= 1, 'continuação criada p/ o excedente da caixa');
const planWords = built.plan.flatMap(e => e.layout.placed.filter(l => l.text).map(l => l.text)).join(' ').replace(/-\s+/g, '');
for (const w of ['detalhes', 'importantes', 'retângulo'])
  assert.ok(planWords.includes(w), `palavra ${w} presente no plano físico`);
// Preflight honesto LIC-274: reflow reprova (não bate página por página);
// reflow desligado é erro (corte), nunca aviso otimista.
const pf = preflightDocument(doc, { measure });
const boxCheck = pf.checks.find(c => c.id === 'encaixe-caixa');
assert.ok(boxCheck && boxCheck.level === 'erro' && /nenhuma linha perdida/.test(boxCheck.message),
  `preflight nomeia reflow sem perda: ${boxCheck?.message}`);
const pfNoReflow = preflightDocument(doc, { measure, reflow: false });
const boxCheckOff = pfNoReflow.checks.find(c => c.id === 'encaixe-caixa');
assert.ok(boxCheckOff && boxCheckOff.level === 'erro',
  `sem reflow, excedente de caixa é erro: ${boxCheckOff?.level} ${boxCheckOff?.message}`);
assert.equal(pfNoReflow.ok, false, 'preflight reprova corte de caixa sem reflow');
console.log('diagramacao-227 ok (local, nao Android)');
