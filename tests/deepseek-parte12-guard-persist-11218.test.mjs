import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { persistPartsDecision, savedPartsInfo, estimateLines } from '../assets/basico.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// DeepSeek parte 12: persistParts calculava guard.blocked e setava
// merged mesmo assim. Se merged regredir, memoria/UI nao pode regredir,
// mas parte nova boa do merged nao pode ser descartada junto.
{
  const existing = ['<!-- página 1 --> a <!-- página 2 --> b <!-- página 3 --> c', 'parte dois pronta'];
  const merged = ['texto novo sem marcador ' + 'x'.repeat(100), 'parte dois pronta', 'parte tres nova pronta'];
  const decision = persistPartsDecision(existing, merged);
  assert.equal(decision.guard.blocked, true, 'cenario tinha que bloquear: ' + JSON.stringify(decision.guard));
  assert.equal(decision.parts[0], existing[0], 'paginas/marcadores regrediram em memoria');
  assert.equal(decision.parts[2], merged[2], 'parte nova boa foi descartada junto');
  assert.ok(savedPartsInfo(decision.parts).pages >= savedPartsInfo(existing).pages);
  assert.ok(savedPartsInfo(decision.parts).parts >= savedPartsInfo(existing).parts);
}
// Sem regressao, merged entra inteiro (reparo nao trava).
{
  const existing = ['<!-- página 1 --> a'];
  const merged = ['<!-- página 1 --> A reparada ' + 'y'.repeat(80), 'nova'];
  const decision = persistPartsDecision(existing, merged);
  assert.equal(decision.guard.blocked, false);
  assert.deepEqual(decision.parts, merged);
}
// Fiacao real: persistParts usa a decisao e pending/suspect continuam
// sendo atualizados depois (guard nao vira retorno precoce).
{
  const basico = read('assets/basico.js');
  const inicio = basico.indexOf('const persistParts =');
  const trecho = basico.slice(inicio, basico.indexOf('const uncertainNow', inicio));
  assert.match(trecho, /persistPartsDecision\(existingParts,merged\)/);
  assert.match(trecho, /savedParts\.set\(currentJobKey, decision\.parts\)/);
  assert.ok(trecho.indexOf('savedPendingRepair') > trecho.indexOf('savedParts.set'));
  assert.ok(trecho.indexOf('savedSuspectParts') > trecho.indexOf('savedParts.set'));
  assert.doesNotMatch(trecho, /if\s*\(guard\.blocked\)\s*return/);
}
// DeepSeek parte 13: peakMultiplier=2 entra no maximo do preco,
// texto da estimativa tem que dizer isso sem inventar preco.
{
  const ds = estimateLines([{ name: 'a.pdf', chars: 16000 }], 1,
    [{ provider: 'deepseek', model: 'deepseek-chat' }]).join('\n');
  assert.match(ds, /máximo pode incluir pico/, 'pico DeepSeek escondido no maximo');
  const gm = estimateLines([{ name: 'a.pdf', chars: 16000 }], 1,
    [{ provider: 'gemini', model: 'gemini-3.5-flash-lite' }]).join('\n');
  assert.doesNotMatch(gm, /pico/, 'pico inventado para provedor sem peakMultiplier');
}
console.log('deepseek-parte12-guard-persist-11218 ok');
