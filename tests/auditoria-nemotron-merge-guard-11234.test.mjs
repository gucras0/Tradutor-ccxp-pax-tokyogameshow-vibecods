// Nemotron merge/guard/trailingSaver (12/12/2026): patches 1-5
// auditados contra v1.1.236, nenhum defeito provado — este teste
// trava as recusas com prova executável, sem tocar produção.
// 4) running undefined: FALSO, declarado no mesmo escopo (basico.js).
// 3) force paralelo no trailingSaver: quebraria single-flight.
// 5) apagar savedParts.set do persistParts: já recusado na 1.1.235
//    (Cópia #74/monotônico; confirmação é a promise do saver).
// 1) reparo curto com mais marcadores: hipótese, enfraquece anti-veneno.
// 2) savedPartsInfo pages: end/start já manda; patch era redundante.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betterPartText, mergePartsMonotonic, progressGuardDecision }
  from '../assets/ocr-rota.js';
import { mergeSavedParts, persistPartsDecision, savedPartsInfo, createTrailingSaver }
  from '../assets/basico.js';

const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
// running declarado antes de otherTabActive, mesmo módulo/escopo
assert.ok(src.search(/let controller = null,[^;]*running = false/) <
  src.indexOf('const otherTabActive'), 'running declarado antes do uso');
assert.match(src, /return !running&&a&&a\.id!==window\.__trTabId/);

// mergeSavedParts sem countParts: betterPartText nunca devolve vazio
// se um lado tem texto, logo contagem não regride
const count = a => a.filter(t => String(t || '').trim()).length;
for (const [oldP, newP] of [
  [['a', 'b', ''], ['', 'b2', 'c']],
  [['x'.repeat(500)], ['curto']],
  [[''], ['nova']],
  [['pronta'], []],
]) assert.ok(count(mergeSavedParts(oldP, newP)) >= count(oldP));

// anti-veneno segue: curto demais não apaga longo; reparo substancial entra
assert.equal(betterPartText('x'.repeat(500), 'curto'), 'x'.repeat(500));
assert.equal(betterPartText('x'.repeat(500), 'reparo '.repeat(60)), 'reparo '.repeat(60));
assert.deepEqual(mergePartsMonotonic(['a'], ['']), ['a']);

// guard: menor bloqueia, candidate absorve parte nova boa
assert.equal(progressGuardDecision({ pages: 10, parts: 5 }, { pages: 5, parts: 3 }).blocked, true);
const dec = persistPartsDecision(['p1', 'p2'], ['p1', 'p2', 'p3']);
assert.equal(dec.guard.blocked, false);
assert.deepEqual(dec.parts, ['p1', 'p2', 'p3']);

// pages: end/start manda sobre marcador; sem end/start conta marcador
assert.equal(savedPartsInfo(['texto sem marcador'], [{ start: 10, end: 12 }]).pages, 3);
assert.equal(savedPartsInfo(['<!-- página 1 --> a <!-- página 2 --> b'], [{}]).pages, 2);

// trailingSaver: force durante running enfileira 1 trailing, nunca
// 2 saves ao mesmo tempo (patch 3 da Nemotron quebraria isto)
{
  let concurrent = 0, maxConcurrent = 0, saves = 0;
  const saver = createTrailingSaver(async () => {
    concurrent++; maxConcurrent = Math.max(maxConcurrent, concurrent);
    await new Promise(r => setTimeout(r, 20));
    concurrent--; saves++;
  });
  await Promise.all([saver.request(true), saver.request(true), saver.request(true)]);
  assert.equal(maxConcurrent, 1, 'single-flight');
  assert.equal(saves, 2, 'atual + 1 trailing lendo estado novo');
}
console.log('ok auditoria-nemotron-merge-guard-11234');
