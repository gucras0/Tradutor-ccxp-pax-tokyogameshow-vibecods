import assert from 'node:assert/strict';
import { partsDoneForTicket, buildTicket } from '../assets/basico.js';
assert.equal(partsDoneForTicket({lastBreath:{idx:44}}),44);
assert.equal(partsDoneForTicket({savedParts:0,allSavedParts:44,lastBreath:{idx:44}}),44);
assert.equal(partsDoneForTicket({}),0);
const t=buildTicket({version:'1.1.82',stage:'Guardado',partsDone:44,lastBreath:{step:'translate',idx:44,total:75,version:'1.1.79',t:Date.now()}});
assert.ok(t.body.includes('44 parte(s) prontas'), t.body);
// Varredura 17/12/2026: guardado antigo em página nova é atualização
// normal, sem mandar recarregar (falso positivo corrigido).
assert.ok(t.body.includes('atualização normal'), t.body);
assert.ok(!t.body.includes('cache velho'), t.body);
console.log('ticket16 ok');
