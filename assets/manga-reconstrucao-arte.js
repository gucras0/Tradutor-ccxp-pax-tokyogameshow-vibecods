// SPDX-License-Identifier: AGPL-3.0-only
// Reconstrucao local da arte (v473, patch externo auditado e
// corrigido): o patch chamava com mascara null e nunca aplicava;
// aqui a mascara real da limpeza entra e fora dela nada muda.
// Sem modelo generativo, sem rede, sem segunda passagem quente:
// a difusao e a mesma do inpainting; este modulo mede a prova.
const clamp = n => Math.max(0, Math.min(255, Math.round(n)));
export function medirReconstrucaoArte(before, after, W, H, mask) {
  if (!before || !after || before.length !== after.length ||
      before.length < W * H * 4 || !mask || mask.length < W * H)
    return { estado: 'NAO-MEDIDO', foraMascaraAlterados: null,
      dentroMascaraAlterados: null };
  let fora = 0, dentro = 0;
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (before[i] === after[i] && before[i+1] === after[i+1] &&
        before[i+2] === after[i+2] && before[i+3] === after[i+3]) continue;
    if (mask[p]) dentro++; else fora++;
  }
  return { estado: fora === 0 ? 'PROVADO-FORA-DA-MASCARA' : 'REJEITADO',
    foraMascaraAlterados: fora, dentroMascaraAlterados: dentro };
}
export function reconstruirArteLocal(data, W, H, mask) {
  if (!data || !mask || mask.length < W * H)
    return { data, report: { estado: 'nao-aplicada',
      motivo: 'mascara-nao-fornecida' } };
  const before = new Uint8ClampedArray(data);
  const out = new Uint8ClampedArray(data);
  const known = new Uint8Array(W * H);
  let remaining = 0, x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    known[p] = mask[p] ? 0 : 1;
    if (mask[p]) { remaining++;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (!remaining) return { data: out, report: { estado: 'sem-mascara' } };
  let filled = 0;
  while (remaining) {
    const layer = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = y * W + x;
      if (known[p]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (const q of [x > 0 ? p-1 : -1, x+1 < W ? p+1 : -1,
          y > 0 ? p-W : -1, y+1 < H ? p+W : -1])
        if (q >= 0 && known[q]) { r += out[q*4]; g += out[q*4+1];
          b += out[q*4+2]; n++; }
      if (n) layer.push([p, r/n, g/n, b/n]);
    }
    if (!layer.length) break;
    for (const [p, r, g, b] of layer) {
      out[p*4] = clamp(r); out[p*4+1] = clamp(g); out[p*4+2] = clamp(b);
      known[p] = 1; filled++; remaining--;
    }
  }
  return { data: out, report: {
    estado: filled ? 'reconstruida-localmente' : 'sem-alteracao',
    pixelsReconstruidos: filled,
    medicao: medirReconstrucaoArte(before, out, W, H, mask) } };
}
