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
// Cache antes da confirmacao: hit nao pede download de novo;
// miss confirma tamanho uma vez. Sem Cache API, miss nomeado.
export async function ocrIaLeveCacheEstado({ cachesApi = globalThis.caches } = {}) {
  try {
    const cache = await cachesApi?.open('ppocrv5-cache-v1');
    if (!cache) return { cache: 'miss', precisaConfirmar: true, motivo: 'cache-api-indisponivel' };
    const urls = Object.values(OCR_IA_LEVE.arquivos).map(n => OCR_IA_LEVE.base + n);
    const hits = await Promise.all(urls.map(u => cache.match(u)));
    const hit = hits.every(Boolean);
    return { cache: hit ? 'hit' : 'miss', precisaConfirmar: !hit,
      motivo: hit ? 'pesos-no-cache' : 'pesos-fora-do-cache' };
  } catch { return { cache: 'miss', precisaConfirmar: true, motivo: 'cache-ilegivel' }; }
}
export const OCR_IA_LEVE_CONFIRMACAO =
  'OCR IA leve livre: baixar ~21,5 MB (PP-OCRv5 mobile, Apache-2.0) uma vez e ler neste aparelho, sem chave e sem enviar a pagina?';

// Tamanho do detector: lado maior <=960, multiplos de 32 (DBNet).
export function detSize(w, h, maxSide = 960) {
  const escala = Math.min(1, maxSide / Math.max(w, h, 1));
  const mult = v => Math.max(32, Math.round(v * escala / 32) * 32);
  return { width: mult(w), height: mult(h), escalaX: mult(w) / w, escalaY: mult(h) / h };
}
// Largura do reconhecedor: altura fixa 48, largura pela proporcao.
export function ocrVerticalNeedsRotation(box = {}) {
  const w = Math.max(1, (box.x1 ?? 0) - (box.x0 ?? 0));
  const h = Math.max(1, (box.y1 ?? 0) - (box.y0 ?? 0));
  return h > w * 1.5;
}
// Coluna vertical japonesa: gira o recorte 90 graus horario antes
// do reconhecedor horizontal; sem girar vira tirinha espremida.
export function rotateVerticalCrop(imageData) {
  const { data, width, height } = imageData;
  const out = { width: height, height: width,
    data: new Uint8ClampedArray(width * height * 4) };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const src = (y * width + x) * 4;
    const dst = (x * height + (height - 1 - y)) * 4;
    out.data[dst] = data[src]; out.data[dst+1] = data[src+1];
    out.data[dst+2] = data[src+2]; out.data[dst+3] = data[src+3];
  }
  return out;
}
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
// Perfil G15 (externo auditado v459): ponto de partida NAO MEDIDO
// no aparelho; valores do PaddleOCR (threshold 0,3, boxThresh 0,6,
// unclip 1,5) e teto 80 do aparelho fraco. Campo frio decide.
export const PERFIL_G15 = { maxSide: 960, threshold: 0.3, boxThresh: 0.6,
  unclip: 1.5, maxBoxes: 80, minArea: 24, ordem: 'manga',
  orcamentoMs: 25000, confFraca: 60 };
