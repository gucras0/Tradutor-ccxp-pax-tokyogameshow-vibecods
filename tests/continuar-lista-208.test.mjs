import assert from 'node:assert/strict';
import { PART_STATES, partState, validPartTransition, evidenceIndex }
  from '../assets/evidence.js';
import { consolidateAudit } from '../assets/basico.js';

// LIC-208: máquina de estados formal nomeada (REQ-11/F3).
for (const s of ['pendente', 'processando', 'traduzida', 'qa', 'reparo',
  'suspeita', 'guardada', 'retomada', 'validada', 'exportada', 'pronta',
  'erro']) assert.ok(PART_STATES.includes(s), `estado ${s} nomeado`);

const base = { targetLanguage: 'guarani', sourceLanguage: 'inglês',
  verifyFix: { ok: true }, suspectParts: [], pendingRepair: [],
  gateRecords: [{ verdict: 'ACEITA', reasons: [] }],
  parts: [{ source: 'Hello.', translation: 'Maitei.', origin: 'mt',
    saved: true, evidence: { status: 'ok', reasons: [], engine: 'mt',
      qa: { ok: true, issues: [] }, gateVerdict: 'ACEITA',
      sourceHash: 'fnv1a-1', translationHash: 'fnv1a-2' } }] };
assert.equal(partState(base, base.parts[0], 0).state, 'pronta');
assert.equal(partState({ ...base, exportedAt: 1 }, base.parts[0], 0).state,
  'exportada');
assert.equal(partState(base, { source: 'Hello.' }, 0).state, 'pendente');
assert.equal(partState(base, { source: 'Hello.', processing: true }, 0).state,
  'processando');
assert.equal(partState({ ...base, suspectParts: [1] }, base.parts[0], 0).state,
  'suspeita');
assert.equal(partState({ ...base, pendingRepair: [1] }, base.parts[0], 0).state,
  'reparo');

// Estado impossível não vira pronta: exportado com suspeita, guardado
// sem tradução, gate ACEITA com QA reprovado.
const imp = partState({ ...base, exportedAt: 1, suspectParts: [1] },
  base.parts[0], 0);
assert.notEqual(imp.state, 'exportada');
assert.ok(imp.impossible.includes('exportada-com-suspeita'));
assert.ok(partState(base, { source: 'Hello.', saved: true }, 0)
  .impossible.includes('guardada-sem-traducao'));
const qaBad = structuredClone(base);
qaBad.parts[0].evidence.qa = { ok: false, issues: ['número'] };
assert.ok(partState(qaBad, qaBad.parts[0], 0)
  .impossible.includes('validada-com-qa-reprovado'));

// Transições: caminho feliz passa, salto pendente→pronta não.
assert.equal(validPartTransition('pendente', 'processando'), true);
assert.equal(validPartTransition('validada', 'pronta'), true);
assert.equal(validPartTransition('pendente', 'pronta'), false);
assert.equal(validPartTransition('pronta', 'pendente'), false);
assert.equal(validPartTransition('suspeita', 'reparo'), true);

// Índice carrega estado; auditoria conta impossíveis sem texto/chave.
const idx = evidenceIndex({ ...base, exportedAt: 1, suspectParts: [1] });
assert.equal(idx[0].state, 'suspeita');
assert.ok(idx[0].impossible.length >= 1);
assert.equal(idx[0].complete, false);
const audit = consolidateAudit([{ ...base, exportedAt: 1, suspectParts: [1],
  metrics: { attempted: 1, parts: 1, keyStats: [] } }]);
assert.ok(audit.metrics.evidenceImpossible >= 1);
assert.equal(audit.metrics.partStates.suspeita, 1);
console.log('continuar-lista-208 ok');

// LIC-208 REQ-05: uma única página esperada em branco (não só a 1ª,
// não só 2+) barra a entrega depois da remontagem; diagnóstico
// marcado continua saindo. Borda segue aviso (arte full-bleed).
{
  const { exportPdfBook } = await import('../assets/api.js');
  let pdfLib = null;
  for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
    process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
    try { pdfLib = await import(c); break; } catch {}
  if (pdfLib?.PDFDocument) {
    const pages = [1, 2, 3].map(i =>
      `Página ${i} com texto bastante para desenhar na folha inteira do livro.`);
    const mk = () => ({ pdfName: 'sintetico.pdf', verifyFix: { ok: true },
      targetLanguage: 'português brasileiro', pages,
      parts: [{ start: 1, end: 3, source: 'Original English text for three pages of the book with enough words.',
        translation: pages.map((t, i) =>
          `<!-- página ${i + 1} -->\n${t}`).join('\n') }] });
    const inspectPage = async idx => idx === 1
      ? { inkRatio: 0, edgeInkRatio: 0, artCollisionRatio: 0 }
      : { inkRatio: 0.08, edgeInkRatio: 0, artCollisionRatio: 0 };
    await assert.rejects(() => exportPdfBook(mk(), { pdfLib, inspectPage }),
      /Olho visual reprovou o PDF: 1 página saiu em branco.*\(2\)/);
    const diag = await exportPdfBook(mk(),
      { pdfLib, inspectPage, diagnostic: true });
    assert.equal(new TextDecoder().decode(diag.slice(0, 5)), '%PDF-');
  }
}
console.log('continuar-lista-208 olho ok');
