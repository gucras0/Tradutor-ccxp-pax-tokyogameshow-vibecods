import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const roadmap = readFileSync('docs/ROADMAP.md','utf8');
const matriz = readFileSync('docs/roadmap-matriz.md','utf8');
const diario = readFileSync('docs/diario-de-desenvolvimento.md','utf8');
for (const need of ['Universal Brain Model da Meta','EEG','CC BY-NC 4.0','código MIT','não é API de tradução/chat','consentimento','Nada implementado'])
  assert.ok(roadmap.includes(need), 'roadmap sem: '+need);
assert.ok(roadmap.includes('- [ ] **Universal Brain Model'), 'item não está aberto');
assert.ok(matriz.includes('Universal Brain Model da Meta'), 'matriz sem linha');
assert.ok(diario.includes('Roadmap Universal Brain Model da Meta'), 'diário sem entrada');
console.log('ok roadmap-universal-brain');
