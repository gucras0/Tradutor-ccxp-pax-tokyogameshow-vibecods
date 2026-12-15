import assert from 'node:assert/strict';
import { createProject, buildFixPrompt, repairWorthy, verifyFixLoop } from '../assets/api.js';

// ZIP34/ZIP35 v1.1.304: gate reprova certo (suspeita 1, sem PDF),
// mas repairCalls=0 e a pessoa fica sem livro.
const src = '<!-- página 1 -->\nHello world. The blue door is open. The green door is closed. Translate this page. Keep the image, the two columns and the page size.';
const bad = "<!-- página 1 -->\nTerehe'ẽ yvypóra. Pe rokẽ hũ blue [N. do T.: sem equivalente consagrado; explicação curta] ojao'o [N. do T.: sem equivalente consagrado; explicação curta]. Pe rokẽ hũ green [N. do T.: sem equivalente consagrado; explicação curta] ojao'o [N. do T.: sem equivalente consagrado; explicação curta]. Mbohasa ko kuatiarogue. Eñongatu ko ta'ãnga, mokõi colum [N. do T.: sem equivalente consagrado; explicação curta] ha kuatiarogue tuichakue.";
const good = "<!-- página 1 -->\nMaitei ko yvy ape ári. Pe rokẽ hovy ojepe'a. Pe rokẽ hovy oñemboty. Ejesavy'o ko jasypapaha. Eñongatu pe ta'angáva, umi mokõi coluna ha pe jasypapaha tuichakue.";
const reply = text => async (url, init) => {
  reply.prompt = JSON.parse(init.body).contents?.[0]?.parts?.[0]?.text || '';
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
};
const mk = () => { const p = createProject({ pages: [src], pagesPerPart: 1 });
  p.parts[0].translation = bad; p.targetLanguage = 'guarani'; return p; };

// Cor/inglês/nota sobrando é reparável, não só relatório.
assert.equal(repairWorthy(['cor trocada (blue → hũ) — conferir sentido']), true);
assert.equal(repairWorthy(['Possível resíduo em inglês: blue, green.']), true);
assert.equal(repairWorthy(['Nota do tradutor sobrando em palavra comum não traduzida (blue): traduzir a palavra, sem nota.']), true);

// Instrução fechada de cor no prompt de reparo.
const prompt = buildFixPrompt({ source: src, translation: bad },
  ['cor trocada (blue → hũ) — conferir sentido'], [], { targetLanguage: 'guarani' });
assert.match(prompt, /hovy/); assert.match(prompt, /hũ.*preto|preto.*hũ/);
assert.match(prompt, /sem nota|remova.*nota/i);

// Candidato corrigido libera dentro do teto, uma chamada só.
{
  const p = mk(); const fetchImpl = reply(good);
  const loop = await verifyFixLoop(p, { provider: 'gemini', apiKey: 'x',
    targetLanguage: 'guarani', fetchImpl });
  assert.equal(loop.aiCalls, 1, loop);
  assert.equal(p.parts[0].translation, good);
  assert.deepEqual(p.pendingRepair, []);
  assert.deepEqual(p.suspectParts, []);
  assert.match(reply.prompt, /hovy/);
}
// Candidato igual reprova nomeando, sem loop infinito.
{
  const p = mk(); const events = [];
  const loop = await verifyFixLoop(p, { provider: 'gemini', apiKey: 'x',
    targetLanguage: 'guarani', maxFixRounds: 3, fetchImpl: reply(bad),
    onProgress: e => events.push(e) });
  assert.equal(loop.aiCalls, 1, loop);
  assert.equal(loop.ok, false);
  assert.deepEqual(p.pendingRepair, [1]);
  assert.ok(events.some(e => e.phase === 'reparo-tentativa' && e.aceito === 0 && e.motivo), events);
}
console.log('reparo-suspeita-cor-302 ok');
