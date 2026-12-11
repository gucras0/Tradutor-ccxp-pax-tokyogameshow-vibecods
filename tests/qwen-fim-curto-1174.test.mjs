// 1.1.76: Qwen FIM-CURTO conferida contra 1.1.73. Já existia:
// estimativa/contagem, confirmação, cancelar sem enviar, gate
// restrito, cache por bloco, paralelo 3, ordem, fallback local.
// Lacunas: preço só da pessoa, limites da pessoa, Parar honesto
// com signal na extração, restrito visível/bloqueado, 429 adaptativo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIaLabsDocument, extractPdfIaLabs, clampIaLabsParallel }
  from '../assets/ia-labs-documentos.js';

// Sem preço da pessoa: contagem, sem dinheiro inventado.
const semPreco = planIaLabsDocument({ mode: 'gemini', pages: 287 });
assert.match(semPreco.estimatePt, /287 página/);
assert.match(semPreco.estimatePt, /Tokens estimados/);
assert.match(semPreco.estimatePt, /Sem preço calculado/);
assert.match(semPreco.estimatePt, /pedaço de palavra/);
assert.match(semPreco.estimatePt, /Parar não inicia novos envios; o que já saiu pode terminar e ser cobrado/);
assert.doesNotMatch(semPreco.estimatePt, /US\$|1,50/);
assert.equal(semPreco.money, null);
// Com preço da pessoa: cálculo dela, rotulado.
const comPreco = planIaLabsDocument({ mode: 'document-ai', pages: 2000, userPrice: 2 });
assert.equal(comPreco.money.low, 4);
assert.match(comPreco.estimatePt, /preço que você informou por 1\.000 páginas/);
const gemPreco = planIaLabsDocument({ mode: 'gemini', pages: 1000, userPrice: 10 });
assert.equal(gemPreco.money.low, 12); assert.equal(gemPreco.money.high, 32); // resolução alta 1.200–3.200 tok/pág (campo 1.1.122)
// Limites da pessoa: paralelo 1–6 (1.1.148: todas as chaves Gemini), páginas por lote.
assert.equal(clampIaLabsParallel(99), 6); assert.equal(clampIaLabsParallel(0), 3);
assert.equal(clampIaLabsParallel(1), 1);
const limitado = planIaLabsDocument({ mode: 'gemini', pages: 25, parallel: 1, pageLimit: 10 });
assert.equal(limitado.parallel, 1); assert.equal(limitado.batches.length, 3);
assert.ok(limitado.batches.every(b => b.reduce((n, r) => n + r.pages, 0) <= 10));

const fakePdfLib = { PDFDocument: {
  load: async () => ({ getPageCount: () => 25 }),
  create: async () => { let n = 0; return {
    copyPages: async (src, idx) => idx.map(i => ({ i })),
    addPage: () => n++, save: async () => new Uint8Array(n * 10) }; } } };
const okFetch = counter => async (url, opts) => { counter.n++;
  const body = JSON.parse(opts.body);
  const m = body.contents[0].parts[0].text.match(/N de (\d+) a (\d+)/);
  const start = Number(m[1]), count = Number(m[2]) - start + 1;
  const text = Array.from({ length: count }, (_, i) =>
    `=== PÁGINA ${start + i} ===\ntexto ${start + i}`).join('\n');
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { totalTokenCount: 10 } }) }; };

// Lote: confirmação antes de cada lote; cancelar no 2º não envia lote novo,
// bloco pronto fica no cache e retomar não reenvia.
const cache = new Map(); const c1 = { n: 0 }; let confirms = 0;
const base = { mode: 'gemini', geminiKey: 'AIza0123456789abcdef', pdfLib: fakePdfLib,
  pageLimit: 10, parallel: 1, cacheBase: 'livro-qwen',
  cacheGet: async k => cache.get(k), cacheSet: async (k, v) => cache.set(k, v),
  sleepImpl: async () => {} };
await assert.rejects(extractPdfIaLabs(new Uint8Array([1]), { ...base,
  fetchImpl: okFetch(c1), confirm: async p => { confirms++;
    assert.ok(p.batch >= 1 && p.batches === 3); return confirms === 1; } }),
  /cancelado entre lotes/);
assert.equal(c1.n, 5, 'só o 1º lote saiu (5 blocos de 2 páginas)');
const c2 = { n: 0 };
const resumed = await extractPdfIaLabs(new Uint8Array([1]), { ...base,
  fetchImpl: okFetch(c2), confirm: async () => true });
assert.equal(resumed.pages.length, 25);
assert.equal(c2.n, 8, 'retomar não reenvia bloco pronto');
assert.equal(resumed.timings.cacheHits, 5);

// 429 adaptativo: espera Retry-After, reduz simultâneos, tenta de novo.
let tries = 0; const sleeps = [];
const flaky = async (url, opts) => { tries++;
  if (tries === 1) return { ok: false, status: 429,
    headers: { get: () => '2' }, json: async () => ({}) };
  return okFetch({ n: 0 })(url, opts); };
const adapted = await extractPdfIaLabs(new Uint8Array([1]), { ...base,
  cacheBase: 'adaptativo', pageLimit: 0, parallel: 3,
  fetchImpl: flaky, confirm: async () => true,
  sleepImpl: async ms => { sleeps.push(ms); } });
assert.equal(adapted.pages.length, 25);
assert.equal(adapted.timings.retries, 1);
assert.ok(sleeps.includes(2000), 'respeitou Retry-After');
assert.ok(adapted.timings.parallelFinal < 3, 'reduziu simultâneos');

// Parar: signal abortado não inicia envio e diz a verdade.
const ctl = new AbortController(); ctl.abort(); let fetched = false;
await assert.rejects(extractPdfIaLabs(new Uint8Array([1]), { ...base,
  cacheBase: 'parar', signal: ctl.signal, confirm: async () => true,
  fetchImpl: async () => { fetched = true; } }), /já tinha saído pode terminar e ser cobrado/);
assert.equal(fetched, false);

// Fiação: signal do Parar chega na extração; restrito visível/bloqueado.
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /ia-labs-restrito/);
assert.match(basico, /signal: entry\.abort\.signal/);
assert.match(basico, /ia-labs-paralelo/); assert.match(basico, /ia-labs-preco/);
assert.match(basico, /o que já saiu pode terminar e ser cobrado/);
const labs = readFileSync('assets/ia-labs-documentos.js', 'utf8');
assert.match(labs, /sel\.disabled = blocked/);
assert.match(labs, /fica visível e desativada/);
assert.doesNotMatch(labs, /US\$ 1,50|1\.50\/1,000/);
console.log('qwen-fim-curto 1.1.76 ok');
