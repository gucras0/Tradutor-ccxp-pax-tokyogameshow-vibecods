// 1.1.228 auditoria Google (#78): RetryInfo/QuotaFailure, stage flap,
// aviso Free Tier Gemini, chaves Gemini mesmo projeto GCP.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { parseGeminiErrorDetails, translateWithProvider, sameGcpProjectWarning } from '../assets/api.js';
import { stageDedupeKey, stageNeedsPersist, geminiFreeTierWarning } from '../assets/basico.js';

// 1) parse error.details
{
  const d = parseGeminiErrorDetails({ error: { code: 429, status: 'RESOURCE_EXHAUSTED',
    details: [
      { '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [
        { quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
          quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] },
      { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '31.5s' }] } });
  assert.equal(d.retryDelayMs, 31500, 'retryDelay 31.5s');
  assert.equal(d.quotaDaily, true, 'PerDay = quota diária');
  const m = parseGeminiErrorDetails({ error: { details: [
    { '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [
      { quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] },
    { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '7s' }] } });
  assert.equal(m.retryDelayMs, 7000); assert.equal(m.quotaDaily, false, 'PerMinute não é diária');
  assert.deepEqual(parseGeminiErrorDetails({}), { retryDelayMs: 0, quotaDaily: false });
}
// 1b) erro 429 carrega retryAfterMs >= retryDelay e quotaDaily (sem header)
{
  const body = { error: { code: 429, message: 'quota', status: 'RESOURCE_EXHAUSTED', details: [
    { '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [
      { quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] },
    { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '45s' }] } };
  let calls = 0;
  await assert.rejects(translateWithProvider({ provider: 'gemini', apiKey: 'x', prompt: 'oi',
    maxRetries: 2, sleepImpl: async () => {},
    fetchImpl: async () => { calls++; return { ok: false, status: 429,
      headers: { get: () => null }, json: async () => body,
      clone() { return { json: async () => body }; } }; } }),
    e => e.status === 429 && e.retryAfterMs >= 45000 && e.quotaDaily === true);
  assert.equal(calls, 1, 'quota diária/retry longo não martela na mesma chave');
}
// 2) countdown não fura dedupe nem persist
{
  const a = stageDedupeKey('A IA está lotada — retomando sozinho…',
    'todas as chaves lotadas (429/503); retomando sozinho em 30s sem despachar — o pronto está guardado');
  const b = stageDedupeKey('A IA está lotada — retomando sozinho…',
    'todas as chaves lotadas (429/503); retomando sozinho em 29s sem despachar — o pronto está guardado');
  assert.equal(a, b, 'só o contador mudou = mesmo stage');
  assert.equal(stageNeedsPersist(a, b), false, 'countdown não chama persistParts');
  assert.equal(stageNeedsPersist('', a), true, 'stage novo persiste');
  const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.ok(/stageNeedsPersist\(lastStage, stageKey\)/.test(src), 'onStage usa a decisão');
}
// 3) aviso Free Tier honesto, restrito sem sair
{
  const w = geminiFreeTierWarning([{ provider: 'gemini' }], { restricted: false });
  assert.match(w, /Free Tier|gratuita/i); assert.match(w, /melhorar.*produtos|used to improve/i);
  assert.match(w, /não sei|não dá pra saber/i, 'sem fingir saber o tier da chave');
  assert.equal(geminiFreeTierWarning([{ provider: 'gemini' }], { restricted: true }), '',
    'restrito não sai: sem aviso de envio');
  assert.equal(geminiFreeTierWarning([{ provider: 'openai' }], {}), '');
  const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.ok(src.includes('geminiFreeTierWarning(keys'), 'aviso antes de enviar no clique Traduzir');
}
// 4) várias Gemini falhando juntas = possível mesmo projeto (hipótese, não fato)
{
  const w = sameGcpProjectWarning([
    { provider: 'gemini', status: 429 }, { provider: 'gemini', status: 429 },
    { provider: 'gemini', status: 503 }]);
  assert.match(w, /mesmo projeto/i); assert.match(w, /podem|possivelmente/i);
  assert.match(w, /por projeto/i);
  assert.equal(sameGcpProjectWarning([{ provider: 'gemini', status: 429 }]), '');
  assert.equal(sameGcpProjectWarning([
    { provider: 'gemini', status: 429 }, { provider: 'openai', status: 429 }]), '');
  const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
  assert.ok(api.includes('sameGcpProjectWarning') || api.includes('mesmo projeto'),
    'aviso chega no erro final/espera');
}
console.log('auditoria-google-11220 ok');
