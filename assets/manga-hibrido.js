// Mangá híbrido — detector sem modelo + roteamento por dificuldade.
//
// Origem da ideia geral: mirzemehdi/mangit-web (Apache-2.0), lido em
// 17/12/2026 no commit 5ce895f: encontrar regiões claras cercadas com
// tinta dentro, forma e direção do texto, rotear vertical CJK para a
// nuvem, segunda opinião com teto por página e contagem do que ficou
// no aparelho. NENHUM código, prompt ou texto do Mangit foi copiado;
// esta é reimplementação original para o caminho do Tradutor, onde a
// visão da IA da pessoa continua sendo a leitora principal e o OCR
// local é reserva. O detector roda em SOMBRA: mede cobertura e nomeia
// candidato que visão/OCR não pegaram; nunca pinta, nunca traduz e
// nunca declara página sem texto. Restrito/local nunca vai à nuvem.

const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

// Regiões claras cercadas (não tocam a margem) com tinta dentro.
// Grade reduzida com teto de células: celular fraco não paga a
// página inteira em resolução cheia por uma medição de sombra.
export function detectMangaBubbleCandidates(data, W, H, {
  maxCells = 360000, minWidthRatio = 0.055, minHeightRatio = 0.035,
} = {}) {
  if (!data || !(W > 0) || !(H > 0) || data.length < W * H * 4) return [];
  const step = Math.max(1, Math.ceil(Math.sqrt((W * H) / maxCells)));
  const gw = Math.ceil(W / step), gh = Math.ceil(H / step);
  const light = new Uint8Array(gw * gh), ink = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x = Math.min(W - 1, gx * step), y = Math.min(H - 1, gy * step);
    const l = lum(data, (y * W + x) * 4), k = gy * gw + gx;
    if (l >= 185) light[k] = 1;
    else if (l <= 115) ink[k] = 1;
  }
  const seen = new Uint8Array(gw * gh), out = [];
  const stack = [];
  for (let start = 0; start < gw * gh; start++) {
    if (!light[start] || seen[start]) continue;
    let area = 0, x0 = gw, y0 = gh, x1 = -1, y1 = -1, touches = false;
    stack.length = 0; stack.push(start); seen[start] = 1;
    while (stack.length) {
      const k = stack.pop(), x = k % gw, y = (k / gw) | 0;
      area++; if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) touches = true;
      if (x > 0 && light[k - 1] && !seen[k - 1]) { seen[k - 1] = 1; stack.push(k - 1); }
      if (x < gw - 1 && light[k + 1] && !seen[k + 1]) { seen[k + 1] = 1; stack.push(k + 1); }
      if (y > 0 && light[k - gw] && !seen[k - gw]) { seen[k - gw] = 1; stack.push(k - gw); }
      if (y < gh - 1 && light[k + gw] && !seen[k + gw]) { seen[k + gw] = 1; stack.push(k + gw); }
    }
    if (touches) continue; // fundo/painel aberto, não balão cercado
    const bw = (x1 - x0 + 1) * step, bh = (y1 - y0 + 1) * step;
    if (bw < W * minWidthRatio || bh < H * minHeightRatio) continue;
    if (bw * bh > W * H * 0.38) continue;
    const fill = area / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
    if (fill < 0.42) continue;
    // Tinta dentro da caixa (letreiro) e projeções p/ direção.
    let inkCells = 0; const colInk = new Map(), rowInk = new Map();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
      if (ink[y * gw + x]) { inkCells++;
        colInk.set(x, (colInk.get(x) || 0) + 1);
        rowInk.set(y, (rowInk.get(y) || 0) + 1); }
    const inkRatio = inkCells / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
    if (inkRatio < 0.004 || inkRatio > 0.42) continue;
    const runs = map => { let n = 0, prev = -9;
      for (const k of [...map.keys()].sort((a, b) => a - b))
        { if (k > prev + 1) n++; prev = k; } return n; };
    const colRuns = runs(colInk), rowRuns = runs(rowInk);
    const orientation = bh > bw * 1.12 && colRuns <= Math.max(3, rowRuns)
      ? 'vertical' : 'horizontal';
    out.push({ bbox: { x0: x0 * step, y0: y0 * step,
        x1: Math.min(W, (x1 + 1) * step), y1: Math.min(H, (y1 + 1) * step) },
      shape: fill >= 0.9 ? 'retangular' : fill >= 0.6 ? 'oval' : 'irregular',
      orientation, fill: Number(fill.toFixed(3)),
      inkRatio: Number(inkRatio.toFixed(4)), detector: 'sem-modelo-sombra' });
  }
  // Contido em candidato maior = mesmo balão (interior partido pela
  // tinta); fica o maior, sem contar duas vezes.
  return out.filter((c, i) => !out.some((o, j) => j !== i &&
    o.bbox.x0 <= c.bbox.x0 && o.bbox.y0 <= c.bbox.y0 &&
    o.bbox.x1 >= c.bbox.x1 && o.bbox.y1 >= c.bbox.y1 &&
    (o.bbox.x1 - o.bbox.x0) * (o.bbox.y1 - o.bbox.y0) >
    (c.bbox.x1 - c.bbox.x0) * (c.bbox.y1 - c.bbox.y0)))
    .sort((a, b) => a.bbox.y0 - b.bbox.y0 || b.bbox.x0 - a.bbox.x0);
}

