import test from 'node:test'; import assert from 'node:assert/strict';
import { glossaryCollector, mergeGlossaries, trainingScanWarning } from '../assets/basico.js';
import * as api from '../assets/api.js';
// Campo 09/12/2026: Chronicles (Lexicon EN) + O Mundo escaneado,
// diálogo dizia ambas escaneadas/0 termos, juramentada, UI EN.
const lexicon = `Lexicon\n10 Again: A result of 10 on any die is re-rolled in an attempt to achieve more successes here.\naction: A task that takes all of a character time and attention in the scene.\nadvantage: A character trait such as Health or Willpower measured in dots.\n`;
test('monolíngue EN não é descartado no merge', () => {
  const c = glossaryCollector(api, { filename: 'chronicles.pdf' }); c.push(lexicon);
  const merged = mergeGlossaries([c.finish(), []]);
  assert.ok(merged.length >= 3, merged.length);
  assert.ok(merged.every(t => t.definition && !t.translation));
  const prompt = api.buildPrompt({ source: 'Take an action now.' }, merged, {});
  assert.match(prompt, /action = \(sem equivalente na carga/);
  assert.match(prompt, /N\. do T\./);
  const qa = api.qaTranslation({ start:1, end:1, source:'<!-- página 1 --> action', translation:'<!-- página 1 --> ação' }, merged, {});
  assert.ok(!qa.issues.some(i => /obrigatório/.test(i)));
});
test('aviso por arquivo, no idioma da UI, sem bloquear com termos', () => {
  const en = trainingScanWarning(['o-mundo.pdf'], { lang:'en', glossaryTerms:97, sworn:true });
  assert.match(en, /o-mundo\.pdf.*scanned/); assert.match(en, /97 term/); assert.doesNotMatch(en, /chronicles/i);
  const pt = trainingScanWarning(['o-mundo.pdf'], { lang:'pt-BR', glossaryTerms:0, sworn:true });
  assert.match(pt, /escaneada/); assert.match(pt, /juramentada/);
  const en0 = trainingScanWarning(['o-mundo.pdf'], { lang:'en-US', glossaryTerms:0, sworn:true });
  assert.match(en0, /sworn translation/); assert.doesNotMatch(en0, /Continuar/);
});
