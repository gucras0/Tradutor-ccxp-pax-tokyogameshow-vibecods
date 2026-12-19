// v400 roadmap: F22 prova física por formato + F12 mock campo +
// F14/F16 sanitização/segurança + F15 qualidade + F17/Paquistão RTL.
// Campo, humano, CI GitHub e Paquistão real seguem NÃO PROVADOS.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { physicalArtifactProof, assertDeliveredExportFiles,
  deliverGatedFiles, assertAudiobookDelivery, deliveredArtifactStamped,
  gateParts } from '../assets/gate.js';
import { printHtml } from '../assets/leitura.js';
import { buildMultiZip } from '../assets/multilingue.js';
import { verifyZipEntries } from '../assets/zip.js';
import { nextStep } from '../assets/basico.js';
import { exportDocument } from '../assets/exportar.js';
import { createZip } from '../assets/zip.js';
import { isRtlCode } from '../assets/idioma.js';
import { isRtlLanguage } from '../assets/layout.js';
import { translationQualityGate } from '../assets/translation-quality-gate.js';

const doc = { title: 'Livro', language: 'pt-BR', pages: [{ number: 1, blocks: [
  { type: 'heading', level: 1, text: 'Capítulo 1' },
  { type: 'paragraph', text: 'A porta azul está aberta.' }] }],
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  verifyFix: { ok: true }, totalParts: 1 };
const kinds = [];
for (const fmt of ['epub', 'docx', 'mobi', 'txt', 'html', 'markdown']) {
  const out = exportDocument(doc, fmt);
  const proof = physicalArtifactProof(out);
  assert.equal(proof.ok, true, fmt + ' real reabre/confere');
  assert.ok(proof.fingerprint && proof.bytes > 0);
  kinds.push(proof.kind);
}
const cbz = { name: 'cap.cbz', data: createZip([
  { name: 'p001.jpg', data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) }]) };
assert.equal(physicalArtifactProof(cbz).entries, 1); kinds.push('cbz');
// Negativos: extensão/mime/carimbo não salvam artefato falso.
for (const fake of [
  { name: 'livro.epub', data: new Uint8Array([80, 75, 3, 4]) },
  { name: 'livro.docx', data: createZip([{ name: 'x.txt', data: 'oi' }]) },
  { name: 'cap.cbz', data: createZip([{ name: 'x.txt', data: 'oi' }]) },
  { name: 'livro.mobi', data: new TextEncoder().encode('BOOKMOBI falso') },
  { name: 'legenda.srt', data: new TextEncoder().encode('sem tempo') },
  { name: 'pacote.zip', data: (() => { const z = createZip([{ name: 'ok.txt', data: 'x' }]); const b = Uint8Array.from(z); b[40] ^= 255; return b; })() },
  { name: 'livro.xyz', data: new TextEncoder().encode('oi') },
]) assert.throws(() => assertDeliveredExportFiles([fake], 1),
  /prova física/, fake.name + ' falso barrado');
// F12 preparo mock (não é campo): barrado = 0 download, 99, sem Pronto.
const blocked = deliverGatedFiles({ ready: false, files: [cbz],
  download: () => { throw new Error('não podia baixar'); } });
assert.equal(blocked.downloadCalls, 0); assert.equal(blocked.progress, 99);
assert.doesNotMatch(blocked.status, /^Pronto/);
// F15 qualidade determinística (não é banca humana).
assert.equal(translationQualityGate({ source: 'The blue door is open.',
  translation: 'A porta azul está aberta.', sourceLanguage: 'en',
  targetLanguage: 'pt' }).ok, true);
assert.equal(translationQualityGate({ source: 'The blue door is open.',
  translation: 'A porta the door está open.', sourceLanguage: 'en',
  targetLanguage: 'pt' }).ok, false);
// Paquistão/RTL: UI e layout reconhecem; visual humano NÃO PROVADO.
for (const code of ['ur', 'ps', 'sd', 'skr', 'pnb', 'bal'])
  assert.equal(isRtlCode(code), true, code + ' RTL na UI');
