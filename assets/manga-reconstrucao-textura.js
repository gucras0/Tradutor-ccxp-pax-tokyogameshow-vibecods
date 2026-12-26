// SPDX-License-Identifier: AGPL-3.0-only
// Reconstrucao do fundo sob o letreiro: liso, reticula (periodica)
// ou linhas/contorno (direcional). Sem rede, sem modelo. So escreve
// onde mask[p] != 0.

const lum = (d, p) => (d[p * 4] * 54 + d[p * 4 + 1] * 183 + d[p * 4 + 2] * 19) >> 8;
const copiar = (d, de, para) => {
  for (let c = 0; c < 4; c++) d[para * 4 + c] = d[de * 4 + c];
};

function anel(data, W, H, mask, raio = 12) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0) return null;
  const pontos = [];
  let soma = 0, soma2 = 0;
  for (let y = Math.max(0, y0 - raio); y <= Math.min(H - 1, y1 + raio); y++)
    for (let x = Math.max(0, x0 - raio); x <= Math.min(W - 1, x1 + raio); x++) {
      const p = y * W + x;
      if (mask[p]) continue;
      const v = lum(data, p);
      pontos.push(p); soma += v; soma2 += v * v;
    }
  if (!pontos.length) return null;
  const media = soma / pontos.length;
  return { pontos, desvio: Math.sqrt(Math.max(0, soma2 / pontos.length - media * media)) };
}

// Menor deslocamento que repete a textura conhecida (reticula).
export function acharPeriodo(data, W, H, mask, pontos, max = 16) {
  const passo = Math.max(1, Math.floor(pontos.length / 1500));
  const lista = [];
  for (let dy = 0; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
    if ((dy === 0 && dx <= 0) || Math.abs(dx) + dy < 3) continue;
    let soma = 0, n = 0;
    for (let i = 0; i < pontos.length; i += passo) {
      const p = pontos[i], x = p % W + dx, y = (p / W | 0) + dy;
      if (x < 0 || x >= W || y >= H || mask[y * W + x]) continue;
      soma += Math.abs(lum(data, p) - lum(data, y * W + x)); n++;
    }
    if (n >= 40) lista.push({ dx, dy, erro: soma / n, d: Math.hypot(dx, dy) });
  }
  if (!lista.length) return null;
  const menor = Math.min(...lista.map(o => o.erro));
  return lista.filter(o => o.erro <= menor + 1).sort((a, b) => a.d - b.d)[0];
}

function porPeriodo(data, out, W, H, mask, per) {
  const faltam = [];
  for (let p = 0; p < W * H; p++) if (mask[p]) {
    const x = p % W, y = p / W | 0;
    let achou = false;
    for (let k = 1; !achou && (k * per.d) < Math.max(W, H); k++)
      for (const s of [k, -k]) {
        const qx = x + s * per.dx, qy = y + s * per.dy;
        if (qx < 0 || qy < 0 || qx >= W || qy >= H || mask[qy * W + qx]) continue;
        copiar(data, qy * W + qx, p); // origem sempre fora da mascara
        for (let c = 0; c < 4; c++) out[p * 4 + c] = data[(qy * W + qx) * 4 + c];
        achou = true; break;
      }
    if (!achou) faltam.push(p);
  }
  return faltam;
}

const DIRECOES = [[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2], [2, -1], [1, -2]];

