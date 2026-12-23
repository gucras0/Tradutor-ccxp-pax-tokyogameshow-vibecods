import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const api = await import('../assets/api.js');
const gate = await import('../assets/gate.js');
const zipmod = await import('../assets/zip.js');
const { classifyMixedRegions } = await import('../assets/ocr-rota.js');
const { shapeArabic, toVisualOrder, classifyPage } = await import('../assets/layout.js');
const { bookCoverEditorialIRFromProject } = await import('../assets/editorial-g123.js');
const { unicodeCoverageDecision, paginaImpossivel44 } = await import('../assets/patch-394.js');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const bruto = {};

// 4 rotas: retomado/reexportar/makeBook/mangá+legenda consultam gate
// antes do download de entrega; prévia é diagnóstico nomeado.
for (const re of [/deliverGatedFiles\(\{ready/, /deliveredExportReady\(project, files, wanted\)/,
  /deliveredExportReady\(project, deliveredExports/, /if\(mangaReady\)\{download/,
  /if\(subtitleReady\)result\.files\.forEach/]) assert.match(app, re);
assert.match(app, /utilityDownloadName\('previa-diagramacao\.pdf','diagnostico'\)/);
assert.match(app, /utilityDownloadName\('livro-so-diagramado\.pdf','diagnostico'\)/);
bruto.rotas4 = 1;
// Mangá lote v491: capReady baixa/marca por lote; parcial nao pronto nao baixa.
{
  const bulk = app.slice(app.indexOf('onChapterDone'), app.indexOf('statsExportouSe(bulkReady'));
  assert.ok(bulk.indexOf('stampDeliveredArtifacts') < bulk.indexOf('download(out.name'));
  assert.ok(bulk.includes('baixarLotePronto491') && bulk.includes('markDone'));
  assert.doesNotMatch(bulk.slice(0, bulk.indexOf('const bulkReady')), /download\(cbzOut/);
  assert.match(bulk, /diagnostico-parcial-/);
  bruto.mangaLoteAtomico = 1;
}

const projeto = () => {
  const p = api.createProject({ pdfName: 'livro.pdf', pagesPerPart: 1,
    pages: ['# Capitulo\n\nThe blue door is open and the house is large.'] });
  p.targetLanguage = 'português brasileiro';
  p.verifyFix = { ok: true, issues: [], missingParts: [], pendingRepair: [] };
  return p;
};
const guardada = '<!-- página 1 -->\n# Capítulo\n\nA porta azul está aberta e a casa é grande.';

// F07 hidratação não-PDF: guardado entra sem retraduzir (HTML/EPUB/ZIP)
{
  const p = projeto(); p.savedTranslations = [guardada];
  const html = new TextDecoder().decode(api.exportSingleFileHtml(p, { language: 'português brasileiro' }).data);
  assert.match(html, /porta azul/);
  const p2 = projeto(); p2.cachedTranslations = [guardada];
  const epub = api.exportEbookFormat(p2, 'epub', { language: 'português brasileiro' });
  assert.ok(epub.data.length > 100);
  assert.ok(zipmod.verifyZipEntries(epub.data,
    ['mimetype','META-INF/container.xml','OEBPS/content.opf','OEBPS/estilo.css',
     'OEBPS/nav.xhtml','OEBPS/pagina-001.xhtml','OEBPS/titulo.xhtml','OEBPS/toc.ncx']).length === 8);
  const p3 = projeto();
  const zip = api.exportMarkdownZip(p3, { preTranslations: [], savedTranslations: [guardada] });
  assert.ok(zip.zipBytes.length > 100);
  assert.match(p3.parts[0].translation, /porta azul/);
  bruto.F07 = 1;
}
// F08 verifyFix herdado: mutação A->B bloqueia
{
  const p = projeto(); api.setTranslation(p, 0, guardada);
  p.verifyFix.partsFingerprint = gate.partsFingerprint(p.parts);
  api.assertProjectExportAllowed(p, { enforceExportGate: true });
  api.setTranslation(p, 0, guardada.replace('aberta', 'fechada'));
  assert.throws(() => api.assertProjectExportAllowed(p, { enforceExportGate: true }),
    /VERIFY_NOT_CURRENT|verifyFix/i);
  bruto.F08 = 1;
}
// F09 ZIP conjunto reaberto: esperado ausente/extra bloqueia
{
  const z = zipmod.createZip([{ name: 'a.txt', data: 'ola' }, { name: 'b.txt', data: 'mundo' }]);
  assert.deepEqual(zipmod.verifyZipEntries(z, ['b.txt', 'a.txt']).sort(), ['a.txt', 'b.txt']);
  assert.throws(() => zipmod.verifyZipEntries(z, ['a.txt']), /conjunto/);
  assert.throws(() => zipmod.verifyZipEntries(z, ['a.txt', 'b.txt', 'c.txt']), /conjunto/);
  bruto.F09 = 1;
}
// F03 audiolivro físico: lixo com mime de áudio não baixa; MP3/WAV/roteiro sim
{
  const p = projeto(); api.setTranslation(p, 0, guardada);
  p.verifyFix.partsFingerprint = gate.partsFingerprint(p.parts);
  let calls = 0; const tentar = f => { const r = gate.assertAudiobookDelivery(p, f); calls++; return r; };
  assert.throws(() => tentar({ data: new Uint8Array([1, 2, 3]), mime: 'audio/mpeg' }), /cabeçalho físico/);
  assert.throws(() => tentar({ data: new TextEncoder().encode('nao e audio'), mime: 'audio/wav' }), /cabeçalho físico/);
  assert.equal(calls, 0);
  const mp3 = tentar({ data: new Uint8Array([0xff, 0xfb, 0x90, 0, 1, 2, 3, 4]), mime: 'audio/mpeg' });
  assert.equal(mp3.kind, 'mp3'); assert.match(mp3.fingerprint, /^8:/);
  const wavBytes = new Uint8Array(44); wavBytes.set(new TextEncoder().encode('RIFF'), 0);
  wavBytes.set(new TextEncoder().encode('WAVE'), 8);
  assert.equal(tentar({ data: wavBytes, mime: 'audio/wav' }).kind, 'wav');
  assert.equal(tentar({ data: new TextEncoder().encode('# Roteiro\n\nA porta azul.'), mime: 'text/markdown' }).kind, 'roteiro');
  bruto.F03 = 1;
}
// F04 mixed região/confiança; F05 urdu; F06 capa; F10 tofu; F11 p44
assert.equal(classifyPage({ textChars: 400, imageCount: 1, imageAreaRatio: .6 }), 'MIXED');
assert.equal(classifyMixedRegions([{ origin: 'native', chars: 400, confidence: 1 },
  { origin: 'ocr', chars: 200, confidence: .9 }]).kind, 'MIXED');
assert.equal(classifyMixedRegions([{ origin: 'ocr', chars: 200, confidence: .2 }]).kind, 'UNKNOWN');
bruto.F04 = 1;
assert.equal(shapeArabic('لا'), 'ﻻ');
assert.ok(toVisualOrder('اردو 2026').includes('2026'));
bruto.F05 = 'deterministico-campo-nao-provado';
assert.ok(bookCoverEditorialIRFromProject({ coverWidth: 1000, coverHeight: 1500,
  coverBlocks: [{ role: 'titulo', text: 'Title', translation: 'Título', x: 1, y: 1, w: 10, h: 10 }] }));
assert.equal(bookCoverEditorialIRFromProject({}), null);
bruto.F06 = 'ir-campo-nao-provado';
assert.equal(unicodeCoverageDecision({ tofu: ['日'] }).code, 'UNICODE_FONT_MISSING');
assert.equal(unicodeCoverageDecision({ tofu: ['日'], embedded: true }).status, 'NÃO PROVADO');
assert.equal(unicodeCoverageDecision({ tofu: ['日'], embedded: true, covered: ['日'] }).status, 'PASS');
bruto.F10 = 1;
const p44 = paginaImpossivel44({ classificacao: 'MIXED', unicode: 'FAIL',
  capa: 'NAO_PROVADO', rtl: 'NÃO PROVADO', pdfReaberto: null, fingerprint: null, gate: 'FAIL' });
assert.match(JSON.stringify(p44), /FAIL|NÃO PROVADO|NAO_PROVADO/);
bruto.F11 = 'fixture-campo-nao-provado';
console.log('rotas-f03-f11-399 ok', JSON.stringify(bruto));
