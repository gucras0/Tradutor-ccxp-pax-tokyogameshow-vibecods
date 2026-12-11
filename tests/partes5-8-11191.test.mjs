// Partes 5-8 (Hayaku): ordem/contagem de páginas, denominador, NOTICE.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { conferirOrdemPaginas } from '../assets/diagrama.js';
import { ledgerEvento } from '../assets/ledger-local.js';

// 6: ordem e contagem antes de liberar — perdida/duplicada/fora reprova
assert.equal(conferirOrdemPaginas({total:3,marcadores:[1,2,3]}).ok,true);
assert.equal(conferirOrdemPaginas({total:3,marcadores:[1,3]}).ok,false,'perdida reprova');
assert.equal(conferirOrdemPaginas({total:3,marcadores:[1,2,2,3]}).ok,false,'duplicada reprova');
assert.equal(conferirOrdemPaginas({total:3,marcadores:[2,1,3]}).ok,false,'fora de ordem reprova');
assert.equal(conferirOrdemPaginas({total:3,marcadores:[1,2,4]}).ok,false,'fora do total reprova');
const r=conferirOrdemPaginas({total:4,marcadores:[1,3,3]});
assert.deepEqual(r.faltando,[2,4]); assert.deepEqual(r.duplicadas,[3]);
// sem marcadores: não inventa prova — inconclusivo, não ok fingido
assert.equal(conferirOrdemPaginas({total:3,marcadores:[]}).ok,false);
assert.equal(conferirOrdemPaginas({total:3,marcadores:[]}).inconclusivo,true);
// fiação: prova da ordem na tela usa a conferência
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.ok(basico.includes('conferirOrdemPaginas'),'basico confere ordem antes de baixar');

// 7: denominador no ledger do Tradutor também
for (const x of ['iniciou','completou','abandonou','recusou'])
  assert.ok(ledgerEvento({tipo:'tarefa',resultado:x}),'tarefa:'+x);

// 8: NOTICE
assert.ok(existsSync(new URL('../NOTICE.md',import.meta.url)),'NOTICE.md existe');
const notice=readFileSync(new URL('../NOTICE.md',import.meta.url),'utf8');
assert.ok(/AGPL-3\.0/.test(notice)&&/Apache-2\.0/.test(notice)&&/MIT/.test(notice));
assert.ok(/NLLB|Llama/.test(notice),'modelo não-livre nomeado no NOTICE');
assert.ok(/sem hash fixado|não fixado/.test(notice),'limite honesto dito');
console.log('ok partes5-8 1.1.191');
