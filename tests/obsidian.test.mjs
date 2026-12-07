// Cofre Obsidian: biblioteca + grafo em Markdown ligado + Canvas.
// Rodar: node tests/obsidian.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { buildObsidianVault } from '../assets/obsidian.js';
import { createZip } from '../assets/zip.js';

const files = buildObsidianVault({
  library: [{ name: 'SWADE PT-BR.pdf', text: 'Seasoned é Experiente.', addedAt: 1765000000000 }],
  graph: {
    nodes: [
      { id: 'no-a', title: 'Testes de Característica', status: 'aprendido', topic: 'SWADE' },
      { id: 'no-b', title: 'Dados Selvagens', status: 'aprendendo' },
    ],
    edges: [{ from: 'no-a', to: 'no-b' }],
  },
  exportedAt: new Date('2026-12-07T00:00:00Z'),
});
const byName = new Map(files.map(f => [f.name, f.data]));
assert.ok(byName.has('README.md'));
assert.ok(byName.has('Biblioteca/SWADE PT-BR.md'));
assert.ok(byName.has('Conceitos/Testes de Característica.md'));
assert.ok(byName.has('Mapa.canvas'));
assert.match(byName.get('README.md'), /\[\[Biblioteca\/SWADE PT-BR\]\]/);
assert.match(byName.get('README.md'), /\[\[Conceitos\/Dados Selvagens\]\]/);
assert.match(byName.get('Conceitos/Testes de Característica.md'), /\[\[Conceitos\/Dados Selvagens\]\]/);
assert.match(byName.get('Biblioteca/SWADE PT-BR.md'), /Seasoned é Experiente/);
const canvas = JSON.parse(byName.get('Mapa.canvas'));
assert.equal(canvas.nodes.length, 3);
assert.equal(canvas.edges.length, 1);
assert.ok(canvas.nodes.every(n => n.type === 'file' && n.file.endsWith('.md')));
const zip = createZip(files);
assert.equal(zip[0], 0x50); assert.equal(zip[1], 0x4b); // PK
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /Exportar cofre Obsidian/);
assert.match(app, /load\('obsidian'\)/);
console.log('obsidian.test.mjs OK — cofre Markdown ligado + Canvas');
