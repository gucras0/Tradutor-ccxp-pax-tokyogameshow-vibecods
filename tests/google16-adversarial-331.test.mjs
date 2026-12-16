// Google 16 adversarial: 503 -> 429 sem Retry-After visivel,
// olho 150 paginas limpa canvas/pagina, campo-frio no ticket.
import assert from 'node:assert/strict';
import { inspectPdfPixels, verifyFixLoop } from '../assets/api.js';
import { fieldRunRecord } from '../assets/campo-frio.js';
import { coletarSensores, sensoresHumano, sensoresLinha }
  from '../assets/sensores-ticket.js';

const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
const good = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
const project = { parts: [{ source: `<!-- página 1 -->\n${src}`,
  translation: bad, start: 1, end: 1, status: 'com problema' }],
  pages: [src], glossary: [], targetLanguage: 'português brasileiro' };
let calls = 0; const sleeps = [];
await verifyFixLoop(project, { provider: 'gemini', apiKey: 'fake',
  sleepImpl: async ms => { sleeps.push(ms); },
  fetchImpl: async () => { calls++;
    if (calls === 1) return { ok: false, status: 503,
      headers: { get: () => null },
      json: async () => ({ error: { message: 'high demand' } }) };
    if (calls === 2) return { ok: false, status: 429,
      headers: { get: () => null }, // CORS escondeu Retry-After
      json: async () => ({ error: { message: 'rate limit' } }) };
    return { ok: true, status: 200, json: async () => ({
      candidates: [{ content: { parts: [{ text:
        `<!-- página 1 -->\n${good}` }] } }],
      usageMetadata: { promptTokenCount: 10,
        candidatesTokenCount: 10 } }) }; } });
assert.equal(calls, 3, '503+429 oculto retoma sem duplicar');
assert.match(project.parts[0].translation, /dragão antigo/);
assert.ok(sleeps.every(ms => Number.isFinite(ms) && ms >= 0),
  'espera sem header e numero finito, nunca inventado de header');

// Olho em 150 paginas no fraco: amostra <=16, todo canvas zerado,
// toda pagina cleanup, documento destroy, estavel em 3 rodadas.
for (let rodada = 0; rodada < 3; rodada++) {
  const canvases = []; let cleanups = 0, destroys = 0, renders = 0;
  const pdfjsLib = { getDocument: () => ({ promise: Promise.resolve({
    numPages: 150,
    getPage: async () => ({ getViewport: ({ scale }) =>
        ({ width: 600 * scale, height: 800 * scale }),
      render: () => ({ promise: (async () => { renders++; })() }),
      cleanup: () => { cleanups++; } }),
    destroy: async () => { destroys++; } }) }) };
  const createCanvas = (w, h) => { const c = { width: w, height: h,
    getContext: () => ({ fillStyle: '', fillRect() {},
      getImageData: () => ({ data: new Uint8ClampedArray(w * h * 4)
        .fill(255) }) }) }; canvases.push(c); return c; };
  const olho = await inspectPdfPixels(new Uint8Array([1]),
    Array.from({ length: 150 }, () => true),
    { weakDevice: true, pdfjsLib, createCanvas });
  assert.equal(olho.status, 'ok');
  assert.ok(olho.inspected <= 16 && olho.sampled);
  assert.equal(renders, olho.inspected);
  assert.equal(cleanups, olho.inspected, 'cleanup em toda pagina');
  assert.ok(canvases.every(c => c.width === 0 && c.height === 0),
    'nenhum canvas vivo ao fim');
  assert.equal(destroys, 1);
}

// Campo-frio entra no ticket so em lista branca: valido/motivos/
// temperatura nao-medida; texto livre/chave nao atravessa.
const campo = fieldRunRecord({ versionExpected: '1.1.330',
  versionSeen: 'v1.1.330', restMinutes: 12, screenOff: true,
  charging: false, oldTabsClosed: true, thermalReport: 'frio',
  segredo: 'NAO-PODE-SAIR' });
const sensores = await coletarSensores({ versao: '1.1.330',
  campoFrio: campo, nav: {}, win: {}, doc: null });
assert.equal(sensores.campoFrio.valido, true);
assert.equal(sensores.campoFrio.temperatura, 'nao-medida');
assert.match(sensoresLinha(sensores), /campoFrio=valido/);
assert.match(sensoresHumano(sensores), /Campo frio: válido/);
assert.doesNotMatch(JSON.stringify(sensores), /NAO-PODE-SAIR/);
const invalido = await coletarSensores({ versao: '1.1.330',
  campoFrio: fieldRunRecord({ versionExpected: '1.1.330',
    versionSeen: 'v1.1.329' }), nav: {}, win: {}, doc: null });
assert.equal(invalido.campoFrio.valido, false);
assert.ok(invalido.campoFrio.motivos.includes('versao-vista-divergente'));
// Caminho real: sem campoFrio explicito, coletarSensores le a
// versao vista no rodape do documento (basico ja passa doc real
// por padrao) e nomeia invalido sem relato, nunca valido fingido.
const doRodape = await coletarSensores({ versao: '1.1.330',
  nav: {}, win: {}, doc: { documentElement: { lang: 'pt' },
    querySelector: () => ({ textContent: 'v1.1.330' }) } });
assert.equal(doRodape.campoFrio.versaoVista, '1.1.330');
assert.equal(doRodape.campoFrio.valido, false);
console.log('google16 adversarial ok');
