// OCR IA leve livre (v452): PP-OCRv5 mobile ONNX, Apache-2.0
// (pesos PaddlePaddle, conversao nakamura196/ppocrv5-mobile-web-onnx,
// Apache-2.0; runtime ONNX Runtime Web MIT). Sem pesos OCRia-nano:
// licenca Open RAIL-M modificada restringe concorrente — fora.
// LiteParse (Apache-2.0) entra so como ideia: pipeline local leve
// detector+reconhecedor, nada sai do aparelho. Download ~21,5 MB
// so apos confirmacao de tamanho; um fio WASM p/ nao esquentar.
export const OCR_IA_LEVE = {
  id: 'ppocrv5-mobile-onnx', nome: 'PP-OCRv5 mobile (ONNX)',
  licenca: 'Apache-2.0 (pesos e conversao); ONNX Runtime MIT',
  pesoMB: 21.5, quemTrabalhou: 'ocr-ia-leve/ppocrv5-mobile-onnx-cpu',
  base: 'https://huggingface.co/nakamura196/ppocrv5-mobile-web-onnx/resolve/main/',
  arquivos: {
    det: 'PP-OCRv5_mobile_det.onnx',
    rec: 'PP-OCRv5_mobile_rec.onnx',
    dict: 'PP-OCRv5_mobile_rec.dict.json',
  },
  recusado: { id: 'ocria-nano', motivo: 'pesos Open RAIL-M modificada: concorrente proibido, nao livre' },
};
export const OCR_IA_LEVE_CONFIRMACAO =
  'OCR IA leve livre: baixar ~21,5 MB (PP-OCRv5 mobile, Apache-2.0) uma vez e ler neste aparelho, sem chave e sem enviar a pagina?';

