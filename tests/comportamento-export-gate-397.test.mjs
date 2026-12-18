import assert from 'node:assert/strict';
import * as gate from '../assets/gate.js';
import * as zipmod from '../assets/zip.js';
import { classifyMixedRegions } from '../assets/ocr-rota.js';
import { shapeArabic, toVisualOrder } from '../assets/layout.js';
import { bookCoverEditorialIRFromProject, editorialManifestFromProject } from '../assets/editorial-g123.js';

// 1 Retomado bloqueado: downloadCalls=0, guardado intacto, sem Pronto
{
  const guardado = { parts: [{ translation: 'Olá mundo.' }] };
  const antes = structuredClone(guardado);
  let calls = 0;
  const r = gate.deliverGatedFiles({ ready: false,
    files: [{ name: 'livro.pdf', data: new Uint8Array([1]), mime: 'application/pdf' }],
    download: () => calls++ });
  assert.equal(calls, 0); assert.equal(r.downloadCalls, 0);
  assert.ok(r.progress < 100);
  assert.doesNotMatch(r.status, /Pronto:|^Pronto/);
  assert.match(r.status, /não baixei/);
  assert.deepEqual(guardado, antes);
  // positivo: download esperado
  const nomes = [];
  const ok = gate.deliverGatedFiles({ ready: true,
    files: [{ name: 'a.pdf', data: new Uint8Array([1]), mime: 'application/pdf' },
            { name: 'a.epub', data: new Uint8Array([2]), mime: 'application/epub+zip' }],
    download: n => nomes.push(n) });
  assert.equal(ok.downloadCalls, 2); assert.deepEqual(nomes, ['a.pdf', 'a.epub']);
  assert.equal(ok.progress, 100); assert.match(ok.status, /^Pronto: baixei/);
}
// 2 Audiolivro bloqueado: sem projeto / projeto suspeito / vazio
{
  let calls = 0;
  const tentar = (proj, file) => { gate.assertAudiobookDelivery(proj, file); calls++; };
  assert.throws(() => tentar(null, { data: new Uint8Array([1]), mime: 'audio/mpeg' }), /barrado/);
  assert.throws(() => tentar({ parts: [{ translation: 'x' }], suspectParts: [1] },
    { data: new Uint8Array([1]), mime: 'audio/mpeg' }));
  const bom = { parts: [{ translation: 'Olá mundo.' }],
    verifyFix: { ok: true, issues: [], missingParts: [], pendingRepair: [] } };
  bom.verifyFix.partsFingerprint = gate.partsFingerprint(bom.parts);
  assert.throws(() => tentar(bom, { data: new Uint8Array(0), mime: 'audio/mpeg' }), /vazio/);
  assert.equal(calls, 0);
  tentar(bom, { data: new Uint8Array([0xff,0xfb,0x90,0x00,0,0,0,0]), mime: 'audio/mpeg' });
  assert.equal(calls, 1);
}
// 3 ZIP parcial: conjunto esperado não fecha => download 0
{
  let calls = 0;
  const z = zipmod.createZip([{ name: 'a.txt', data: 'ola' }]);
  let ready = true;
  try { zipmod.verifyZipEntries(z, ['a.txt', 'b.txt']); } catch { ready = false; }
  const r = gate.deliverGatedFiles({ ready,
    files: [{ name: 'traduzidos.zip', data: z, mime: 'application/zip' }],
    download: () => calls++ });
  assert.equal(ready, false); assert.equal(calls, 0); assert.equal(r.downloadCalls, 0);
  assert.ok(r.progress < 100); assert.doesNotMatch(r.status, /^Pronto/);
}
// 4 Mixed região/confiança
{
  const m = classifyMixedRegions([
    { origin: 'native', chars: 400, confidence: 1 },
    { origin: 'ocr', chars: 200, confidence: 0.9 },
    { origin: 'image', chars: 0 }]);
  assert.equal(m.kind, 'MIXED'); assert.ok(m.confidence > 0.9);
  assert.equal(classifyMixedRegions([{ origin: 'ocr', chars: 300, confidence: 0.3 }]).kind, 'UNKNOWN');
  assert.equal(classifyMixedRegions([{ chars: 100 }]).kind, 'UNKNOWN');
  assert.equal(classifyMixedRegions([]).kind, 'UNKNOWN');
  assert.equal(classifyMixedRegions([{ origin: 'native', chars: 500, confidence: 1 }]).kind, 'TEXT');
}
// 5 Shaping urdu: evidência determinística (campo humano NÃO PROVADO)
{
  const urdu = 'اردو'; // urdu
  const shaped = shapeArabic(urdu);
  assert.notEqual(shaped, urdu);
  assert.ok([...shaped].every(c => c.codePointAt(0) >= 0xFB50), 'formas de apresentação');
  assert.equal(shapeArabic('لا'), 'ﻻ'); // lam-alef ligadura
  const visual = toVisualOrder('اردو 2026');
  assert.ok(visual.includes('2026'), 'número preservado');
  assert.notEqual(visual, 'اردو 2026');
}
// 6 Capa de livro vira IR; sem medição, null nomeado
{
  const ir = bookCoverEditorialIRFromProject({ coverWidth: 1000, coverHeight: 1500,
    coverArtPreserved: true,
    coverBlocks: [{ role: 'titulo', text: 'Title', translation: 'Título', x: 100, y: 100, w: 800, h: 120 }] });
  assert.ok(ir && Array.isArray(ir.blocks) && ir.blocks.length === 1);
  assert.equal(bookCoverEditorialIRFromProject({}), null);
  const man = editorialManifestFromProject({ coverWidth: 1000, coverHeight: 1500,
    coverBlocks: [{ role: 'titulo', text: 'Title', translation: 'Título', x: 100, y: 100, w: 800, h: 120 }] });
  assert.ok(JSON.stringify(man).length > 10);
}
console.log('comportamento-export-gate-397 ok');
// 7 Multilíngue barrado: decision.ready=false => downloadCalls=0,
// donePdfs não limpa, progresso 99, status barrado (integração gate)
{
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
  assert.match(app, /if\(!decision\.ready\)\{multiEntregaBarrada=true;/);
  assert.match(app, /return false;\}/);
  assert.doesNotMatch(app, /Saída parcial baixada/);
  const out = { name: 'x-varias-linguas.zip', data: new Uint8Array([80,75,3,4]), failed: 1 };
  gate.stampDeliveredArtifacts(out, [out]);
  const decision = gate.finalReadyDecision({ outs: [out], failures: [{ reason: 'falhou' }] });
  assert.equal(decision.ready, false);
  const donePdfs = new Map([['en', out]]);
  let calls = 0;
  const baixar = () => {
    if (!decision.ready) return false;
    calls++; donePdfs.clear(); return true;
  };
  assert.equal(baixar(), false);
  assert.equal(calls, 0);
  assert.equal(donePdfs.size, 1, 'donePdfs não limpa quando barrado');
}
console.log('multilingue-barrado-397 ok');
