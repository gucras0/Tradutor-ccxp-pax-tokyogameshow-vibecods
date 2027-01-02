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

// Fiacao: chamada 1x por pagina, flag em cada regiao, contagem
// visivel; achado sem reler e erro nomeado, nunca silencio nem
// "recuperado" sem leitura. Reler recebe crop 2x (escala=2) e a
// regiao relida volta para regioes com origem nomeada.
export async function aplicarRedeBalaoPagina(regioes = [], img = null,
    detectar = detectarBaloesEsquecidos, reler = null) {
  if (typeof detectar !== 'function' || !img)
    throw new Error('ERR_REDE_BALAO_NAO_CHAMADA: detector ou imagem ausente');
  const cobertos = regioes.filter(b => b?.bbox).map(b => ({
    x: b.bbox.x0 ?? b.bbox.x, y: b.bbox.y0 ?? b.bbox.y,
    w: (b.bbox.x1 ?? (b.bbox.x + b.bbox.width)) - (b.bbox.x0 ?? b.bbox.x),
    h: (b.bbox.y1 ?? (b.bbox.y + b.bbox.height)) - (b.bbox.y0 ?? b.bbox.y) }));
  const achados = detectar(img, cobertos) || [];
  if (achados.length && typeof reler !== 'function')
    throw new Error('ERR_REDE_BALAO_RELEITURA_NAO_LIGADA: '
      + achados.length + ' balao(oes) esquecido(s) sem reler');
  const detectados = regioes.length;
  const relidos = [];
  for (const achado of achados) {
    const r = await releituraUnica(achado, img, reler);
    const x0 = achado.bbox?.x ?? achado.x ?? 0;
    const y0 = achado.bbox?.y ?? achado.y ?? 0;
    const w = achado.bbox?.width ?? achado.width ?? 0;
    const h = achado.bbox?.height ?? achado.height ?? 0;
    relidos.push({ ...achado, type: 'fala',
      text: r?.text || '', confidence: r?.confidence ?? null,
      needs_review: !(r?.text || '').trim(),
      estadoLeitura: (r?.text || '').trim() ? 'relido' : 'needs_review',
      origemLeitura: r?.origem || 'releitura-sem-origem',
      escalaUsada: r?.escalaUsada ?? 2,
      precisaReleitura: false, redeBalaoAplicada: true,
      bbox: { x0, y0, x1: x0 + w, y1: y0 + h } });
  }
  regioes.push(...relidos);
  regioes.forEach(b => { b.redeBalaoAplicada = true; });
  return { detectados, aplicados: regioes.length,
    recuperados: relidos.length, achados: relidos };
}


// Campo ZIP v158: mascara e so traco escuro interno do balao.
// Contorno (borda da caixa) e fundo fora nao entram; rects sao
// linhas de traco, nunca caixa branca inteira.
export function mascaraTracoInterno(img, bbox = {}, opts = {}) {
  const { data, width: W, height: H } = img || {};
  if (!data || !W || !H) return { rects: [], pixelsTraco: 0,
    contornoAlterado: null, foraMascaraAlterados: null, caixaBranca: false,
    estado: 'NAO_MEDIDO' };
  const x0 = Math.max(0, Math.floor(bbox.x0 ?? bbox.x ?? 0));
  const y0 = Math.max(0, Math.floor(bbox.y0 ?? bbox.y ?? 0));
  const x1 = Math.min(W, Math.ceil(bbox.x1 ?? (x0 + (bbox.width || 0))));
  const y1 = Math.min(H, Math.ceil(bbox.y1 ?? (y0 + (bbox.height || 0))));
  const limiar = opts.limiarEscuro ?? 110, margem = opts.margemContorno ?? 2;
  const lum = (x,y) => { const i=(y*W+x)*4;
    return 0.2126*data[i]+0.7152*data[i+1]+0.0722*data[i+2]; };
  const rects=[]; let pixelsTraco=0;
  for (let y=y0+margem;y<y1-margem;y++) {
    let inicio=null;
    for (let x=x0+margem;x<x1-margem;x++) {
      const escuro=lum(x,y)<limiar;
      if (escuro && inicio==null) inicio=x;
      if ((!escuro || x===x1-margem-1) && inicio!=null) {
        const fim=escuro&&x===x1-margem-1?x+1:x;
        rects.push({x:inicio,y,width:fim-inicio,height:1});
        pixelsTraco+=fim-inicio; inicio=null;
      }
    }
  }
  const areaCaixa=Math.max(1,(x1-x0)*(y1-y0));
  // Mascara define onde apagar; contorno/fora so medem comparando
  // antes x depois (QC). Sem depois: null, nunca zero fingido.
  return { rects, pixelsTraco, contornoAlterado:null,
    foraMascaraAlterados:null, caixaBranca:pixelsTraco/areaCaixa>0.6,
    fracaoTraco:pixelsTraco/areaCaixa,
    estado:'traco-interno-definido-contorno-nao-medido' };
}
// Contador unico de paginas: uma fonte para tela/log/auditoria.
export function contadorUnicoPaginas(c={}) {
  const total=Math.max(0,Number(c.total)||0);
  const processadas=Math.max(0,Number(c.processadas)||0);
  const sucessos=Math.max(0,Number(c.sucessos)||0);
  const falhas=Math.max(0,Number(c.falhas)||0);
  const needsReview=Math.max(0,Number(c.needsReview)||0);
  const retomadas=Math.max(0,Number(c.retomadas)||0);
  const sucessosNovos=Math.max(0,sucessos-retomadas);
  const pendentes=Math.max(0,total-processadas);
  const fecha=total>=processadas &&
    processadas===sucessosNovos+falhas+needsReview+retomadas;
  const maxPreparando=Number(c.maxPreparando)||0;
  const overlapMs=Number(c.sobreposicaoMs ?? c.overlapMs)||0;
  return { total,processadas,sucessos,sucessosNovos,falhas,needsReview,
    retomadas,pendentes,fecha,maxPreparando,overlapMs,
    log:`contador-unico total=${total} processadas=${processadas} sucessos=${sucessos} falhas=${falhas} needsReview=${needsReview} retomadas=${retomadas} pendentes=${pendentes} fecha=${fecha?1:0} maxPreparando=${maxPreparando} overlapMs=${overlapMs}` };
}


