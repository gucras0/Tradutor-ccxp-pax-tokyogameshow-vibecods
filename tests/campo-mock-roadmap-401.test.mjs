// v401 campo mock completo (NÃO é campo real): qualidade números/
// negação, mixed confiança inválida, capa confiança, RTL Paquistão,
// acessibilidade, segurança, tickets nomeados sem fechar.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { translationQualityGate } from '../assets/translation-quality-gate.js';
import { classifyMixedRegions } from '../assets/ocr-rota.js';
import { buildCoverEditorialIR, validateCoverEditorial,
  planCoverComposition } from '../assets/editorial-g123.js';
import { deliverGatedFiles } from '../assets/gate.js';
import { isRtlCode } from '../assets/idioma.js';

// Qualidade: número trocado barra em qualquer algarismo, não só arábico.
assert.equal(translationQualityGate({ source: 'In 2026, 12 people came.',
  translation: 'Em 2027, 12 pessoas vieram.', sourceLanguage: 'en',
  targetLanguage: 'pt' }).reason, 'numbers-mismatch');
assert.equal(translationQualityGate({ source: 'In 2026, 12 people came.',
  translation: 'Em 2026, 12 pessoas vieram.', sourceLanguage: 'en',
  targetLanguage: 'pt' }).ok, true);
// Negação sumida barra também fora do RTL (en->pt).
assert.equal(translationQualityGate({ source: 'The door is not open today.',
  translation: 'A porta está aberta hoje.', sourceLanguage: 'en',
  targetLanguage: 'pt' }).reason, 'negation-missing');
assert.equal(translationQualityGate({ source: 'The door is not open today.',
  translation: 'A porta não está aberta hoje.', sourceLanguage: 'en',
  targetLanguage: 'pt' }).ok, true);
// Mixed: confiança fora de 0..1 ou NaN é UNKNOWN nomeado, nunca TEXT.
for (const confidence of [2, -1, Number.NaN, 'alta'])
  assert.equal(classifyMixedRegions([{ origin: 'native', chars: 500,
    confidence }]).kind, 'UNKNOWN', 'confiança ' + confidence);
assert.equal(classifyMixedRegions([
  { origin: 'native', chars: 400, confidence: 1 },
  { origin: 'ocr', chars: 200, confidence: .9 }]).kind, 'MIXED');
// Capa: bloco importante com confiança baixa/inválida não compõe.
const cover = buildCoverEditorialIR({ width: 1000, height: 1400,
  art: { preserved: true }, blocks: [{ role: 'titulo', text: 'Title',
    translation: 'Título', x: 100, y: 100, w: 800, h: 120,
    confidence: .2 }] });
assert.equal(validateCoverEditorial(cover).ok, false);
assert.match(validateCoverEditorial(cover).errors.join(' '), /confiança/);
assert.equal(planCoverComposition(cover).ok, false);
const coverOk = buildCoverEditorialIR({ width: 1000, height: 1400,
  art: { preserved: true }, blocks: [{ role: 'titulo', text: 'Title',
    translation: 'Título', x: 100, y: 100, w: 800, h: 120,
    confidence: .95 }] });
assert.equal(planCoverComposition(coverOk).ok, true);
// Campo mock: barrado 0 download/99/sem Pronto; liberado 1 download.
let calls = 0;
const blocked = deliverGatedFiles({ ready: false, files: [{ name: 'x.pdf' }],
  download: () => calls++ });
assert.equal(blocked.downloadCalls, 0); assert.equal(calls, 0);
assert.equal(blocked.progress, 99); assert.doesNotMatch(blocked.status, /^Pronto/);
const ok = deliverGatedFiles({ ready: true, files: [{ name: 'x.pdf' }],
  download: () => calls++ });
assert.equal(ok.downloadCalls, 1); assert.equal(calls, 1);
// Paquistão RTL + acessibilidade/segurança estruturais.
for (const c of ['ur','ps','sd','skr','pnb','bal']) assert.equal(isRtlCode(c), true);
assert.equal(isRtlCode('pa'), false);
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
for (const need of ['aria-live="polite"','role="alert"',
  "object-src 'none'",'Traduzir - estou com sorte'])
  assert.ok(index.includes(need), need);
const appSrc = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(appSrc, /backup-transferencia-projeto-tradutor\.json/);
assert.match(appSrc, /Backup\/transferência do projeto[\s\S]{0,200}não é entrega/);
assert.doesNotMatch(appSrc, /Projeto baixado num arquivo só/);
console.log(JSON.stringify({ projetoJsonBackup:1, qualidadeNumeros:1, negacao:1, mixedConfianca:4,
  capaConfianca:1, campoMock:[0,1], rtlPaquistao:6,
  campo:'NAO_PROVADO', humano:'NAO_PROVADO', tickets:'87 abertos #145 nenhum fechado' }));
