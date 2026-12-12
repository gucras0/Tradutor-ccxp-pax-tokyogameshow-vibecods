// 1.1.195: Google IA log diagnóstico (p.240) aplicado atrás de
// flag tr_log_diag_v1 desligada: ETA honesto fora do ritmo,
// classificador chars=0 por densidade/confiança, bloco [DIAG]
// sanitizado, relógios explicados, persist/Parar com desfecho.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { logEvent, sanitizeLogEntry, logDiagEnabled, classifyOcrPage,
  honestOcrEta, diagBlock } from '../assets/terminal.js';
import { ocrSummaryStats } from '../assets/ocr-rota.js';
import { ocrPagesWith, densityOfPixels } from '../assets/manga.js';

// Flag desligada por padrão; ?logdiag=1 liga, =0 desliga.
assert.equal(logDiagEnabled(''), false);
assert.equal(logDiagEnabled('?logdiag=1'), true);
assert.equal(logDiagEnabled('?logdiag=0', '1'), false);
assert.equal(logDiagEnabled('', '1'), true);

// chars=0: branco × ilustração × falha × não sei (sem densidade).
assert.equal(classifyOcrPage({ chars: 0, density: 0.0002 }), 'branco_provavel');
assert.equal(classifyOcrPage({ chars: 0, density: 0.2 }), 'ilustracao_ou_baixa_confianca');
assert.equal(classifyOcrPage({ chars: 0, density: 0.2, code: 'ocr-timeout' }), 'falha_ocr');
assert.equal(classifyOcrPage({ chars: 0 }), 'sem-texto');
assert.equal(classifyOcrPage({ chars: 49, density: 0.05 }), 'ok');
assert.equal(classifyOcrPage({ chars: 4, density: 0.05 }), 'pouco-texto');
// Densidade amostrada de pixels (sem guardar imagem).
assert.ok(Math.abs(densityOfPixels(new Uint8ClampedArray([0,0,0,255, 255,255,255,255])) - 0.5) < 1e-9);
assert.equal(densityOfPixels(new Uint8ClampedArray([255,255,255,255])), 0);

// ETA honesto: página fora do ritmo não repete "~1 min".
{
  const eta = honestOcrEta({ done: 12, total: 14, etaMs: 60000,
    currentMs: 33000, worstMs: 4583, timeoutMs: 60000 });
  assert.equal(eta.kind, 'fora-do-ritmo');
  assert.match(eta.text, /fora do ritmo/); assert.match(eta.text, /60s/);
  assert.doesNotMatch(eta.text, /faltam ~/);
  const ok = honestOcrEta({ done: 12, total: 14, etaMs: 60000,
    currentMs: 2000, worstMs: 4583, timeoutMs: 60000 });
  assert.equal(ok.kind, 'ritmo'); assert.match(ok.text, /faltam ~1 min/);
}

// Relógios: soma acumulada maior que total é explicada, não escondida.
assert.match(logEvent('pt', 'extract-timing',
  { what: 'extracao', openMs: 809, textMs: 51622, layoutMs: 12918, ms: 17232, pages: 301 }),
  /acumulad.*total.*relógio|total.*relógio/);
assert.match(logEvent('pt', 'ocr-page',
  { page: 240, ms: 4583, renderMs: 1117, preprocessMs: 823, recognizeMs: 3422, chars: 49 }),
  /subtempos|relógio/);

// persist e Parar têm desfecho no log (antes: linha pelada).
assert.match(logEvent('pt', 'storage-persist', { persisted: 1 }), /persist=1/);
assert.match(logEvent('pt', 'storage-persist', { persisted: 0 }), /persist=0/);
assert.match(logEvent('pt', 'stop-outcome', { what: 'worker-terminado', seconds: 2 }),
  /parar.*worker-terminado/);

// Cabeçalho com flag; longtask com etapa; ocr-page com classificação.
{
  const e = sanitizeLogEntry('run-header', { what: '1.1.195', nucleo: 1, logdiag: 1, persisted: 1 });
  const line = logEvent('pt', e.kind, e.data, 0);
  assert.match(line, /nucleo=1/); assert.match(line, /logdiag=1/);
}
assert.match(logEvent('pt', 'longtask', { pages: 60, ms: 4200, maxMs: 410, phase: 'reconhecendo' }),
  /maxMs=410.*etapa=reconhecendo/);
