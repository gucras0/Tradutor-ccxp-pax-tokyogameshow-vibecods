// Audiolivro: capítulos/trechos/roteiro com texto sintético SAMPLE.
// Rodar: node tests/audiolivro.test.mjs
import assert from 'node:assert';
import { chunkText, narrationScript, splitChapters } from '../assets/audiolivro.js';

const pages = [
  '# Capítulo Um SAMPLE\n\n' + 'Era uma vez uma pessoa sintética. Ela morava numa rua inventada, número 123. '.repeat(4),
  'Continuação da mesma página sem título novo. '.repeat(6),
  '## Capítulo Dois SAMPLE\n\nOutra pessoa falsa chegou. Trouxe uma fatura falsa de R$ 999,99.'
];
const chapters = splitChapters(pages);
assert.equal(chapters.length, 2);
assert.equal(chapters[0].title, 'Capítulo Um SAMPLE');
assert.ok(chapters[0].chunks.length >= 2);
assert.ok(chapters.every(c => c.chunks.every(chunk => chunk.length <= 300)));
assert.ok(!chapters[0].text.includes('#'));

const chunks = chunkText('Frase curta. '.repeat(60));
assert.ok(chunks.length > 1 && chunks.every(c => c.length <= 280));

const md = narrationScript(chapters);
assert.ok(md.includes('## Capítulo 1: Capítulo Um SAMPLE') && md.includes('1. '));
const txt = narrationScript(chapters, { format: 'txt' });
assert.ok(txt.includes('Capítulo 2: Capítulo Dois SAMPLE'));
console.log('audiolivro.test.mjs OK — capítulos, trechos e roteiro sintéticos SAMPLE');