// Ordem de leitura: 'manga' faixas cima->baixo, dentro da faixa
// direita->esquerda (colunas verticais japonesas); heuristica de
// caixas de texto, ordem de paineis segue nos quadradinhos.
export function ordenarLeitura(caixas, ordem = 'manga') {
  const porY = caixas.slice().sort((a, b) => (a.y0 - b.y0) || (a.x0 - b.x0));
  if (ordem !== 'manga') return porY;
  const faixas = [];
  for (const c of porY) {
    const alvo = faixas.find(f => {
      const sobra = Math.min(f.y1, c.y1) - Math.max(f.y0, c.y0);
      return sobra > 0.5 * Math.min(f.y1 - f.y0, c.y1 - c.y0);
    });
    if (alvo) { alvo.y0 = Math.min(alvo.y0, c.y0);
      alvo.y1 = Math.max(alvo.y1, c.y1); alvo.itens.push(c); }
    else faixas.push({ y0: c.y0, y1: c.y1, itens: [c] });
  }
  return faixas.flatMap(f =>
    f.itens.sort((a, b) => (b.x1 - a.x1) || (a.y0 - b.y0)));
}
// Caixas do mapa de probabilidade DBNet: componentes ligadas leves,
// teto de caixas p/ aparelho fraco. v459: nada some calado — teto
// registra cortadas, componente pequena conta em relatorio, caixa
// fraca segue marcada (score < boxThresh), unclip alarga a caixa.
export function dbBoxes(prob, w, h, { threshold = 0.3, minArea = 24,
  maxBoxes = 80, boxThresh = 0.6, unclip = 0, ordem = 'manga',
  relatorio = null } = {}) {
  const visto = new Uint8Array(w * h), todas = [], fila = [];
  const rel = relatorio || {};
  rel.cortadas = []; rel.pequenasDescartadas = 0; rel.truncado = false;
  for (let i = 0; i < w * h; i++) {
    if (visto[i] || prob[i] < threshold) continue;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0, soma = 0;
    fila.length = 0; fila.push(i); visto[i] = 1;
    while (fila.length) {
      const q0 = fila.pop(), x = q0 % w, y = (q0 / w) | 0;
      area++; soma += prob[q0];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [q0 - 1, q0 + 1, q0 - w, q0 + w]) {
        if (q < 0 || q >= w * h || visto[q] || prob[q] < threshold) continue;
        if (Math.abs((q % w) - x) > 1) continue;
        visto[q] = 1; fila.push(q);
      }
    }
    if (area >= minArea && x1 - x0 >= 4 && y1 - y0 >= 4) {
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      const d = unclip ? (bw * bh * unclip) / (2 * (bw + bh)) : 0;
      const score = soma / area;
      todas.push({ x0: Math.max(0, Math.floor(x0 - d)),
        y0: Math.max(0, Math.floor(y0 - d)),
        x1: Math.min(w, Math.ceil(x1 + 1 + d)),
        y1: Math.min(h, Math.ceil(y1 + 1 + d)),
        score, fraco: score < boxThresh, vertical: bh > 1.5 * bw });
    } else rel.pequenasDescartadas++;
  }
  let ficam = todas;
  if (todas.length > maxBoxes) {
    const prio = c => (c.x1 - c.x0) * (c.y1 - c.y0) * c.score;
    const rank = todas.slice().sort((a, b) => prio(b) - prio(a));
    ficam = rank.slice(0, maxBoxes);
    rel.cortadas = rank.slice(maxBoxes);
    rel.truncado = true;
  }
  return ordenarLeitura(ficam, ordem);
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
  const tPrep = Date.now(); let cacheHit = 0, cacheMiss = 0;
  onProgress('preparando OCR IA leve livre (~21,5 MB uma vez; cache guardado nao baixa de novo)');
  const ort = await import(/* @vite-ignore */
    'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.min.mjs');
  ort.env.wasm.numThreads = 1; // aparelho fraco: nao esquentar
  ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
  const baixar = async nome => {
    const url = OCR_IA_LEVE.base + nome;
    try {
      const cache = await globalThis.caches?.open('ppocrv5-cache-v1');
      const hit = await cache?.match(url);
      if (hit) { cacheHit++; onProgress('OCR IA leve livre do cache guardado, sem baixar de novo'); return hit; } cacheMiss++;
      const r = await fetchFn(url, { credentials: 'omit' });
      if (!r.ok) throw new Error(`OCR IA leve nao baixou ${nome} (HTTP ${r.status})`);
      try { await cache?.put(url, r.clone()); } catch {}
      return r;
    } catch (e) {
      if (/nao baixou/.test(String(e?.message || e))) throw e;
      const r = await fetchFn(url, { credentials: 'omit' });
      if (!r.ok) throw new Error(`OCR IA leve nao baixou ${nome} (HTTP ${r.status})`);
      return r;
    }
  };
  // Sequencial: um fio tambem no download, nao esquentar o fraco.
  const detBuf = await baixar(OCR_IA_LEVE.arquivos.det)
    .then(r => r.arrayBuffer());
  const recBuf = await baixar(OCR_IA_LEVE.arquivos.rec)
    .then(r => r.arrayBuffer());
  const dict = await baixar(OCR_IA_LEVE.arquivos.dict).then(r => r.json());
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
    ocrLeveCache: cacheMiss ? 'miss' : 'hit', ocrLevePrepMs: Date.now() - tPrep,
    async recognize(canvas, opcoes = {}) {
      const o = { ...PERFIL_G15, signal: null, ...opcoes };
      const t0 = Date.now();
      const { width: dw, height: dh, escalaX, escalaY } =
        detSize(canvas.width, canvas.height, o.maxSide);
      const img = desenhar(canvas, 0, 0, canvas.width, canvas.height, dw, dh);
      const entrada = new ort.Tensor('float32',
        tensorBGR(img, DET_MEDIA, DET_DESVIO), [1, 3, dh, dw]);
      const saida = await det.run({ [det.inputNames[0]]: entrada });
      const mapa = saida[det.outputNames[0]];
      const relDb = {};
      const caixas = dbBoxes(mapa.data, dw, dh, { ...o, relatorio: relDb });
      const pag = b => ({ x0: b.x0 / escalaX, y0: b.y0 / escalaY,
        x1: b.x1 / escalaX, y1: b.y1 / escalaY });
      const lines = [];
      const descartadas = relDb.cortadas.map(b =>
        ({ bbox: pag(b), motivo: 'acima-do-teto' }));
      for (let k = 0; k < caixas.length; k++) {
        const b = caixas[k];
        if (o.signal?.aborted || Date.now() - t0 > o.orcamentoMs) {
          const motivo = o.signal?.aborted
            ? 'cancelado' : 'orcamento-de-tempo';
          for (const r of caixas.slice(k))
            descartadas.push({ bbox: pag(r), motivo });
          break;
        } // sequencial: um fio, sem esquentar
        const bw = (b.x1 - b.x0) / escalaX, bh = (b.y1 - b.y0) / escalaY;
        const vertical = ocrVerticalNeedsRotation(b);
        const rw = vertical ? recWidth(bh, bw) : recWidth(bw, bh);
        let corte = vertical
          ? desenhar(canvas, b.x0 / escalaX, b.y0 / escalaY, bw, bh, 48, rw)
          : desenhar(canvas, b.x0 / escalaX, b.y0 / escalaY, bw, bh, rw, 48);
        if (vertical) corte = rotateVerticalCrop(corte);
        const t = new ort.Tensor('float32',
          tensorBGR(corte, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]), [1, 3, 48, rw]);
        const r = await rec.run({ [rec.inputNames[0]]: t });
        const out = r[rec.outputNames[0]];
        const { text, confidence } = ctcDecode(out.data, out.dims, dict);
        if (!text) { descartadas.push({ bbox: pag(b),
          motivo: 'leitura-vazia' }); continue; }
        lines.push({ text, confidence, bbox: pag(b),
          vertical: b.vertical, rotatedForRecognition: vertical,
          scoreDeteccao: b.score,
          fracoDeteccao: b.fraco,
          fraco: confidence == null || confidence < o.confFraca });
      }
      const conf = lines.filter(l => l.confidence != null);
      return { text: lines.map(l => l.text).join('\n'), lines,
        descartadas, truncado: relDb.truncado,
        pequenasDescartadas: relDb.pequenasDescartadas,
        confidence: conf.length
          ? Math.round(conf.reduce((s, l) => s + l.confidence, 0) / conf.length) : null,
        quemTrabalhou: OCR_IA_LEVE.quemTrabalhou };
    },
  };
}
