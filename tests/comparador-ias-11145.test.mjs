import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { orderCandidates, planComparison, sampleFromPages, scoreCandidate, runComparison } from '../assets/comparador-ias.js';

// Meta primeiro
const ordered = orderCandidates([
  { provider: 'gemini', model: 'gemini-2.5-flash' },
  { provider: 'groq', model: 'llama-3.3-70b-versatile' }]);
assert.equal(ordered[0].provider, 'groq');

// Restrito: zero chamadas, fallback declarado
let calls = 0;
const sample = sampleFromPages(['capa', 'x '.repeat(400) + 'Setting the Scene 2d6', 'fim']);
assert.ok(sample && sample.chars <= 3600);
const blocked = await runComparison({ candidates: ordered, sample, restricted: true,
  confirmFn: () => true, callCandidate: async () => { calls++; return 'x'; } });
assert.equal(blocked.allowed, false); assert.equal(calls, 0);
assert.match(blocked.reason, /nada sai/);

// Cancelar na estimativa: zero gasto
const cancelled = await runComparison({ candidates: ordered, sample,
  confirmFn: () => false, callCandidate: async () => { calls++; return 'x'; } });
assert.equal(cancelled.cancelled, true); assert.equal(calls, 0);

// Comparação roda só amostra, placar pune inglês/glossário
const res = await runComparison({ candidates: ordered, sample, targetLanguage: 'português brasileiro',
  confirmFn: msg => /amostra/.test(msg) && /Confirmar/.test(msg),
  qaFn: (part) => ({ issues: part.translation.includes('Setting') ? ['Possível resíduo em inglês: setting.', 'Termo obrigatório não usado: Scene = Cena.'] : [] }),
  callCandidate: async c => c.provider === 'groq'
    ? `<!-- página ${sample.page} -->\nPreparando a Cena, role 2d6.`
    : `<!-- página ${sample.page} -->\nSetting the Scene, role 2d6.` });
assert.equal(res.results.length, 2);
assert.equal(res.results[0].candidate.provider, 'groq');
assert.ok(res.results[0].score > res.results[1].score);
assert.equal(scoreCandidate({ source: 'a 2d6', translation: '' }).score, 0);
assert.equal(planComparison({ candidates: [ordered[0]], sampleChars: 100 }).allowed, false);

// Tela: desligado por padrão, fora da carga inicial
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes("id=comparar-ias"));
assert.ok(basico.includes('box.checked = false'));
assert.ok(basico.includes("import('./comparador-ias.js"));
assert.ok(!/^import .*comparador-ias/m.test(basico));
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.ok(sw.includes("'comparador-ias'"));
const core = sw.slice(sw.indexOf('CORE_ESSENTIAL'), sw.indexOf('const CORE ='));
assert.ok(!core.includes('comparador-ias'));
console.log('comparador-ias-11145 ok');
