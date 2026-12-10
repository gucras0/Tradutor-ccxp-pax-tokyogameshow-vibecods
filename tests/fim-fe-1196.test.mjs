// FIM-FE 1.1.104: disclaimer na tela, minuta TPIC, conformidade
// com hash, nenhum carimbo falso.
import assert from 'node:assert'; import fs from 'node:fs';
import { tpicMinuta, conformitySheet, SWORN_DISCLAIMER } from '../assets/api.js';
const project = { pdfName: 'doc.pdf', targetLanguage: 'português brasileiro',
  pages: ['Sir Aldric Vane cannot take 50 gold.'],
  glossary: [{ original: 'Seasoned', translation: 'Experiente', source: 'livro oficial' }],
  parts: [{ start: 1, end: 1,
    source: '<!-- página 1 -->\nSir Aldric Vane cannot take 50 gold.',
    translation: '<!-- página 1 -->\nSir Aldric Vane não pode pegar 50 de ouro.' }] };
const minuta = tpicMinuta({ project, sourceLanguage: 'inglês',
  targetLanguage: 'português brasileiro', generatedAt: '2026-12-10' });
assert.match(minuta, /MINUTA — NÃO É TRADUÇÃO JURAMENTADA/);
assert.ok(minuta.includes(SWORN_DISCLAIMER), 'disclaimer exato na minuta');
assert.match(minuta, /Matrícula na Junta Comercial: _+/);
assert.match(minuta, /Assinatura e carimbo do TPIC: _+/);
assert.ok(!/carimbo do site|fé pública do site|certifico.*site/i.test(minuta.replace('o site não carimba nem assina', '')),
  'sem carimbo falso');
const sheet = await conformitySheet({ project, generatedAt: '2026-12-10' });
assert.ok(sheet.includes(SWORN_DISCLAIMER));
assert.match(sheet, /SHA-256 do texto original extraído: [0-9a-f]{64}/);
assert.match(sheet, /SHA-256 da tradução \(minuta\): [0-9a-f]{64}/);
assert.match(sheet, /SHA-256 do disclaimer exato: [0-9a-f]{64}/);
assert.match(sheet, /Sem carimbo, selo ou assinatura do site/);
// tela: disclaimer exato no index, escondida até ligar juramentado
const index = fs.readFileSync('index.html', 'utf8');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(index.includes('id="fe-publica" hidden'), 'tela escondida por padrão');
assert.ok(index.includes(SWORN_DISCLAIMER), 'disclaimer exato na tela');
assert.ok(index.includes('id="baixar-minuta"') && index.includes('id="baixar-conformidade"'));
assert.ok(basico.includes('screen.hidden = !swornBox.checked'), 'só com juramentado');
assert.ok(basico.includes('api.tpicMinuta') && basico.includes('api.conformitySheet'));
// roadmap matriz + diário registram fé pública/TPIC
const matriz = fs.readFileSync('docs/roadmap-matriz.md', 'utf8');
assert.match(matriz, /Fé pública \/ TPIC/);
assert.match(matriz, /humano\/TPIC/);
console.log('fim-fe-1196 ok');
