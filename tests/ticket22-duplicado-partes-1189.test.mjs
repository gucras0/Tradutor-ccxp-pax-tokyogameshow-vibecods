// Ticket #22 (1.1.89): mesmo arquivo 2x (mesmo SHA) = Arquivo 1 e 2
// de 2; job pronto apagava checkpoint e súmula dizia 0 partes com
// 9/9 prontas; Retomar dizia 0 páginas com tradução em memória.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dedupeBookFiles, countTranslatedParts, savedInfoWithProject, partsDoneForTicket, buildTicket } from '../assets/basico.js';
const f = { name: 'livro.pdf', size: 123, lastModified: 7 };
const ded = dedupeBookFiles([f, { ...f }, { name: 'outro.pdf', size: 9, lastModified: 1 }]);
assert.equal(ded.files.length, 2); assert.equal(ded.duplicates.length, 1);
// mesmo nome/tamanho, arquivo diferente (lastModified) não é duplicado
assert.equal(dedupeBookFiles([f, { ...f, lastModified: 8 }]).files.length, 2);
const project = { parts: Array.from({length:9},(_,i)=>({translation:'t'+i,start:i+1,end:i+1})) };
assert.equal(countTranslatedParts(project), 9);
assert.deepEqual(savedInfoWithProject([], project.parts), { parts: 9, pages: 9, totalParts: 9 });
assert.equal(partsDoneForTicket({ doneParts: 9, lastBreath: { idx: 0 } }), 9);
const t = buildTicket({ version: '1.1.89', stage: 'Arquivo 2 de 2', partsDone: partsDoneForTicket({ doneParts: 9 }) });
assert.ok(t.body.includes('9 parte(s) prontas'), t.body);
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(src.includes('uniqueJobs'), 'jobs deduplicados');
assert.ok(src.includes('completedPartsCount += countTranslatedParts'), 'job pronto conta');
assert.ok(src.includes('savedInfoWithProject(savedParts.get(currentJobKey)'), 'retomar conta memória');
console.log('ticket22: duplicado uma vez, partes prontas e retomar honestos');