// Tamanho do detector: lado maior <=960, multiplos de 32 (DBNet).
export function detSize(w, h, maxSide = 960) {
  const escala = Math.min(1, maxSide / Math.max(w, h, 1));
  const mult = v => Math.max(32, Math.round(v * escala / 32) * 32);
  return { width: mult(w), height: mult(h), escalaX: mult(w) / w, escalaY: mult(h) / h };
}
// Largura do reconhecedor: altura fixa 48, largura pela proporcao.
export function recWidth(boxW, boxH, maxW = 640) {
  return Math.max(16, Math.min(maxW, Math.round(48 * boxW / Math.max(1, boxH))));
}
// CTC greedy: classe 0 = blank, k+1 = dict[k], ultima = espaco.
export function ctcDecode(data, dims, dict) {
  const [, steps, classes] = dims;
  let texto = '', soma = 0, conta = 0, anterior = -1;
  for (let t = 0; t < steps; t++) {
    let melhor = 0, valor = -Infinity;
    for (let c = 0; c < classes; c++) {
      const v = data[t * classes + c];
      if (v > valor) { valor = v; melhor = c; }
    }
    if (melhor !== 0 && melhor !== anterior) {
      texto += melhor === classes - 1 ? ' ' : (dict[melhor - 1] || '');
      soma += Math.min(1, Math.max(0, valor)); conta++;
    }
    anterior = melhor;
  }
  return { text: texto.replace(/\s+/g, ' ').trim(),
    confidence: conta ? Math.round(100 * soma / conta) : null };
}
// Caixas do mapa de probabilidade DBNet: componentes ligadas leves,
// teto de caixas p/ aparelho fraco; ordem de leitura cima->baixo.
export function dbBoxes(prob, w, h, { threshold = 0.3, minArea = 24, maxBoxes = 80 } = {}) {
  const visto = new Uint8Array(w * h), caixas = [], fila = [];
  for (let i = 0; i < w * h && caixas.length < maxBoxes; i++) {
    if (visto[i] || prob[i] < threshold) continue;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
    fila.length = 0; fila.push(i); visto[i] = 1;
    while (fila.length) {
      const p = fila.pop(), x = p % w, y = (p / w) | 0;
      area++; if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h || visto[q] || prob[q] < threshold) continue;
        if (Math.abs((q % w) - x) > 1) continue;
        visto[q] = 1; fila.push(q);
      }
    }
    if (area >= minArea && x1 - x0 >= 4 && y1 - y0 >= 4)
      caixas.push({ x0, y0, x1: x1 + 1, y1: y1 + 1 });
  }
  return caixas.sort((a, b) => (a.y0 - b.y0) || (a.x0 - b.x0));
}
function tensorBGR(imageData, media, desvio) {
  const { data, width: w, height: h } = imageData;
  const out = new Float32Array(3 * w * h);
  for (let i = 0; i < w * h; i++) {
    out[i] = (data[i * 4 + 2] / 255 - media[0]) / desvio[0];
    out[w * h + i] = (data[i * 4 + 1] / 255 - media[1]) / desvio[1];
    out[2 * w * h + i] = (data[i * 4] / 255 - media[2]) / desvio[2];
  }
  return out;
}
const DET_MEDIA = [0.485, 0.456, 0.406], DET_DESVIO = [0.229, 0.224, 0.225];
// Sessao real: baixa runtime+pesos so quando chamada (confirmado
// antes), cache do navegador guarda; falha nomeada, sem nuvem.
export async function createOcrIaLeveSession({ onProgress = () => {}, fetchFn = fetch } = {}) {
  onProgress('baixando OCR IA leve livre (~21,5 MB, uma vez)');
  const ort = await import(/* @vite-ignore */
    'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.min.mjs');
  ort.env.wasm.numThreads = 1; // aparelho fraco: nao esquentar
  ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
  const baixar = async nome => {
    const r = await fetchFn(OCR_IA_LEVE.base + nome, { credentials: 'omit' });
    if (!r.ok) throw new Error(`OCR IA leve nao baixou ${nome} (HTTP ${r.status})`);
    return r;
  };
  const [detBuf, recBuf, dict] = await Promise.all([
    baixar(OCR_IA_LEVE.arquivos.det).then(r => r.arrayBuffer()),
    baixar(OCR_IA_LEVE.arquivos.rec).then(r => r.arrayBuffer()),
    baixar(OCR_IA_LEVE.arquivos.dict).then(r => r.json()),
  ]);
  const opcoes = { executionProviders: ['wasm'] };
  const det = await ort.InferenceSession.create(detBuf, opcoes);
  const rec = await ort.InferenceSession.create(recBuf, opcoes);
  const desenhar = (canvas, x, y, w, h, dw, dh) => {
    const c = document.createElement('canvas'); c.width = dw; c.height = dh;
    c.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, dw, dh);
    return c.getContext('2d').getImageData(0, 0, dw, dh);
  };
  return {
    quemTrabalhou: OCR_IA_LEVE.quemTrabalhou,
    async recognize(canvas) {
      const { width: dw, height: dh, escalaX, escalaY } =
        detSize(canvas.width, canvas.height);
      const img = desenhar(canvas, 0, 0, canvas.width, canvas.height, dw, dh);
      const entrada = new ort.Tensor('float32',
        tensorBGR(img, DET_MEDIA, DET_DESVIO), [1, 3, dh, dw]);
      const saida = await det.run({ [det.inputNames[0]]: entrada });
      const mapa = saida[det.outputNames[0]];
      const caixas = dbBoxes(mapa.data, dw, dh);
      const lines = [];
      for (const b of caixas) { // sequencial: um fio, sem esquentar
        const bw = (b.x1 - b.x0) / escalaX, bh = (b.y1 - b.y0) / escalaY;
        const rw = recWidth(bw, bh);
        const corte = desenhar(canvas, b.x0 / escalaX, b.y0 / escalaY, bw, bh, rw, 48);
        const t = new ort.Tensor('float32',
          tensorBGR(corte, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]), [1, 3, 48, rw]);
        const r = await rec.run({ [rec.inputNames[0]]: t });
        const o = r[rec.outputNames[0]];
        const { text, confidence } = ctcDecode(o.data, o.dims, dict);
        if (text) lines.push({ text, confidence,
          bbox: { x0: b.x0 / escalaX, y0: b.y0 / escalaY,
            x1: b.x1 / escalaX, y1: b.y1 / escalaY } });
      }
      const conf = lines.filter(l => l.confidence != null);
      return { text: lines.map(l => l.text).join('\n'), lines,
        confidence: conf.length
          ? Math.round(conf.reduce((s, l) => s + l.confidence, 0) / conf.length) : null,
        quemTrabalhou: OCR_IA_LEVE.quemTrabalhou };
    },
  };
}
