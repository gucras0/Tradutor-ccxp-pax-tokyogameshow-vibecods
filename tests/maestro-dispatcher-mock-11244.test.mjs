import assert from 'node:assert/strict';
import { createDispatcherMock } from '../tools/maestro-dispatcher-mock.mjs';

// Mock sem IA real: fetchImpl só conta. Prova obediência ao teto e
// às travas, NÃO economia real de fichinha.
let fetches = 0;
const fetchImpl = async job => {
  fetches++;
  await new Promise(resolve => setTimeout(resolve, 1));
  return { ok: true, jobId: job.jobId, attempt: job.attempt };
};
const dispatcher = createDispatcherMock({
  fetchImpl,
  policies: {
    translation: { budget: 1 },
    repair: { budget: 1 },
    glossary: { budget: 0 },
    'key-test': { budget: 1 },
    'local-model': { budget: 0, deviceBudget: 1 },
  },
});

// Orçamento 1 com 10 pedidos = 1 fetch; 9 adiados, não "evitados".
const ten = await Promise.all(Array.from({ length: 10 }, (_, i) =>
  dispatcher.dispatch({ class: 'translation', jobId: `book|part-${i + 1}|translate|v1` })));
assert.equal(ten.filter(r => r.status === 'done').length, 1);
assert.equal(ten.filter(r => r.status === 'deferred' && r.reason === 'budget').length, 9);
assert.equal(fetches, 1);
assert.equal(dispatcher.counters().avoided.saved, 0);
assert.equal(dispatcher.counters().deferred.budget, 9);

// Guardado e QA local suficiente = chamada evitada de verdade.
assert.equal((await dispatcher.dispatch({
  class: 'repair', jobId: 'book|part-1|repair|v1', saved: true,
})).status, 'avoided');
assert.equal((await dispatcher.dispatch({
  class: 'repair', jobId: 'book|part-2|repair|v1', localSufficient: true,
})).status, 'avoided');
assert.equal(fetches, 1);
assert.deepEqual(dispatcher.counters().avoided, { saved: 1, local: 1 });

// Classe ausente/sem permissão e jobId ausente: zero fetch.
assert.equal((await dispatcher.dispatch({ class: 'unknown', jobId: 'x' })).reason, 'permission');
assert.equal((await dispatcher.dispatch({ class: 'repair' })).reason, 'permission');
assert.equal(fetches, 1);

// Restrito nunca sai para provedor externo.
assert.equal((await dispatcher.dispatch({
  class: 'repair', jobId: 'restricted|part-3|repair|v1', restricted: true,
})).reason, 'restricted');
assert.equal(fetches, 1);

// Cooldown: zero fetch adicional; é adiado, não economia.
dispatcher.setCooldown('repair', Date.now() + 60_000);
assert.equal((await dispatcher.dispatch({
  class: 'repair', jobId: 'book|part-3|repair|v1',
})).reason, 'cooldown');
assert.equal(fetches, 1);
dispatcher.setCooldown('repair', 0);

// Em voo: mesma identidade lógica não duplica gasto.
const [a, b] = await Promise.all([
  dispatcher.dispatch({ class: 'repair', jobId: 'book|part-4|repair|v1' }),
  dispatcher.dispatch({ class: 'repair', jobId: 'book|part-4|repair|v1' }),
]);
assert.equal(a.status, 'done');
assert.equal(b.status, 'done');
assert.equal(fetches, 2, 'duas solicitações iguais em voo = 1 fetch');
assert.equal(dispatcher.counters().deduplicated, 1);

// Reserva/chamada interna passa pelo mesmo orçamento da classe.
let reserveFetches = 0;
const reserveDispatcher = createDispatcherMock({
  fetchImpl: async () => { reserveFetches++; return { ok: true }; },
  policies: { translation: { budget: 1 } },
});
const reserve = await reserveDispatcher.dispatch({
  class: 'translation',
  jobId: 'book|part-9|translate|v1',
  execute: async ({ fetch }) => {
    await fetch('principal');
    return fetch('reserva');
  },
});
assert.equal(reserve.status, 'error');
assert.equal(reserve.code, 'budget');
assert.equal(reserveFetches, 1, 'reserva não fura o teto');

// Parar do dono: zero fetch novo; Retomar só do faltante.
dispatcher.stop();
assert.equal((await dispatcher.dispatch({
  class: 'key-test', jobId: 'key|test|v1',
})).reason, 'stopped');
assert.equal(fetches, 2);
dispatcher.resume();
assert.equal((await dispatcher.dispatch({
  class: 'key-test', jobId: 'key|test|v1',
})).status, 'done');
assert.equal(fetches, 3);

// Modelo local não gasta fichinha, mas tem teto de aparelho.
assert.equal((await dispatcher.dispatch({
  class: 'local-model', jobId: 'local|part-1|translate|v1', restricted: true,
})).status, 'local');
assert.equal((await dispatcher.dispatch({
  class: 'local-model', jobId: 'local|part-2|translate|v1', restricted: true,
})).reason, 'device');
assert.equal(fetches, 3);

const counters = dispatcher.counters();
assert.equal(counters.fetches, 3);
assert.ok(counters.intentions > counters.fetches);
console.log('maestro dispatcher mock 1.1.244 ok (sem IA real, economia NÃO MEDIDA)');
