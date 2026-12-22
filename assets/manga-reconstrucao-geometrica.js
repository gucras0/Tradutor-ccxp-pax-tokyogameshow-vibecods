// SPDX-License-Identifier: AGPL-3.0-only
// Reconstrucao geometrica (v474, patches externos v3/v4/v5
// auditados e corrigidos): os patches eram incrementais sobre
// manga-reconstrucao.js, que nunca entrou, sem linhas aplicaveis;
// v4 lia pageBefore antes de existir e o checkpoint pulava regioes
// sem pixels guardados. Aqui: mascara estrutural medida no caminho
// real da limpeza local, contrato de provider que rejeita pixel
// fora da mascara ANTES de aplicar, orcamento termico (512 = fila,
// 1 por vez no G15) e checkpoint so com escopo, sem pixels.
// Sem rede, sem chave, sem provider generativo ligado: generativa
// so entra com decisao explicita da pessoa. Evidencia nao autoriza
// sozinha; limiares sao heuristicos NAO MEDIDOS no campo.
const cinza = (d, i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
const valido = (d, W, H, mask) => d && mask && W > 0 && H > 0 &&
  d.length >= W * H * 4 && mask.length >= W * H;

// Contexto fora da mascara: direcao das linhas, reticula candidata,
// contorno encostado na mascara e confianca nomeada. Sem contexto,
// NAO-MEDIDO e angulo null — nunca inventa estrutura.
export function contextoEstrutural(data, W, H, mask) {
  if (!valido(data, W, H, mask))
    return { estado: 'NAO-MEDIDO', motivo: 'dados-invalidos',
      anguloDominante: null, confianca: 'baixa' };
  const hist = new Array(12).fill(0);
  let n = 0, soma = 0, soma2 = 0, bordas = 0, contorno = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    if (mask[p]) {
      if ((x > 0 && !mask[p - 1]) || (x + 1 < W && !mask[p + 1]) ||
          (y > 0 && !mask[p - W]) || (y + 1 < H && !mask[p + W])) contorno++;
      continue;
    }
    const g = cinza(data, p * 4); n++; soma += g; soma2 += g * g;
    if (x > 0 && x + 1 < W && y > 0 && y + 1 < H) {
      const gx = cinza(data, (p + 1) * 4) - cinza(data, (p - 1) * 4);
      const gy = cinza(data, (p + W) * 4) - cinza(data, (p - W) * 4);
      if (Math.hypot(gx, gy) > 24) {
        bordas++;
        hist[Math.floor(((Math.atan2(gy, gx) + Math.PI) /
          (2 * Math.PI)) * 12) % 12]++;
      }
    }
  }
  if (!n) return { estado: 'NAO-MEDIDO', motivo: 'sem-contexto-fora-da-mascara',
    contextoPixels: 0, anguloDominante: null, confianca: 'baixa',
    contornoAmostras: contorno };
  const media = soma / n;
  const variancia = Math.max(0, soma2 / n - media * media);
  const regularidade = bordas
    ? hist.reduce((a, v) => a + v * v, 0) / (bordas * bordas) : 0;
  return { estado: 'medido', contextoPixels: n,
    media: +media.toFixed(2), variancia: +variancia.toFixed(2),
    bordaRazao: +(bordas / n).toFixed(4), direcaoHistograma: hist,
    anguloDominante: bordas
      ? +(hist.indexOf(Math.max(...hist)) * Math.PI / 6 - Math.PI).toFixed(4)
      : null,
    reticulas: { candidata: variancia > 700 && bordas / n < 0.22,
      regularidade: +regularidade.toFixed(4) },
    contornoAmostras: contorno,
    confianca: n >= 400 && contorno >= 8 ? 'alta'
      : n >= 80 && contorno >= 3 ? 'media' : 'baixa',
    limiares: 'heuristicos-nao-medidos-campo' };
}