// Liga as duas bordas na direcao em que elas mais combinam: traco
// que entra de um lado do letreiro e sai do outro continua.
function porDirecao(data, out, W, H, mask) {
  const faltam = [];
  for (let p = 0; p < W * H; p++) if (mask[p]) {
    const x = p % W, y = p / W | 0;
    let melhor = null;
    for (const [dx, dy] of DIRECOES) {
      const pontas = [];
      for (const s of [1, -1]) {
        for (let k = 1; ; k++) {
          const qx = x + s * k * dx, qy = y + s * k * dy;
          if (qx < 0 || qy < 0 || qx >= W || qy >= H) break;
          if (!mask[qy * W + qx]) { pontas.push({ q: qy * W + qx, k }); break; }
        }
      }
      if (pontas.length < 2) continue;
      const [a, b] = pontas;
      const dif = Math.abs(lum(data, a.q) - lum(data, b.q));
      const custo = dif + (a.k + b.k) * Math.hypot(dx, dy) * 0.25;
      if (!melhor || custo < melhor.custo) melhor = { a, b, custo };
    }
    if (!melhor) { faltam.push(p); continue; }
    const { a, b } = melhor, t = a.k / (a.k + b.k);
    for (let c = 0; c < 4; c++)
      out[p * 4 + c] = data[a.q * 4 + c] * (1 - t) + data[b.q * 4 + c] * t;
  }
  return faltam;
}

// Devolve null quando nao ha o que fazer. `faltam` > 0 = o chamador
// completa por difusao.
export function reconstruirFundo(data, W, H, mask) {
  if (!data || !mask || data.length < W * H * 4 || mask.length < W * H) return null;
  const ring = anel(data, W, H, mask);
  if (!ring) return null;
  const out = new Uint8ClampedArray(data);
  const fonte = new Uint8ClampedArray(data);
  if (ring.desvio < 8) { // fundo liso: a difusao do chamador basta
    const faltam = [];
    for (let p = 0; p < W * H; p++) if (mask[p]) faltam.push(p);
    return { data: out, tipo: 'liso', faltam };
  }
  const per = acharPeriodo(data, W, H, mask, ring.pontos);
  if (per && per.erro < Math.min(18, ring.desvio * 0.4)) {
    const faltam = porPeriodo(fonte, out, W, H, mask, per);
    return { data: out, tipo: 'reticula', periodo: [per.dx, per.dy],
      erro: per.erro, faltam };
  }
  return { data: out, tipo: 'linhas', faltam: porDirecao(fonte, out, W, H, mask) };
}

// Caixa do texto original com folga (a caixa da visao pode cortar coluna).
export function caixaDoTexto(b) {
  if (!b) return null;
  const w = b.x1 - b.x0, h = b.y1 - b.y0;
  // ZIP 26/12 11:53: caixa fina vertical (11x74) expandia so 10px
  // no eixo curto e o glifo, mais largo que o bbox, caia fora da
  // caixa e era filtrado como desenho. Eixo curto de caixa fina
  // alarga proporcional ao eixo longo, com teto.
  // ZIP 15:29 print p.9: coluna 30x52 com glifo acima do bbox da
  // visao era filtrada como desenho (fy so 10px) e o QC mediu so
  // dentro da caixa truncada, declarando limpo com japones vivo.
  // Eixo longo de caixa fina tambem alarga, com teto; a mascara de
  // tinta e a regra da borda continuam protegendo a arte.
  const fx = Math.max(10, 0.25 * Math.min(w, h),
    h > w * 1.6 && w < 40 ? Math.min(30, h * 0.35) : 0,
    w > h * 1.6 ? Math.min(44, w * 0.6) : 0);
  const fy = Math.max(10, 0.25 * Math.min(w, h),
    w > h * 1.6 && h <= 24 ? Math.min(30, w * 0.35) : 0,
    h > w * 1.6 ? Math.min(44, h * 0.6) : 0);
  return { x0: b.x0 - fx, y0: b.y0 - fy, x1: b.x1 + fx, y1: b.y1 + fy };
}

// So apaga o traco (componente da mascara) com metade ou mais dentro da
// caixa do texto; o resto e desenho e fica. Altera a mascara recebida.
export function filtrarSoLetra(mask, W, H, caixa) {
  if (!caixa) return mask;
  const visto = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (!mask[i] || visto[i]) continue;
    const comp = [i]; visto[i] = 1;
    let dentro = 0;
    for (let n = 0; n < comp.length; n++) {
      const p = comp[n], x = p % W, y = p / W | 0;
      if (x >= caixa.x0 && x < caixa.x1 && y >= caixa.y0 && y < caixa.y1) dentro++;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1,
        y > 0 ? p - W : -1, y < H - 1 ? p + W : -1])
        if (q >= 0 && mask[q] && !visto[q]) { visto[q] = 1; comp.push(q); }
    }
    if (dentro * 2 < comp.length) for (const p of comp) mask[p] = 0;
  }
  return mask;
}

