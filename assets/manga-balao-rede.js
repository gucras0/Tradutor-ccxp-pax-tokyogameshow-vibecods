// SPDX-License-Identifier: AGPL-3.0-only
// Rede de balao (segunda passada, ideia auditada do patch externo
// do Google AI, reimplementada): regiao clara fechada com tracos
// escuros dentro, nao coberta pela primeira deteccao, vira
// balao_recuperado precisando releitura. Onomatopeia sobre arte
// nao entra: sem fundo claro fechado, nao e balao e nao se apaga
// desenho. Puro, sem DOM: recebe {data,width,height} RGBA.
export function detectarBaloesEsquecidos(img, cobertos = [], opts = {}) {
  const { data, width: W, height: H } = img || {};
  if (!data || !W || !H) return [];
  const claro = opts.claro ?? 200;
  const minArea = opts.minArea ?? 400;
  const maxFracao = opts.maxFracaoPagina ?? 0.25;
  const minEscuro = opts.minFracaoEscura ?? 0.005;
  const maxCobertura = opts.maxCobertura ?? 0.5;
  const lum = i => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  const visto = new Uint8Array(W * H);
  const achados = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    if (visto[p] || lum(p * 4) < claro) continue;
    // flood fill da regiao clara conectada
    const fila = [p]; visto[p] = 1;
    let area = 0, x0 = x, x1 = x, y0 = y, y1 = y, tocaBorda = false;
    while (fila.length) {
      const q = fila.pop(), qx = q % W, qy = (q / W) | 0;
      area++;
      if (qx < x0) x0 = qx; if (qx > x1) x1 = qx;
      if (qy < y0) y0 = qy; if (qy > y1) y1 = qy;
      if (qx === 0 || qy === 0 || qx === W - 1 || qy === H - 1) tocaBorda = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = qx + dx, ny = qy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (!visto[n] && lum(n * 4) >= claro) { visto[n] = 1; fila.push(n); }
      }
    }
    // fundo da pagina toca a borda e e gigante: nao e balao
    if (tocaBorda || area < minArea || area > W * H * maxFracao) continue;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (area / (bw * bh) < 0.45) continue; // regiao rala nao e interior
    // tracos escuros dentro da caixa: letra dentro do balao
    let escuros = 0;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++)
      if (lum((yy * W + xx) * 4) < 100) escuros++;
    if (escuros / (bw * bh) < minEscuro) continue;
    // ja coberto pela primeira deteccao? nao duplica
    const coberto = (cobertos || []).some(c => {
      const cx0 = c.x ?? c.x0 ?? 0, cy0 = c.y ?? c.y0 ?? 0;
      const cx1 = cx0 + (c.width ?? c.w ?? ((c.x1 ?? cx0) - cx0));
      const cy1 = cy0 + (c.height ?? c.h ?? ((c.y1 ?? cy0) - cy0));
      const ix = Math.max(0, Math.min(x1, cx1) - Math.max(x0, cx0));
      const iy = Math.max(0, Math.min(y1, cy1) - Math.max(y0, cy0));
      return (ix * iy) / (bw * bh) > maxCobertura;
    });
    if (coberto) continue;
    achados.push({
      tipo: 'balao_recuperado', precisaReleitura: true,
      x: x0, y: y0, width: bw, height: bh,
      bbox: { x: x0, y: y0, width: bw, height: bh },
      area, fracaoEscura: escuros / (bw * bh),
    });
  }
  return achados;
}

// Fiacao Maia: chamada 1x por pagina, flag em cada regiao,
// contagem visivel; sem detector e erro nomeado, nunca silencio.
export function aplicarRedeBalaoPagina(regioes = [], img = null, detectar = detectarBaloesEsquecidos) {
  if (typeof detectar !== 'function' || !img)
    throw new Error('ERR_REDE_BALAO_NAO_CHAMADA: detector ou imagem ausente');
  const cobertos = regioes.filter(b => b?.bbox).map(b => ({
    x: b.bbox.x0, y: b.bbox.y0, w: b.bbox.x1 - b.bbox.x0, h: b.bbox.y1 - b.bbox.y0 }));
  const achados = detectar(img, cobertos) || [];
  regioes.forEach(b => { b.redeBalaoAplicada = true; });
  return { detectados: regioes.length, aplicados: regioes.length,
    recuperados: achados.length, achados };
}