// Continuidade so na borda da mascara: o salto de cor atraves da
// borda depois nao pode piorar alem da tolerancia vs antes (a
// metrica do patch v4 comparava dentro/fora direto e reprovava ate
// arte inalterada com linha cruzando a mascara). Sem amostra de
// borda: NAO-MEDIDO, score null.
export function qcContinuidade(antes, depois, mask, W, H) {
  if (!valido(antes, W, H, mask) || !depois || depois.length < W * H * 4)
    return { estado: 'NAO-MEDIDO', score: null, amostras: 0 };
  let total = 0, parecidos = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (!mask[p]) continue;
    const viz = [];
    if (x > 0 && !mask[p - 1]) viz.push(p - 1);
    if (x + 1 < W && !mask[p + 1]) viz.push(p + 1);
    if (y > 0 && !mask[p - W]) viz.push(p - W);
    if (y + 1 < H && !mask[p + W]) viz.push(p + W);
    if (!viz.length) continue;
    const a = cinza(depois, p * 4), a0 = cinza(antes, p * 4);
    for (const q of viz) { total++;
      const b = cinza(antes, q * 4);
      if (Math.abs(a - b) <= Math.abs(a0 - b) + 55) parecidos++; }
  }
  if (!total) return { estado: 'NAO-MEDIDO', score: null, amostras: 0 };
  return { estado: 'medido', score: +(parecidos / total).toFixed(4),
    amostras: total, limiar: 'evidencia-nao-autoriza-sozinha' };
}

// Contrato do provider generativo futuro: proposta que mexe fora
// da mascara e rejeitada antes de qualquer pixel entrar.
export function contratoProvider(antes, gerado, mask, W, H) {
  if (!valido(antes, W, H, mask) || !gerado || gerado.length !== W * H * 4)
    return { ok: false, motivo: 'dimensao-ou-pixels-invalidos',
      foraMascaraAlterados: null };
  let fora = 0;
  for (let p = 0; p < W * H; p++) {
    if (mask[p]) continue;
    const i = p * 4;
    if (antes[i] !== gerado[i] || antes[i + 1] !== gerado[i + 1] ||
        antes[i + 2] !== gerado[i + 2] || antes[i + 3] !== gerado[i + 3]) fora++;
  }
  return fora ? { ok: false, motivo: 'provider-alterou-fora-da-mascara',
      foraMascaraAlterados: fora }
    : { ok: true, motivo: 'provider-respeitou-mascara',
      foraMascaraAlterados: 0 };
}

// Dupla protecao: copia do original, so dentro da mascara muda.
export function aplicarMascarado(original, gerado, mask) {
  if (!original || !gerado || gerado.length !== original.length || !mask)
    return null;
  const out = new Uint8ClampedArray(original);
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const i = p * 4;
    out[i] = gerado[i]; out[i + 1] = gerado[i + 1];
    out[i + 2] = gerado[i + 2]; out[i + 3] = gerado[i + 3];
  }
  return out;
}

// 512 e capacidade da fila, nunca simultaneidade: 1 por vez,
// frio 6 / morno 3 / quente 1 chamadas por rodada, resto pendente.
export function orcamentoTermico({ fila = 0, calor = 'frio',
    maxChamadas = 6 } = {}) {
  const modo = ['frio', 'morno', 'quente'].includes(calor) ? calor : 'frio';
  const teto = modo === 'quente' ? 1 : modo === 'morno' ? 3 : 6;
  const total = Math.max(0, Math.floor(fila) || 0);
  const naFila = Math.min(total, 512);
  const chamadas = Math.min(naFila, teto,
    Math.max(0, Math.floor(maxChamadas) || 0));
  return { fila: naFila, overflow: total - naFila, concorrencia: 1,
    chamadas, pendentes: naFila - chamadas, calor: modo };
}

// Checkpoint so identidade/estado, com escopo obrigatorio (sem ele
// id de um livro pula regiao de outro). Pixels nao persistem, entao
// confirmado nao dispensa refazer o render: refazerRender sempre.
export function checkpointReconstrucao({ escopo = '', jobs = [],
    evidencias = [] } = {}) {
  if (!String(escopo).trim())
    return { estado: 'bloqueado-sem-escopo', confirmados: [],
      pendentes: jobs.map(j => j?.id).filter(Boolean),
      pixelsPersistidos: false, refazerRender: true };
  const okIds = new Set(evidencias
    .filter(e => e?.status === 'validated').map(e => e.id));
  const ids = jobs.map(j => j?.id).filter(Boolean);
  return { estado: 'medido', escopo: String(escopo),
    confirmados: ids.filter(id => okIds.has(id)),
    pendentes: ids.filter(id => !okIds.has(id)),
    pixelsPersistidos: false, refazerRender: true };
}
