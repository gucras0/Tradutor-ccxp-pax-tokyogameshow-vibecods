// Google 16: N:N misto lista/tabela, memoria fraca, cota,
// guarani visual g~ , salto de relogio no reparo 503.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { alignMixedBlocksToOcr } from '../assets/layout.js';
import { inspectPdfPixels, verifyFixLoop }
  from '../assets/api.js';
import { espacoModeloLocal } from '../assets/modelo-local.js';
import { checkLocalAiStorage } from '../assets/local-ia.js';

// N:N misto: paragrafo fundido + lista; 3 blocos OCR.
// Antes: alinhamento so rodava se tudo fosse paragrafo/titulo,
// lista consumia caixa errada e legenda fundia com coluna.
const line = (text, y) => ({ text, x: 0.08, y, width: 0.4,
  height: 0.03 });
const ocr = [line('Figure 1. The village by the river.', 0.30),
  line('Maria opened the blue door and saw the green field beyond it.', 0.42),
  line('First item of the list here. Second item follows now.', 0.56)];
const mixed = alignMixedBlocksToOcr([
  { type: 'paragraph',
    text: 'Figura 1. A aldeia junto ao rio. Maria abriu a porta azul e viu o campo verde alem dela.' },
  { type: 'list', text: 'Primeiro item da lista aqui. Segundo item vem agora.' },
], ocr);
assert.ok(mixed, 'alinhamento misto nao pode ser null');
assert.equal(mixed.length, 3, 'um bloco por bloco OCR');
assert.match(mixed[0].text, /Figura 1/);
assert.match(mixed[1].text, /Maria abriu/);
assert.equal(mixed[2].type, 'list', 'tipo do segmento preservado');
assert.match(mixed[2].text, /Primeiro item/);

// Memoria fraca: amostra do olho cai p/ 16 paginas no fraco.
let inspected = 0;
const weak = await inspectPdfPixels(new Uint8Array([1]),
  Array.from({ length: 150 }, () => true),
  { weakDevice: true,
    inspectPage: async () => { inspected++;
      return { inkRatio: 0.05, edgeInkRatio: 0 }; } });
assert.ok(weak.inspected <= 16, `fraco inspeciona ${weak.inspected}<=16`);
assert.equal(weak.sampled, true);
let inspectedStrong = 0;
const strong = await inspectPdfPixels(new Uint8Array([1]),
  Array.from({ length: 150 }, () => true),
  { inspectPage: async () => { inspectedStrong++;
      return { inkRatio: 0.05, edgeInkRatio: 0 }; } });
assert.ok(strong.inspected > 16 && strong.inspected <= 40,
  'desktop mantem amostra maior: ' + strong.inspected);

// Cota compartilhada: uso >=95% barra download pesado mesmo se
// o livre nominal couber; reserva nomeada, sem numero inventado.
const nav95 = { storage: {
  estimate: async () => ({ quota: 1000e6, usage: 960e6 }),
  persisted: async () => false } };
const esp = await espacoModeloLocal({ downloadMB: 10 }, nav95);
assert.equal(esp.ok, false, 'uso 96% barra antes de baixar');
assert.equal(esp.motivo, 'cota-quase-cheia');
const nllb = await checkLocalAiStorage(nav95, 10e6);
assert.equal(nllb.ok, false);
assert.equal(nllb.motivo, 'cota-quase-cheia');
const navOk = { storage: {
  estimate: async () => ({ quota: 4000e6, usage: 1000e6 }),
  persisted: async () => true } };
assert.equal((await espacoModeloLocal({ downloadMB: 10 }, navOk)).ok,
  true, 'folga real segue ok');

// Guarani visual: fonte real tem glifo p/ til combinante,
// puso saltillo e e-til; sem fontkit local o embed segue
// NAO EXECUTADO aqui (campo/CDN decide), nunca '?' silencioso.
{
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('python3', ['-c',
    "from fontTools.ttLib import TTFont;" +
    "c=TTFont('/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf')" +
    ".getBestCmap();" +
    "print(' '.join(hex(k) for k in (0x303,0xa78c,0x1ebd) if k in c))"],
    { encoding: 'utf8' });
  if (r.status === 0 && r.stdout.trim()) {
    for (const cp of ['0x303', '0xa78c', '0x1ebd'])
      assert.ok(r.stdout.includes(cp), 'NotoSans sem glifo ' + cp);
  } else console.log('fontTools ausente: glifo nao executado');
}

// Salto de relogio (+60s, suspensao Android) no meio da espera
// do reparo 503 nao mata nem duplica a correcao.
const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
const good = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
let calls = 0;
const project2 = { parts: [{ source: `<!-- página 1 -->\n${src}`,
  translation: bad, start: 1, end: 1, status: 'com problema' }],
  pages: [src], glossary: [], targetLanguage: 'português brasileiro' };
const realNow = Date.now;
let jumped = false;
Date.now = () => realNow() + (jumped ? 60000 : 0);
try {
  const out2 = await verifyFixLoop(project2, { provider: 'gemini',
    apiKey: 'chave-teste', repairWaitMs: 20000,
    sleepImpl: async () => { jumped = true; },
    fetchImpl: async () => { calls++;
      if (calls === 1) return { ok: false, status: 503,
        json: async () => ({ error: { message: 'high demand' } }) };
      return { ok: true, status: 200, json: async () => ({
        candidates: [{ content: { parts: [{ text:
          `<!-- página 1 -->\n${good}` }] } }],
        usageMetadata: { promptTokenCount: 10,
          candidatesTokenCount: 10 } }) }; } });
  assert.equal(calls, 2, 'salto de relogio retoma uma vez so');
  assert.match(project2.parts[0].translation, /dragão antigo/);
} finally { Date.now = realNow; }
console.log('google16 mocks ok');