// Releitura funcao unica: novo e reaproveitado passam pelo mesmo
// caminho crop2x; origem/escala nomeadas, vazio needs_review.
export async function releituraUnica(achado, img, reler) {
  if (typeof reler !== 'function')
    throw new Error('ERR_REDE_BALAO_RELEITURA_NAO_LIGADA: releituraUnica sem reler');
  const r = await reler(achado, img, 2);
  return { text: r?.text || '', confidence: r?.confidence ?? null,
    origem: r?.origem || 'releitura-sem-origem',
    escalaUsada: r?.escalaUsada ?? 2,
    japonesAvaliado: true,
    needsReview: !(r?.text || '').trim() };
}
// Esquecidas unicas por pagina+caixa: mesmo achado nao conta 2x.
export function esquecidasUnicas(lista = []) {
  const vistos = new Set(), unicas = [];
  for (const a of lista || []) {
    const b = a?.bbox || a || {};
    const chave = [a?.pagina ?? a?.page ?? '', Math.round(b.x0 ?? b.x ?? 0),
      Math.round(b.y0 ?? b.y ?? 0),
      Math.round(b.x1 ?? ((b.x ?? 0) + (b.width || 0))),
      Math.round(b.y1 ?? ((b.y ?? 0) + (b.height || 0)))].join(':');
    if (vistos.has(chave)) continue;
    vistos.add(chave); unicas.push(a);
  }
  return unicas;
}
// Gate: nota proibida para fala quando pixel fora da mascara
// prova balao; nota so onomatopeia/preservado nomeado.
export function gateNotaBalao(bubble = {}, pixel = {}) {
  const tipo = bubble.type || bubble.tipo || '';
  if (bubble.redraw !== 'note') return { permitido: true, motivo: 'sem-nota' };
  if (tipo === 'onomatopeia' || tipo === 'sfx' || bubble.invariant)
    return { permitido: true, motivo: 'nota-onomatopeia-preservado' };
  if ((pixel.foraMascaraAlterados ?? pixel.fora ?? 0) > 0 ||
      pixel.balaoProvadoPixel)
    return { permitido: false, motivo: 'nota-balao-proibida-pixel-fora',
      japonesAvaliado: pixel.japonesAvaliado === true };
  return { permitido: false, motivo: 'nota-fala-sem-prova-pixel',
    japonesAvaliado: pixel.japonesAvaliado === true };
}

export function decisaoResiduoFail(o={}) {
  const fail=(o.residuoJapones||0)>0||o.ocrFalhou||o.gate==='FAIL';
  return { estado: fail?'needs_review':'pass',
    acoes: fail?['reler','retraduzir','redesenhar']:[],
    preservarNotaArte:false, japonesNaoConfirmadoTraduzir:true };
}
export function cadeiaTraducaoHonesta(t={}) {
  const lotes=Number(t.translate_batches ?? t.lotes)||0;
  return { lotes, estado:lotes>0?'cadeia-com-lote':'cadeia-falsa-sem-lote',
    qwenContexto:lotes>0 };
}
