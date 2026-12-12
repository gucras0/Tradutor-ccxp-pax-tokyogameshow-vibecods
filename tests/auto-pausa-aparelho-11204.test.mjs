// 1.1.210 ordem do Gustavo: o site para sozinho quando o aparelho
// está sofrendo, senão morre. JS não lê temperatura do Moto G15:
// guarda honesta por degradação medida + Compute Pressure onde
// existir (Chrome desktop; Android sem PressureObserver = fallback).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { autoPauseDecision, watchComputePressure, ocrPagesWith } from '../assets/manga.js';

const ok = ms => ({ ms, cached: 0, code: null });
// 1) Ritmo normal não pausa; degradação forte pausa.
assert.equal(autoPauseDecision([2000, 2100, 1900, 2000, 2200, 2300, 2100].map(ok)).pause, false);
const deg = autoPauseDecision([2000, 2100, 1900, 2000, 9000, 9500, 10000].map(ok));
assert.equal(deg.pause, true, 'tempo/página subindo forte tem que pausar');
assert.equal(deg.reason, 'degradacao-medida');
// Bateria baixa sem carregar só abaixa o limiar (sinal auxiliar).
assert.equal(autoPauseDecision([2000, 2000, 2000, 2000, 5000, 5200, 5400].map(ok)).pause, false);
assert.equal(autoPauseDecision([2000, 2000, 2000, 2000, 5000, 5200, 5400].map(ok),
  { battery: { level: 0.1, charging: false } }).pause, true);
// Timeouts seguidos e tarefas longas também disparam.
assert.equal(autoPauseDecision([ok(2000),
  { ms: 60000, code: 'ocr-timeout' }, { ms: 60000, code: 'ocr-timeout' }]).reason,
  'timeouts-seguidos');
assert.equal(autoPauseDecision([
  { ...ok(3000), longTaskMs: 2000 }, ok(3000), { ...ok(3000), longTaskMs: 2500 }]).reason,
  'tarefas-longas');
// 2) Compute Pressure: sem API = não suportado (Android), sem fingir.
assert.equal(watchComputePressure({ Observer: undefined }).supported, false);
{
  const states = [];
  class FakeObserver {
    constructor(cb) { this.cb = cb; FakeObserver.last = this; }
    async observe() {}
    disconnect() {}
    emit(state) { this.cb([{ state }]); }
  }
  const w = watchComputePressure({ Observer: FakeObserver, onPressure: s => states.push(s) });
  assert.equal(w.supported, true);
  FakeObserver.last.emit('serious'); FakeObserver.last.emit('critical');
  assert.deepEqual(states, ['serious', 'critical']);
  w.stop();
}
// 3) OCR degrada -> pausa limpa, pronto no cache, Retomar pula pronto.
{
  const store = new Map();
  const cache = { get: async p => store.get(p) ?? null, set: async (p, t) => store.set(p, t) };
  const durations = [2000, 2100, 1900, 2000, 9000, 9500, 10000, 2000, 2000, 2000];
  let t = 0, recognizes = 0;
  await assert.rejects(ocrPagesWith([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], {
    ocrCache: cache, now: () => t,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.2 }),
    recognize: async () => { t += durations[recognizes++]; return { text: 'página lida', confidence: 90 }; }
  }), e => e.code === 'auto-pausa-aparelho' && /descansar/.test(e.message));
  assert.equal(recognizes, 7, 'pausa depois da degradação medida, sem seguir fritando');
  assert.equal(store.size, 7, 'página pronta fica guardada na pausa');
  // Retomar: 7 do cache, só 3 novas, sem regastar.
  recognizes = 0;
  const results = await ocrPagesWith([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], {
    ocrCache: cache, now: () => t,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.2 }),
    recognize: async () => { recognizes++; t += 2000; return { text: 'página lida', confidence: 90 }; }
  });
  assert.equal(recognizes, 3, 'Retomar pula o pronto');
  assert.equal(results.filter(r => r.cached).length, 7);
}
// 4) Ritmo normal não pausa.
{
  let t = 0;
  const results = await ocrPagesWith([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], {
    now: () => t,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.2 }),
    recognize: async () => { t += 2500; return { text: 'página lida', confidence: 90 }; }
  });
  assert.equal(results.length, 10);
}
// 5) PressureObserver critical pausa limpo; serious isolado só alivia.
{
  class FakeObserver {
    constructor(cb) { this.cb = cb; FakeObserver.last = this; }
    async observe() {}
    disconnect() {}
  }
  let t = 0;
  await assert.rejects(ocrPagesWith([1, 2, 3], {
    now: () => t, pressureObserver: FakeObserver, pressureYieldMs: 1,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.2 }),
    recognize: async () => { t += 2000; FakeObserver.last.cb([{ state: 'critical' }]);
      return { text: 'página lida', confidence: 90 }; }
  }), e => e.code === 'auto-pausa-aparelho' && e.reason === 'pressao-critical');
}
// 6) Tela: mensagem simples, Retomar, sem fingir temperatura.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /auto-pausa-aparelho/);
assert.match(basico, /pausou para o aparelho descansar/);
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /PressureObserver/);
assert.ok(!/temperatura do aparelho é|medindo a temperatura|sensor térmico detectou/i.test(manga + basico),
  'não fingir leitura de temperatura');
console.log('auto-pausa-aparelho-11204 ok');
