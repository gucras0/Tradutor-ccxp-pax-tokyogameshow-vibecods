// Qwen ordem 2: hedging só opt-in, só últimos 10%, contador bate
// com metrics.hedges. Stub fetchImpl, zero token real.
import assert from 'node:assert/strict';
import { createProject, automateTranslation } from '../assets/api.js';
async function run(extra) {
  let calls = 0;
  const fetchImpl = async (url, init) => { calls++;
    const slow = String(url).includes('generativelanguage');
    await new Promise(r => setTimeout(r, extra.hedge ? 40 : (slow ? 40 : 1))); // 1.1.74: reserva cancelada se primária vence antes do delay; p/ hedge sair, primária precisa estar lenta de verdade
    const body = JSON.parse(init.body);
    const text = body.contents?.[0]?.parts?.[0]?.text || body.messages?.[0]?.content || '';
    const n = text.match(/Pagina (\d+)/)[1];
    const out = `<!-- página ${n} -->\nTraduzido ` + 'texto '.repeat(80);
    return { ok:true, status:200, headers:{get:()=>null}, json: async () => slow
      ? {candidates:[{content:{parts:[{text:out}]}}]} : {choices:[{message:{content:out}}]} };
  };
  const book = Array.from({length:20},(_,i)=>`Pagina ${i+1} texto simples para traduzir conferir bem. `.repeat(300));
  const project = createProject({pages:book, glossary:[]});
  const r = await automateTranslation(project, { provider:'gemini', apiKey:'x',
    targetLanguage:'português brasileiro', concurrency:1, fetchImpl, maxFixRounds:0,
    keyPool:[{provider:'gemini',apiKey:'lenta'},{provider:'groq',apiKey:'rapida'}], ...extra });
  await new Promise(r2 => setTimeout(r2, 120)); // perdedora do race termina (custo assumido)
  return { calls, hedges: r.metrics.hedges };
}
const off = await run({});
assert.equal(off.hedges, 0, 'sem opt-in: 0 hedge');
assert.equal(off.calls, 20, 'sem opt-in: 1 chamada/parte, got '+off.calls);
const on = await run({ hedge:true, hedgeDelayMs:0 });
assert.ok(on.hedges >= 1 && on.hedges <= 2, 'hedge só nos últimos 10% de 20 = até 2, got '+on.hedges);
assert.equal(on.calls, 20 + on.hedges, `contador ${on.calls} == 20 + hedges ${on.hedges}`);
console.log('qwen-hedging-stub: ok', {off, on});
