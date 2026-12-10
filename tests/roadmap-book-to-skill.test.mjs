import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const doc = readFileSync('docs/book-to-skill-carga.md','utf8');
const roadmap = readFileSync('docs/ROADMAP.md','utf8');
const matriz = readFileSync('docs/roadmap-matriz.md','utf8');
for (const need of ['SKILL.md','capítulo','glossário','origem','carga de treinamento','restrito nunca sai','estimativa','nada disso existe ainda','simplifyinai'])
  assert.ok(doc.includes(need), 'doc sem: '+need);
assert.ok(roadmap.includes('book-to-skill') && roadmap.includes('- [ ]'), 'roadmap sem item aberto');
assert.ok(matriz.includes('Livro → skill'), 'matriz sem linha');
console.log('ok roadmap-book-to-skill');
