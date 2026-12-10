// Ticket #23 (1.1.88): depois do Pronto, "Recolhendo arte e fontes
// do original…" prendia o baixar PDF. A 1.1.89 pôs timeout em
// getPage/arte, mas abrir o PDF, getTextContent e getOperatorList
// seguiam sem teto e o progresso só andava na ordem das páginas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';

const apiSrc = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const basicoSrc = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const art = apiSrc.slice(apiSrc.indexOf('export async function extractPdfArt'),
  apiSrc.indexOf('// Fontes originais', apiSrc.indexOf('export async function extractPdfArt')));

// Abrir motor/PDF com teto; quem chama cai pra PDF com texto.
assert.match(art, /openTimeoutMs = 30000/);
assert.match(art, /raceTimeout\(raceAbort\(loadPdfJs\(\)\), openTimeoutMs/);
assert.match(art, /getDocument\(\{ url: objectUrl[\s\S]*?openTimeoutMs, 'abrir o PDF pra recolher arte'/);
assert.match(art, /getDocument\(\{ data, fontExtraProperties: true \}\)\.promise\),\s*\n?\s*openTimeoutMs/);
// Orçamento único por página: toda leitura dela dentro do prazo.
assert.match(art, /const deadline = performance\.now\(\) \+ pageTimeoutMs/);
for (const call of ['pdf.getPage(lp.number)', 'page.getTextContent()',
  'page.getOperatorList()', 'extractPageFonts(page, tc, fontFileByStyle)',
  'extractPageArt(pdfjsLib, page, viewport, imageCache, ops)'])
  assert.ok(art.includes(`within(${call}`), 'sem teto: ' + call);
assert.ok(!/raceAbort\(page\.getTextContent\(\)\)/.test(art), 'getTextContent sem timeout voltou');
assert.ok(!/raceAbort\(page\.getOperatorList\(\)/.test(art), 'getOperatorList sem timeout voltou');
// Teto total da passada: resto sai sem arte, com aviso, PDF sai.
assert.match(art, /totalTimeoutMs = 180000/);
assert.match(art, /páginas restantes saem sem arte recolocada/);
// Progresso por página terminada, não só na ordem de entrega.
assert.match(art, /finished\+\+; flush\(\); report\(lp\)/);
assert.match(art, /done: finished, flushed: done/);
// Aviso de página pulada aparece nos dois caminhos de baixar, e o
// caminho sem defer também cai pra PDF com texto (não mata o livro).
assert.match(basicoSrc, /art\.warnings\[0\] \+/);
assert.match(basicoSrc, /Arte não recolheu \([\s\S]*?PDF sai com o texto, sem arte recolocada/);
assert.equal((basicoSrc.match(/PDF sai com o texto, sem arte recolocada/g) || []).length >= 2, true);
// raceTimeout continua rejeitando operação travada.
await assert.rejects(api.raceTimeout(new Promise(() => {}), 20, 'arte'), /passou de/);
console.log('ticket23: arte com teto de abrir/página/total, progresso fora de ordem, aviso visível');
