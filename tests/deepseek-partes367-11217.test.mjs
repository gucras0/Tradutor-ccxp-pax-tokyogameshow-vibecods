import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betterPartText, progressGuardDecision } from '../assets/ocr-rota.js';
import { partsForCheckpoint, savedPartsInfo } from '../assets/basico.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// DeepSeek partes 3/6/7: Montar (buildPlan) nao passava maxRetries,
// default api.js = 2: retry na mesma chave lotada queima fichinha e
// api-retry + api-error inflam erros429/5xx. Principal/reparo usam 0.
{
  const basico = read('assets/basico.js');
  const trecho = basico.slice(basico.indexOf('buildPlan: async'), basico.indexOf('applyPlan,'));
  assert.match(trecho, /maxRetries:\s*0/, 'Montar sem maxRetries:0 (default 2 retenta e infla sensor)');
}
// Guard persistParts: parte curta guardada com marcadores de pagina
// nao pode ser trocada por texto novo sem marcador (paginas regrediam
// e guard.blocked era calculado sem impedir o set).
{
  const oldText = '<!-- página 1 --> aaa <!-- página 2 --> bbb <!-- página 3 --> ccc';
  const newText = 'x'.repeat(120);
  assert.equal(betterPartText(oldText, newText), oldText, 'marcador curto perdido no merge');
  const existing = [oldText];
  const merged = partsForCheckpoint(existing, [{ translation: newText, source: 'y'.repeat(120) }]);
  const guard = progressGuardDecision(savedPartsInfo(existing), savedPartsInfo(merged));
  assert.equal(guard.blocked, false, 'paginas regrediram: ' + JSON.stringify(guard));
  assert.equal(savedPartsInfo(merged).pages, 3);
  // Texto novo com marcadores iguais entra (reparo nao trava).
  const repaired = '<!-- página 1 --> A <!-- página 2 --> B <!-- página 3 --> C ' + 'z'.repeat(80);
  assert.equal(betterPartText(oldText, repaired), repaired);
}
console.log('deepseek-partes367-11217 ok');
