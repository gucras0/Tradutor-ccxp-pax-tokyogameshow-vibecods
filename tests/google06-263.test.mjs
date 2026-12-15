// LIC-263: SWARM-GOOGLE-06 auditada — sensor sem inflar tentativa,
// gate barra evidência suspeita, economia exige qualidade e paridade.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sinaisDoLog } from '../assets/sensores-ticket.js';
import { gatePart, assertProjectExportAllowed } from '../assets/gate.js';
import { createTokenBaseline, tokenBaselineVerdict } from '../assets/token-base.js';

test('sinaisDoLog isola por jobTag e não infla 1 tentativa em 3', () => {
  const log = [
    '[09:00:01] ▶ rodada v1.1.288 job=job-aaaa1111',
    '[09:00:02] ⇢ despacho p1 nvidia',
    '[09:00:03] ✗ fetch p1 HTTP 429',
    '[09:05:00] ▶ rodada v1.1.288 job=job-bbbb2222',
    '[09:05:01] despachada pra gemini',
    '[09:05:01] ⇢ despacho p1 gemini',
    '[09:05:01] ⇢ fetch p1 gemini',
  ].join('\n');
  const s = sinaisDoLog(log, { jobTag: 'job-bbbb2222' });
  assert.equal(s.tentativasTotais, 1);
  assert.equal(s.erros429, 0);
  const truncado = '[09:10:01] ⇢ fetch p3 gemini\n[09:10:04] ✗ fetch p3 HTTP 429';
  const t = sinaisDoLog(truncado, { jobTag: 'job-cccc3333' });
  assert.equal(t.tentativasTotais, 1);
  assert.equal(t.erros429, 1);
});

test('gate barra evidência suspeita e sentido oposto sem espelhar suspectParts', () => {
  const g = gatePart({ source: 'The blue door is open', translation: 'porta preta fechada',
    targetLanguage: 'pt', qaIssues: ['sentido oposto ao original'] });
  assert.equal(g.verdict, 'SUSPEITA');
  assert.throws(() => assertProjectExportAllowed({
    targetLanguage: 'pt', verifyFix: { ok: true },
    gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
    parts: [{ source: 'The blue door is open', translation: 'porta preta fechada',
      evidence: { status: 'suspect', qa: { ok: false, issues: ['sentido oposto'] } } }],
  }), /Exportação barrada/);
});

test('token-base: retry sem falha é 0 medido; economia exige qualidade e paridade de puladas', () => {
  const b = createTokenBaseline();
  b.record({ unit: 1, provider: 'gemini', usage: { inputTokens: 60, outputTokens: 30, totalTokens: 90 }, ok: true });
  assert.equal(b.summary().retryTokens, 0);
  assert.equal(b.summary().cachedTokens, null);
  const antes = { totalTokens: 200, usageUnknown: 0, usageIncomplete: 0, okAttempts: 1, skipped: 0, qualityOk: 1, qualityBad: 0 };
  assert.equal(tokenBaselineVerdict(antes, { ...antes, totalTokens: 140, qualityOk: 0 }).economy, false);
  assert.equal(tokenBaselineVerdict(antes, { ...antes, totalTokens: 140, skipped: 1 }).economy, false);
  assert.equal(tokenBaselineVerdict(antes, { ...antes, totalTokens: 140 }).economy, true);
});

import { magicGate, assertMagicGate } from '../assets/magic-gate.js';
import { createNeuralTranslator } from '../assets/neurotranslation.js';

test('Magic Gate: PASS só com prova, BLOCK com evidência suspeita ou sem verifyFix', () => {
  const ok = { targetLanguage: 'guarani', sourceLanguage: 'inglês',
    parts: [{ source: 'Hello world. The blue door is open.', translation: "Maitei mundora. Pe ovetã hovy ojepe'a." }],
    verifyFix: { ok: true, issues: [] } };
  assert.equal(magicGate(ok).status, 'PASS');
  assert.equal(assertMagicGate(ok).allowed, true);
  const suspect = { ...ok, parts: [{ ...ok.parts[0],
    evidence: { status: 'suspect', qa: { ok: false, issues: ['sentido oposto'] } } }] };
  assert.equal(magicGate(suspect).status, 'BLOCK');
  assert.throws(() => assertMagicGate(suspect), /Magic Gate BLOCK/);
  assert.equal(magicGate({ ...ok, verifyFix: null }).status, 'BLOCK');
});

test('Neurotradução: motor injetado traduz com proveniência, sem baixar modelo', async () => {
  let loads = 0;
  const tr = await createNeuralTranslator({ sourceLanguage: 'inglês', targetLanguage: 'guarani',
    load: async () => { loads++; return async (text, { src, tgt }) => {
      assert.equal(src, 'eng_Latn'); assert.equal(tgt, 'grn_Latn');
      return "Maitei mundora. Pe ovetã hovy ojepe'a."; }; } });
  const out = await tr.translate('Hello world. The blue door is open.');
  assert.match(out.text, /ojepe'a/);
  assert.equal(out.engine, 'nllb-200');
  assert.equal(out.confidence, null);
  assert.equal(loads, 1);
  await assert.rejects(() => createNeuralTranslator({ sourceLanguage: '', targetLanguage: 'guarani',
    load: async () => { loads++; } }), /origem explicitamente/);
  assert.equal(loads, 1);
});
