// v1.2.156: ticket ID curto+completo local, GPU tentativa explicita,
// balao recuperado relido crop2x, fila retoma 3/6->6/6, ORT com
// correcao PR27634, OCR PP-OCRv5 primario com origem nomeada.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ticketIdCurto, ticketCompletoMarkdown, baixarTicketCompleto,
  ticketIssueUrl, verifyTicketIntegrity } from '../assets/basico.js';
import { aplicarRedeBalaoPagina } from '../assets/manga-balao-rede.js';
import { criarFilaLeve } from '../assets/manga-fila-leve.js';

const body = 'DIAG: v=1.2.156\n' + 'página balão japonês '.repeat(500);
const ticket = { title: '[problema] upscale', body };
const id = ticketIdCurto(ticket);
assert.match(id, /^TKT-[A-F0-9]{12}$/);
assert.equal(ticketIdCurto(ticket), id, 'ID estavel');
const md = ticketCompletoMarkdown(ticket);
assert.ok(md.includes(id) && md.includes(body.slice(0, 200)), 'completo local');
const url = ticketIssueUrl(ticket);
assert.ok(url.length <= 3800, 'URL curta ' + url.length);
const b = new URL(url).searchParams.get('body');
assert.ok(b.includes(id) && b.includes(id + '-completo.md'), 'resumo liga completo');
assert.ok(!b.includes('ticket cortado'), 'sem mentira de corte');
assert.equal(verifyTicketIntegrity('[problema] upscale', b).ok, true);
// download .md com documento falso
let appended = null;
const fakeDoc = { createElement: () => ({}),
  querySelector: () => ({ append: (...x) => { appended = x; } }) };
const dl = baixarTicketCompleto(ticket, { documentRef: fakeDoc,
  urlApi: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} } });
assert.equal(dl.ok, true); assert.ok(appended, 'link baixar aparece');

// GPU/ORT: tentativa explicita, pico null, ORT >= 1.25.1 nos dois usos
const up = readFileSync('assets/upscale-ia.js', 'utf8');
assert.match(up, /tentativaUpscale/); assert.match(up, /tentativa=/);
assert.match(up, /peakWasmBytes: null/); assert.match(up, /fallbackGpuUsado/);
assert.match(up, /onnxruntime-web@1\.25\.1/);
assert.ok(!up.includes('onnxruntime-web@1.22.0'), 'ORT velho fora do upscale');
const ocrLeve = readFileSync('assets/ocr-ia-leve.js', 'utf8');
assert.match(ocrLeve, /onnxruntime-web@1\.25\.1/);
assert.ok(!ocrLeve.includes('onnxruntime-web@1.22.0'), 'ORT velho fora do OCR');

// Balao: sem reler = erro nomeado; com reler crop2x regiao volta
const img = { data: new Uint8ClampedArray(4), width: 1, height: 1 };
const detector = () => [{ tipo: 'balao_recuperado', precisaReleitura: true,
  x: 40, y: 0, width: 20, height: 30,
  bbox: { x: 40, y: 0, width: 20, height: 30 } }];
await assert.rejects(
  aplicarRedeBalaoPagina([], img, detector),
  /ERR_REDE_BALAO_RELEITURA_NAO_LIGADA/);
const regioes = [{ bbox: { x0: 0, y0: 0, x1: 10, y1: 10 } }];
let escalaVista = 0;
const rr = await aplicarRedeBalaoPagina(regioes, img, detector,
  async (achado, _img, escala) => { escalaVista = escala;
    return { text: 'こんにちは', confidence: 88,
      origem: 'ppocrv5-mobile-onnx-cpu', escalaUsada: escala }; });
assert.equal(escalaVista, 2, 'crop 2x');
assert.equal(rr.recuperados, 1);
const volta = regioes.find(r => r.tipo === 'balao_recuperado');
assert.ok(volta && volta.text === 'こんにちは' && volta.precisaReleitura === false);
assert.deepEqual([volta.bbox.x0, volta.bbox.y0, volta.bbox.x1, volta.bbox.y1],
  [40, 0, 60, 30]);
assert.equal(volta.origemLeitura, 'ppocrv5-mobile-onnx-cpu');
// fiacao real no manga.js: reler com PP-OCR primario + Tesseract reserva
const manga = readFileSync('assets/manga.js', 'utf8');
assert.match(manga, /ERR_REDE_BALAO_RELEITURA_NAO_LIGADA|aplicarRedeBalaoPagina\(bubbles/);
assert.match(manga, /rede-balao-releitura/);
assert.match(manga, /ppocrv5-mobile-onnx-cpu/);

// Fila: retoma 3/6 -> 6/6 sem recontar nem reexecutar
const executados = [];
const fila = criarFilaLeve({ estadoInicial: { total: 6, concluidas: 3,
  concluidasIds: ['p1', 'p2', 'p3'] } });
assert.deepEqual(fila.progresso(), { total: 6, processadas: 0, sucessos: 3,
  concluidas: 3, falhas: 0, needsReview: 0, retomadas: 0 });
for (const n of [1, 2, 3, 4, 5, 6]) {
  const r = await fila.paginaPesada({ id: 'p' + n,
    executar: async () => { executados.push(n); return n; } });
  assert.equal(r.ok, true);
  if (n <= 3) assert.equal(r.retomada, true, 'p' + n + ' retomada');
}
assert.deepEqual(executados, [4, 5, 6], 'sem reexecutar concluidas');
assert.deepEqual(fila.progresso(), { total: 6, processadas: 6, sucessos: 6,
  concluidas: 6, falhas: 0, needsReview: 0, retomadas: 3 });
const rrVazio = await aplicarRedeBalaoPagina([], img, detector,
  async () => ({ text: '', origem: 'ppocrv5-mobile-onnx-cpu', escalaUsada: 2 }));
assert.equal(rrVazio.achados[0].needs_review, true, 'regiao vazia nao some');
let ultimoCheckpoint = null;
const fila2 = criarFilaLeve({ checkpoint: async e => { ultimoCheckpoint = e; } });
await fila2.rede({ id: 'x1', executar: async () => 1 });
assert.equal(ultimoCheckpoint.estadoTransacional, 'confirmado');
assert.match(ultimoCheckpoint.hashConcluidas, /^[a-f0-9]{8}$/);
assert.deepEqual(ultimoCheckpoint.concluidasIds, ['x1']);
// Inventario ORT: nenhum modulo fica em 1.22, wasmPaths junto
import { readdirSync } from 'node:fs';
for (const f of readdirSync('assets').filter(x => x.endsWith('.js'))) {
  const src = readFileSync('assets/' + f, 'utf8');
  assert.ok(!src.includes('onnxruntime-web@1.22'), f + ' ORT velho');
  if (src.includes('onnxruntime-web@'))
    assert.ok(src.includes('onnxruntime-web@1.25.1') && src.includes('wasmPaths'),
      f + ' ORT 1.25.1 + wasmPaths');
}
console.log('quatro-patches-ort-ocr-12156: ok');