const iou = (a, b) => {
  const x = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const y = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const inter = x * y;
  const union = (a.x1 - a.x0) * (a.y1 - a.y0) +
    (b.x1 - b.x0) * (b.y1 - b.y0) - inter;
  return union > 0 ? inter / union : 0;
};

// Sombra de cobertura: candidato cercado sem balão correspondente é
// sinal para revisar/reler a página, nunca prova de fala perdida —
// janela, placa e painel claro também cercam região com tinta.
export function compareDetectorCoverage(candidates = [], bubbles = []) {
  const boxes = (bubbles || []).map(b => b?.bbox).filter(Boolean);
  const missed = (candidates || []).filter(c =>
    !boxes.some(b => iou(c.bbox, b) >= 0.12 ||
      ((c.bbox.x0 + c.bbox.x1) / 2 >= b.x0 && (c.bbox.x0 + c.bbox.x1) / 2 <= b.x1 &&
       (c.bbox.y0 + c.bbox.y1) / 2 >= b.y0 && (c.bbox.y0 + c.bbox.y1) / 2 <= b.y1)));
  return { shadow: true, candidates: (candidates || []).length,
    matched: (candidates || []).length - missed.length, missed };
}

// Roteamento por dificuldade (plano, não gasto): quem executa é o
// caminho real com teto/confirmação da pessoa. Vertical CJK é o
// ponto fraco do OCR local; horizontal confiante fica local; vazio/
// incerto pede segunda opinião dentro do teto por página; teto
// estourado ou restrito vira revisão local nomeada, nunca nuvem
// silenciosa e nunca sucesso fingido.
export function planMangaHybridRouting(bubbles = [], {
  restricted = false, localOnly = false, secondOpinionBudget = 4,
  confidentAt = 75,
} = {}) {
  const noCloud = restricted || localOnly;
  const usedByPage = new Map(); let secondOpinionsUsed = 0;
  const routes = (bubbles || []).map((b, index) => {
    const page = b?.page || 1;
    const unsure = !String(b?.text || '').trim() ||
      (b?.confidence != null && b.confidence < confidentAt);
    let route, reason;
    if (!noCloud && b?.orientation === 'vertical') {
      route = 'visao-nuvem'; reason = 'vertical-cjk-ocr-local-fraco';
    } else if (!unsure) {
      route = 'local'; reason = 'horizontal-confiante-ou-texto-medido';
    } else if (!noCloud &&
        (usedByPage.get(page) || 0) < Math.max(0, secondOpinionBudget)) {
      route = 'segunda-opiniao'; reason = 'vazio-ou-incerto';
      usedByPage.set(page, (usedByPage.get(page) || 0) + 1);
      secondOpinionsUsed++;
    } else {
      route = 'local-revisar';
      reason = noCloud ? 'restrito-nunca-nuvem' : 'teto-segunda-opiniao-pagina';
    }
    return { index, page, route, reason,
      orientation: b?.orientation || 'horizontal' };
  });
  const counts = {};
  for (const r of routes) counts[r.route] = (counts[r.route] || 0) + 1;
  return { routes, counts, secondOpinionsUsed,
    secondOpinionBudget: Math.max(0, secondOpinionBudget),
    cloudAllowed: !noCloud };
}