// Sobra de letra: marca so os pixels de tinta (mais 2px de franja)
// dentro dos retangulos e da caixa do texto. Nunca o retangulo todo.
export function mascaraDeSobra(data, W, H, rects, caixa, escuro = false) {
  const mask = new Uint8Array(W * H);
  for (const r of rects || []) {
    const x0 = Math.max(0, Math.floor(Math.max(r.x, caixa?.x0 ?? r.x)));
    const y0 = Math.max(0, Math.floor(Math.max(r.y, caixa?.y0 ?? r.y)));
    const x1 = Math.min(W, Math.ceil(Math.min(r.x + r.width, caixa?.x1 ?? Infinity)));
    const y1 = Math.min(H, Math.ceil(Math.min(r.y + r.height, caixa?.y1 ?? Infinity)));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const v = lum(data, y * W + x);
      if (escuro ? v <= 140 : v >= 170) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const qx = x + dx, qy = y + dy;
        if (qx >= x0 && qy >= y0 && qx < x1 && qy < y1) mask[qy * W + qx] = 1;
      }
    }
  }
  return mask;
}

// Contrato para um provider futuro: mexeu fora da mascara, rejeita
// tudo; dentro dela, aplica.
export function aplicarSoDentro(original, candidato, W, H, mask) {
  if (!candidato || candidato.length !== original.length || mask.length < W * H)
    return { ok: false, motivo: 'formato' };
  for (let p = 0; p < W * H; p++) if (!mask[p])
    for (let c = 0; c < 4; c++)
      if (candidato[p * 4 + c] !== original[p * 4 + c])
        return { ok: false, motivo: 'alterou-fora-da-mascara' };
  return { ok: true, data: new Uint8ClampedArray(candidato) };
}

// Externa 25/12 10:52 nivel3: dilatacao proporcional a fonte,
// piso2 teto5, interior encolhido 2% lado menor minimo1.
export function planoDilatacaoMascara({ fontePx = 20, interior = null } = {}) {
  const dilatacaoPx = Math.max(2, Math.min(5, Math.round(fontePx * 0.12)));
  let interiorSeguro = interior;
  if (interior) { const m = Math.max(1, Math.min(interior.x1-interior.x0, interior.y1-interior.y0) * 0.02);
    interiorSeguro = { x0: interior.x0+m, y0: interior.y0+m, x1: interior.x1-m, y1: interior.y1-m }; }
  return { dilatacaoPx, fontePx, interiorSeguro, umaVez: true };
}

