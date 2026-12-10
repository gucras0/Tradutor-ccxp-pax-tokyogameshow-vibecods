import assert from 'node:assert/strict';
import { splitOversizeText, makeParts, entityIssues, wikidataLabelTerm, PART_CHAR_BUDGET } from '../assets/api.js?v=1.1.126';
import { toVisualOrder, wrapLines } from '../assets/layout.js?v=1.1.126';
// segmentador: página gigante fatia por sentença, sem perder texto
const big = Array.from({length:700},(_,i)=>`Frase número ${i} do documento oficial.`).join(' ');
const chunks = splitOversizeText(big, 2000);
assert.ok(chunks.length > 3 && chunks.every(c => c.length <= 2100));
assert.equal(chunks.join('').replace(/\s+/g,''), big.replace(/\s+/g,''));
const parts = makeParts([big]);
assert.ok(parts.length > 1 && parts.every(p => p.start === 1 && p.end === 1));
// validador: 2,5 = 2.5 não acusa; 1994→1997 acusa; 1 não casa em 10
assert.deepEqual(entityIssues('nota 2,5 em 1994','grade 2.5 in 1994'), []);
assert.ok(entityIssues('em 1994','in 1997').length);
assert.ok(entityIssues('total 1 item','total 10 items').length);
// wikidata Q-ID
const fetchFn = async url => ({ json: async () => url.includes('pageprops') ? {query:{pages:{1:{pageprops:{wikibase_item:'Q115143'}}}}} : {entities:{Q115143:{labels:{pt:{value:'Supremo Tribunal Federal'}}}}} });
const pair = await wikidataLabelTerm('Federal Supreme Court', { fetch: fetchFn });
assert.equal(pair.translation, 'Supremo Tribunal Federal');
assert.ok(pair.rank < 60);
// BiDi siríaco/thaana + quebra sem espaços
assert.notEqual(toVisualOrder('ܫܠܡܐ'), 'ܫܠܡܐ');
const lines = wrapLines('ภาษาไทยไม่มีช่องว่างระหว่างคำเลยสักนิดเดียว', 50, t => t.length * 5);
assert.ok(lines.length > 1 && lines.every(l => l.length * 5 <= 55));
console.log('modulos-universais ok');