assert.match(logEvent('pt', 'ocr-page',
  { page: 23, chars: 0, densityPct: 0, confidence: 12, classificacao: 'branco_provavel' }),
  /classificacao=branco_provavel/);

// Resumo OCR: janela explícita + contagem branco/ilustração/falha.
{
  const s = ocrSummaryStats([
    { ms: 2000, chars: 0, classificacao: 'branco_provavel' },
    { ms: 2000, chars: 0, classificacao: 'ilustracao_ou_baixa_confianca' },
    { ms: 60000, chars: 0, classificacao: 'falha_ocr' },
    { ms: 2000, chars: 100, classificacao: 'ok' }], 'local', 1, { done: 12, total: 14 });
  assert.equal(s.branco, 1); assert.equal(s.ilustracao, 1); assert.equal(s.falhaOcr, 1);
  assert.equal(s.done, 12); assert.equal(s.totalPages, 14);
  assert.match(logEvent('pt', 'ocr-summary', s), /janela=12\/14/);
  assert.match(logEvent('pt', 'ocr-summary', s), /branco=1/);
}

// Bloco [DIAG] sanitizado: sem nome/chave/texto/IP.
{
  const block = diagBlock({ version: '1.1.195', nucleo: 1, logdiag: 1,
    pages: 301, page: 240, done: 12, total: 14, phase: 'reconhecendo',
    elapsedSec: 33, timeoutSec: 60, ultSinalSec: 15, longtasks: 60,
    longtaskMaxMs: 410, pending: 0, fichinhas: 0, persisted: 1,
    classificacao: 'ilustracao_ou_baixa_confianca',
    nome: 'livro-secreto.pdf', chave: 'sk-123456789' });
  assert.match(block, /\[DIAG v1\.1\.195/);
  assert.match(block, /p:240 \(12\/14\)/); assert.match(block, /33s\/60s/);
  assert.match(block, /pending=0/); assert.match(block, /fichinhas=0/);
  assert.doesNotMatch(block, /livro-secreto|sk-123/);
}

// Mock sem rede: worker mudo → timeout marca e segue; branco e
// ilustração classificados; Parar solta; Retomar não repete guardada.
{
  const seen = [];
  const results = await ocrPagesWith([1, 2, 3], {
    renderTimeoutMs: 1000, recognizeTimeoutMs: 30,
    renderPage: async p => ({ width: 100, height: 100, ocrDensity: p === 1 ? 0 : 0.3 }),
    recognize: async (img, p) => {
      if (p === 3) return new Promise(() => {}); // worker mudo
      return { text: '', confidence: 10 };
    },
    onProgress: p => seen.push(p) });
  assert.equal(results[0].classificacao, 'branco_provavel');
  assert.equal(results[1].classificacao, 'ilustracao_ou_baixa_confianca');
  assert.equal(results[2].classificacao, 'falha_ocr');
  assert.equal(results[2].code, 'ocr-timeout');
  assert.ok(seen.some(p => p.phase === 'pronta' && p.page === 3), 'timeout segue');
}
{
  const ac = new AbortController();
  const promise = ocrPagesWith([1], { signal: ac.signal,
    renderPage: async () => ({ width: 10, height: 10 }),
    recognize: () => new Promise(() => {}) });
  setTimeout(() => ac.abort(), 10);
  await assert.rejects(promise, e => e.code === 'aborted');
}
{
  let recognized = 0;
  const cache = { get: async p => (p === 1 ? 'texto guardado' : null), set: async () => {} };
  const results = await ocrPagesWith([1, 2], { ocrCache: cache,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.05 }),
    recognize: async () => { recognized++; return { text: 'novo texto aqui', confidence: 90 }; } });
  assert.equal(recognized, 1, 'Retomar não relê guardada');
  assert.equal(results[0].cached, true);
}

// Fiação: flag, ETA honesto e [DIAG] no basico; densidade no manga.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(basico, /tr_log_diag_v1|logDiagEnabled/);
assert.match(basico, /honestOcrEta/);
assert.match(manga, /ocrDensity/);
console.log('log-diag-11195 ok');