assert.equal(isRtlCode('pa'), false, 'panjabi Gurmukhi é LTR');
assert.equal(isRtlLanguage('urdu'), true);
// F17 KISS/acessibilidade estrutural + F16 CSP.
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
for (const need of ['lang="pt-BR"', 'name=viewport', 'aria-live="polite"',
  'role="alert"', 'aria-label="Progresso da tradução"',
  'Traduzir - estou com sorte', "object-src 'none'", "base-uri 'self'"])
  assert.ok(index.includes(need), 'index sem ' + need);
// F14 sanitização RC por padrões (sem expor valor): código da tela
// não carrega chave privada/token conhecido; fixtures de teste fora.
let scanned = 0;
for (const dir of ['../assets/', '../']) {
  for (const f of await readdir(new URL(dir, import.meta.url))) {
    if (!/\.(js|html)$/.test(f)) continue;
    const text = await readFile(new URL(dir + f, import.meta.url), 'utf8');
    scanned++;
    assert.doesNotMatch(text,
      /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}/,
      'padrão de segredo em ' + f);
  }
}
// HTML impressão + audiolivro: carimbo deliveredArtifacts + prova
// física antes de abrir/baixar; byte trocado perde o carimbo.
const print = printHtml({ title: 'Livro', lang: 'urdu',
  chapters: [{ title: 'Capítulo 1', text: 'A porta azul está aberta.' }] });
assert.match(print, /dir="rtl"/); assert.match(print, /@page/);
assert.equal(physicalArtifactProof({ name: 'livro-a4-frente-verso.html',
  data: new TextEncoder().encode(print) }).kind, 'html');
const audioProject = { parts: [{ source: 'Hello world.',
  translation: 'Olá, mundo.' }], targetLanguage: 'português brasileiro',
  sourceLanguage: 'english', verifyFix: { ok: true },
  completion: { complete: true } };
audioProject.gateRecords = gateParts(audioProject.parts,
  { targetLanguage: audioProject.targetLanguage,
    sourceLanguage: audioProject.sourceLanguage });
const mp3 = { name: 'audiolivro.mp3', mime: 'audio/mpeg',
  data: new Uint8Array([0xff, 0xfb, 0x90, 0x00, 1, 2, 3]) };
const audioProof = assertAudiobookDelivery(audioProject, mp3);
assert.equal(audioProof.stamped, true);
assert.equal(deliveredArtifactStamped(audioProject, mp3), true);
assert.equal(deliveredArtifactStamped(audioProject,
  { ...mp3, data: new Uint8Array([0xff, 0xfb, 0x90, 0x00, 9, 9, 9]) }), false);
assert.throws(() => assertAudiobookDelivery(audioProject,
  { name: 'audiolivro.mp3', mime: 'audio/mpeg',
    data: new TextEncoder().encode('lixo') }), /barrado/);
// F23 Pronto prematuro basico + F25 ZIP multilíngue reaberto.
assert.doesNotMatch(nextStep({ done: true }), /Pronto/);
const basicoSrc = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basicoSrc, /finalReady\.ready && !failures\.length \? 100 : 99/);
const multi = buildMultiZip({ bookName: 'livro.pdf', report: '# relatório',
  done: [{ item: { lang: { code: 'en', name: 'English' } },
    result: { delivery: { status: 'VERIFIED' }, pdfBytes: new TextEncoder().encode('%PDF-1.7 en') } }] });
assert.deepEqual(verifyZipEntries(multi.zipBytes, multi.files), multi.files);
assert.throws(() => verifyZipEntries(multi.zipBytes, ['outro.pdf']),
  /diverge/);
console.log(JSON.stringify({ F22: kinds, negativos: 7, printHtml: 1,
  F23: 1, F25: multi.files.length,
  audiolivroCarimbo: 1, F12mock: 1,
  F15: 1, rtlPaquistao: 6, F17: 1, F14arquivos: scanned,
  campo: 'NAO_PROVADO', humano: 'NAO_PROVADO' }));
