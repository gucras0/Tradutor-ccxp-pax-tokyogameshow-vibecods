import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrailingSaver } from '../assets/basico.js';
import { estimateCallCost } from '../assets/api.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const tick = () => new Promise(r => setTimeout(r, 0));

// 1) Timer atrasado + request direto depois da janela: run() cancela o
// timer pendente; sem isso o timer velho gera escrita redundante.
{
  let now = 0, writes = 0, nextId = 1;
  const timers = new Map(), canceled = [];
  const saver = createTrailingSaver(async () => { writes++; }, {
    intervalMs: 2000,
    now: () => now,
    schedule: (fn, ms) => { const id = nextId++; timers.set(id, { fn, ms }); return id; },
    cancel: id => { canceled.push(id); timers.delete(id); },
  });
  await saver.request(); // escrita 1 em t=0
  now = 100;
  const queued = saver.request(); // agenda timer e devolve dirty
  assert.equal(timers.size, 1, 'timer trailing nao agendado');
  const timerId = [...timers.keys()][0];
  now = 2100; // janela passou, mas o timer ainda nao disparou
  await saver.request(); // escrita direta 2; deve cancelar o timer velho
  assert.deepEqual(canceled, [timerId], 'run direto nao cancelou timer atrasado');
  assert.equal(timers.size, 0, 'timer atrasado continuou vivo');
  await queued;
  await tick();
  assert.equal(writes, 2, 'escrita redundante do timer atrasado');
}
// Dirty/trailing preservado: request durante escrita roda uma trailing.
{
  let writes = 0, release;
  const saver = createTrailingSaver(async () => {
    writes++;
    if (writes === 1) await new Promise(r => { release = r; });
  }, { intervalMs: 2000, now: () => 0 });
  const first = saver.request(true);
  const trailing = saver.request(true); // force com running: dirty, sem I/O novo
  await tick();
  assert.equal(writes, 1, 'force durante escrita iniciou I/O paralelo');
  release();
  await first; await trailing; await tick();
  assert.equal(writes, 2, 'trailing perdida');
}
// 2) Produtor real escreve "Parte identica ao original"; regex do
// persistParts tem que cobrir identico/identica sem capturar inocente.
{
  const basico = read('assets/basico.js');
  const api = read('assets/api.js');
  assert.match(api, /Parte idêntica ao original após correção/);
  const inicio = basico.indexOf('const suspectNow=');
  const trecho = basico.slice(inicio, basico.indexOf('const suspectAll=', inicio));
  const m = trecho.match(/\/([^/]+)\/\.test/);
  assert.ok(m, 'regex de suspeita nao achado');
  const re = new RegExp(m[1]);
  assert.equal(re.test('Parte idêntica ao original após correção — conferir'), true, 'produtor idêntica escapou');
  assert.equal(re.test('Trecho idêntico ao original: não foi traduzido.'), true);
  assert.equal(re.test('Trecho longo sem traduzir: 90% da parte'), true);
  assert.equal(re.test('Parte idêntica à original foi conferida e está certa'), false, 'capturou texto inocente');
  assert.equal(re.test('tradução conferida, sem problema'), false);
}
// 3) Batch meia-tabela injetada: tudo-ou-nada, sem desconto de um lado só.
{
  const prompt = 'x'.repeat(40000);
  const base = { inputPer1M: 10, outputPer1M: 20, currency: 'USD' };
  const normal = estimateCallCost({ prompt, provider: 'x', model: 'm', prices: { 'x:m': base } });
  const soEntrada = estimateCallCost({ prompt, provider: 'x', model: 'm', batch: true,
    prices: { 'x:m': { ...base, batchInputPer1M: 5 } } });
  const soSaida = estimateCallCost({ prompt, provider: 'x', model: 'm', batch: true,
    prices: { 'x:m': { ...base, batchOutputPer1M: 10 } } });
  const completo = estimateCallCost({ prompt, provider: 'x', model: 'm', batch: true,
    prices: { 'x:m': { ...base, batchInputPer1M: 5, batchOutputPer1M: 10 } } });
  assert.equal(soEntrada.costRange.approx, normal.costRange.approx, 'batch so entrada descontou');
  assert.equal(soSaida.costRange.approx, normal.costRange.approx, 'batch so saida descontou');
  assert.ok(completo.costRange.approx < normal.costRange.approx, 'batch completo nao descontou');
}
console.log('qwen-parte18-saver-suspeita-batch-11219 ok');
