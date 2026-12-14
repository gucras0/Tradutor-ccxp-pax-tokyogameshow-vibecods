// Frente 2 G3 (missão Jules): P01–P10 faltando P07 nunca sai como
// completo/100%. Vermelho v1.1.240: verifyFixLoop ok:true com P07
// vazia, "Pronto! 100" incondicional, checkpoint apagado na
// conclusão e pdfReal sem complete/missingPartNumbers.
// PDF parcial continua permitido (marcado), Retomar só P07.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, verifyFixLoop, exportPdfBook, automateTranslation } from '../assets/api.js';
import { completenessDecision } from '../assets/ocr-rota.js';

const src = n => `<!-- página ${n} -->\n` +
  `The brave knight number ${n} crossed the wide river and found the castle gate. `.repeat(6);
const tr = n => `<!-- página ${n} -->\n` +
  `O cavaleiro valente número ${n} atravessou o rio largo e achou o portão do castelo. `.repeat(6);
const saved9 = Array.from({ length: 10 }, (_, i) => i === 6 ? '' : tr(i + 1));

// Decisão pura: 9/10, falta P07, nunca 100.
{
  const d = completenessDecision({ saved: saved9, totalParts: 10 });
  console.log('frente2 decisao', d);
  assert.equal(d.prontas, 9); assert.equal(d.faltam, 1);
  assert.deepEqual(d.faltando, [7]); assert.deepEqual(d.retomar, [7]);
  assert.equal(d.complete, false); assert.equal(d.pct, 90);
  // Marcador-só = faltando; legitEmpty = completo; incerta = incompleto.
  const marker = [...saved9]; marker[6] = '<!-- página 7 -->';
  assert.deepEqual(completenessDecision({ saved: marker, totalParts: 10 }).faltando, [7]);
  const legit = completenessDecision({ saved: saved9, totalParts: 10, legitEmpty: [7] });
  assert.equal(legit.complete, true); assert.equal(legit.pct, 100);
  const unc = completenessDecision({ saved: saved9.map((t, i) => i === 6 ? tr(7) : t),
    totalParts: 10, uncertain: [7] });
  assert.equal(unc.complete, false, 'incerta não persistida não é completa');
  assert.deepEqual(unc.retomar, [7]);
  const full = completenessDecision({ saved: saved9.map((t, i) => i === 6 ? tr(7) : t), totalParts: 10 });
  assert.equal(full.complete, true); assert.equal(full.pct, 100);
  // Reparo/suspeita pendente também não é completo, mas não é faltando.
  const rep = completenessDecision({ saved: saved9.map((t, i) => i === 6 ? tr(7) : t),
    totalParts: 10, pendingRepair: [3] });
  assert.equal(rep.complete, false); assert.deepEqual(rep.faltando, []);
  assert.deepEqual(rep.retomar, [3]);
}

// verifyFixLoop enxerga a vazia: ok:false, missingParts [7], sem
// jogar em pendingRepair (reparo ≠ traduzir).
{
  const project = createProject({ pages: Array.from({ length: 10 }, (_, i) => src(i + 1)),
    glossary: [], pagesPerPart: 1 });
  project.parts.forEach((p, i) => { p.translation = i === 6 ? '' : tr(i + 1); });
  const r = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'g0',
    targetLanguage: 'português brasileiro', maxFixRounds: 0,
    fetchImpl: async () => { throw new Error('não devia chamar'); } });
  console.log('frente2 verify', { ok: r.ok, missing: r.missingParts, pending: project.pendingRepair });
  assert.equal(r.ok, false, 'vazia não é ok');
  assert.deepEqual(r.missingParts, [7]);
  assert.ok(!project.pendingRepair.includes(7), 'faltando não vira reparo');
}

// exportPdfBook: PDF parcial sai (bytes>0) marcado incompleto.
{
  let pdfLib = null;
  try { pdfLib = await import('pdf-lib'); } catch {}
  assert.ok(pdfLib, 'pdf-lib de teste presente (npm ci)');
  const project = createProject({ pages: Array.from({ length: 10 }, (_, i) => src(i + 1)),
    glossary: [], pagesPerPart: 1 });
  project.targetLanguage = 'português brasileiro';
  project.parts.forEach((p, i) => { p.translation = i === 6 ? '' : tr(i + 1); });
  const bytes = await exportPdfBook(project, { pdfLib, diagnostic: true }) // LIC-144 parcial só diagnóstico;
  console.log('frente2 pdf', { bytes: bytes.length, missing: project.pdfReal.missingParts,
    missingPartNumbers: project.pdfReal.missingPartNumbers, complete: project.pdfReal.complete });
  assert.ok(bytes.length > 0, 'PDF parcial permitido');
  assert.equal(project.pdfReal.missingParts, 1);
  assert.deepEqual(project.pdfReal.missingPartNumbers, [7]);
  assert.equal(project.pdfReal.complete, false);
}

// Retomar gasta só P07: 9 prontas intactas, exatamente 1 chamada.
{
  const project = createProject({ pages: Array.from({ length: 10 }, (_, i) => src(i + 1)),
    glossary: [], pagesPerPart: 1 });
  project.parts.forEach((p, i) => { p.translation = i === 6 ? '' : tr(i + 1); });
  const before = project.parts.map(p => p.translation);
  let calls = 0;
  const fetchImpl = async url => { calls++;
    return String(url).includes('generativelanguage')
      ? { ok: true, status: 200, headers: { get: () => null },
          json: async () => ({ candidates: [{ content: { parts: [{ text: tr(7) }] } }] }) }
      : { ok: true, status: 200, headers: { get: () => null },
          json: async () => ({ choices: [{ message: { content: tr(7) } }] }) }; };
  await automateTranslation(project, { provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
    targetLanguage: 'português brasileiro', fetchImpl,
    maxFixRounds: 0, sleepImpl: async () => {} });
  console.log('frente2 retomar', { calls });
  assert.equal(calls, 1, 'Retomar só P07, sem regastar prontas');
  project.parts.forEach((p, i) => { if (i !== 6) assert.equal(p.translation, before[i]); });
  assert.ok(project.parts[6].translation);
}

// Apresentação em basico.js: Pronto parcial, checkpoint retido,
// rótulo PDF parcial (fonte, sem DOM neste mock).
{
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(basico, /completenessDecision/, 'basico usa decisão de completude');
  assert.match(basico, /PDF parcial|parcial.*falta/i, 'rótulo parcial honesto');
  assert.ok(!/onStage\('Pronto!', 100/.test(basico),
    'Pronto 100 não é mais incondicional');
}
console.log('ok frente2-g3-completude-11241');
