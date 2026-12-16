import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { buildPrompt, buildFixPrompt, createProject, exportReport } from '../assets/api.js';
import { cleanForm } from '../assets/basico.js';

const part = { source: '<!-- página 1 -->\nHe fumbled the roll in 2009.' };
const normal = buildPrompt(part, [], {});
const sworn = buildPrompt(part, [], { sworn: true });
assert.ok(!normal.includes('MODO JURAMENTADO'), 'sem opção, prompt igual');
assert.ok(sworn.includes('MODO JURAMENTADO: fidelidade integral'), 'juramentado no prompt');
assert.ok(sworn.includes('nada omitir, acrescentar, resumir'), 'nada omitir/acrescentar');
assert.ok(sworn.includes('não se corrige calado'), 'erro do original sinalizado');
assert.ok(buildFixPrompt(part, ['x'], [], { sworn: true }).includes('MODO JURAMENTADO'), 'correção juramentada');
assert.ok(!buildFixPrompt(part, ['x'], [], {}).includes('MODO JURAMENTADO'), 'correção normal sem modo');

const project = createProject({ pages: ['He fumbled.'], glossary: [], pdfName: 'livro.pdf' });
project.sworn = true; project.parts[0].translation = 'Ele sofreu fumble [N. do T.: falha crítica].';
const report = exportReport(project);
assert.ok(report.includes('tradução juramentada'), 'relatório diz o modo');
assert.ok(report.includes('Fé pública é ato pessoal do tradutor juramentado (TPIC)'), 'fé pública honesta pt');
assert.ok(report.includes('Public faith is the sworn translator'), 'fé pública honesta en');
project.sworn = false;
assert.ok(!exportReport(project).includes('juramentada'), 'sem modo, sem linha');

assert.equal(cleanForm({ sworn: true }).sworn, true, 'form guarda juramentado');
assert.equal(cleanForm({}).sworn, false, 'padrão desligado');

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(index.includes('id="juramentado"'), 'opção visível');
const guia = readFileSync(new URL('../assets/guia.js', import.meta.url), 'utf8');
assert.ok(guia.includes("juramentado: ['Tradução juramentada'"), 'explicação na Ajuda única (1.1.106 KISS)');
assert.ok(guia.includes('o site não promete isso'), 'site não promete fé pública');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes("sworn: $('juramentado').checked"), 'opção chega ao motor');
assert.ok(basico.includes('juramentado:'), 'auditoria registra o modo');
console.log('juramentado OK');
import { sha256Hex, HASH_MAX_BYTES } from '../assets/basico.js';
assert.equal(await sha256Hex(new TextEncoder().encode('abc')),
  'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'SHA-256 conhecido');
assert.match(await sha256Hex(new Uint8Array(HASH_MAX_BYTES + 1)), /^[a-f0-9]{64}$/,
  'gigante calcula em blocos, sem voltar inteiro pra memória');
// Página X de Y comportamental (LIC-281: juramentada pede folha a
// folha; fundo reconstruído sem fólio original não inventa rodapé).
const { folioForPage } = await import('../assets/layout.js');
assert.equal(folioForPage({}, { swornPageNumbers: true }, 2, 83),
  'Página 3 de 83', 'Página X de Y juramentado');
assert.equal(folioForPage({ background: { bytes: new Uint8Array([1]) } }, {}, 0, 83),
  '', 'sem fólio original, sem rodapé inventado');
console.log('juramentado hash/páginas OK');