// Campo 26/12 v1.2.89 p.17 (patch externo auditado/adaptado): a caixa
// da visao corta colunas e o japones fica vivo fora da limpeza. Letra
// de balao = mancha escura cercada pelo branco do proprio balao.
// Janela limitada em volta da caixa (memoria do G15): se o branco
// encosta na borda da janela, balao nao provado fechado -> null e o
// chamador usa o interior provado/bbox como antes.
export function caixaComGlifosDoBalao(data, W, H, box, vizinhas = []) {
  if (!data || !box || data.length < W * H * 4) return null;
  const x0 = Math.max(0, Math.floor(box.x0)), y0 = Math.max(0, Math.floor(box.y0));
  const x1 = Math.min(W, Math.ceil(box.x1)), y1 = Math.min(H, Math.ceil(box.y1));
  if (x1 <= x0 || y1 <= y0) return null;
  const mx = Math.max(80, (x1 - x0) * 1.5), my = Math.max(80, (y1 - y0) * 1.5);
  const wx0 = Math.max(0, Math.floor(x0 - mx)), wy0 = Math.max(0, Math.floor(y0 - my));
  const wx1 = Math.min(W, Math.ceil(x1 + mx)), wy1 = Math.min(H, Math.ceil(y1 + my));
  const ww = wx1 - wx0, wh = wy1 - wy0;
  if (ww * wh > 4000000) return null; // janela grande demais p/ G15
  const claro = new Uint8Array(ww * wh), fila = [];
  const acender = (x, y) => { const i = (y - wy0) * ww + (x - wx0);
    if (!claro[i] && lum(data, y * W + x) >= 200) { claro[i] = 1; fila.push(i); } };
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) acender(x, y);
  let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
  for (let n = 0; n < fila.length; n++) {
    const i = fila[n], x = wx0 + (i % ww), y = wy0 + (i / ww | 0);
    if ((x === wx0 && wx0 > 0) || (y === wy0 && wy0 > 0) ||
        (x === wx1 - 1 && wx1 < W) || (y === wy1 - 1 && wy1 < H))
      return null; // branco vazou da janela: balao aberto/papel
    bx0 = Math.min(bx0, x); by0 = Math.min(by0, y);
    bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1);
    if (x > wx0) acender(x - 1, y);
    if (x < wx1 - 1) acender(x + 1, y);
    if (y > wy0) acender(x, y - 1);
    if (y < wy1 - 1) acender(x, y + 1);
  }
  if (!fila.length) return null;
  const gx0 = Math.max(wx0, bx0 - 1), gy0 = Math.max(wy0, by0 - 1);
  const gx1 = Math.min(wx1, bx1 + 1), gy1 = Math.min(wy1, by1 + 1);
  const visto = new Uint8Array(ww * wh);
  const escuro = (x, y) => !claro[(y - wy0) * ww + (x - wx0)];
  const juntar = (sx, sy) => { const comp = [[sx, sy]];
    visto[(sy - wy0) * ww + (sx - wx0)] = 1;
    for (let n = 0; n < comp.length; n++) { const [x, y] = comp[n];
      for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])
        if (nx >= gx0 && nx < gx1 && ny >= gy0 && ny < gy1 && escuro(nx, ny) &&
            !visto[(ny - wy0) * ww + (nx - wx0)]) {
          visto[(ny - wy0) * ww + (nx - wx0)] = 1; comp.push([nx, ny]); } }
    return comp; };
  for (let y = gy0; y < gy1; y++) for (let x = gx0; x < gx1; x++)
    if ((x === gx0 || y === gy0 || x === gx1 - 1 || y === gy1 - 1) &&
        escuro(x, y) && !visto[(y - wy0) * ww + (x - wx0)]) juntar(x, y);
  const maxLado = Math.max(24, W * 0.07);
  const uniao = { x0, y0, x1, y1, componentes: [] };
  for (let y = gy0; y < gy1; y++) for (let x = gx0; x < gx1; x++) {
    if (!escuro(x, y) || visto[(y - wy0) * ww + (x - wx0)]) continue;
    let ax = W, ay = H, bx = 0, by = 0;
    for (const [qx, qy] of juntar(x, y)) {
      ax = Math.min(ax, qx); ay = Math.min(ay, qy);
      bx = Math.max(bx, qx + 1); by = Math.max(by, qy + 1); }
    if (bx - ax > maxLado || by - ay > maxLado) continue;
    const cx = (ax + bx) / 2, cy = (ay + by) / 2;
    if (vizinhas.some(v => v && cx >= v.x0 && cx < v.x1 && cy >= v.y0 && cy < v.y1))
      continue;
    uniao.x0 = Math.min(uniao.x0, ax); uniao.y0 = Math.min(uniao.y0, ay);
    uniao.x1 = Math.max(uniao.x1, bx); uniao.y1 = Math.max(uniao.y1, by);
    uniao.componentes.push({ x0: ax, y0: ay, x1: bx, y1: by });
  }
  return uniao;
}
