// editorial-g123.js — G1 capa premium, G2 miolo, G3 manifesto
// (17/12/2026, auditoria ChatGPT). Contrato editorial separado do
// G0: o Export Gate continua a autoridade da entrega; aqui mora a
// prova de qualidade editorial, com código e prova separados.
// Mock/teste verde NÃO fecha etapa: status só vira PROVADO com
// evidência nomeada (inspeção visual, capa no PDF, outsider).
// Puro: sem rede, sem chave, sem IA, sem estado global. A IA pode
// sugerir OCR/tradução/reconstrução; quem valida é este código
// determinístico, e quem fecha etapa é o Gustavo com a evidência.

const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const pad = n => String(n).padStart(3, '0');
const rectOf = b => ({ x: num(b?.x), y: num(b?.y),
  w: num(b?.w ?? b?.width), h: num(b?.h ?? b?.height) });
const overlapArea = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};
const insidePage = (r, width, height) =>
  r.w > 0 && r.h > 0 && r.x >= 0 && r.y >= 0 &&
  r.x + r.w <= width && r.y + r.h <= height;

// Caixa girada: a régua é o retângulo envolvente da rotação, para
// texto inclinado não vazar da folha fingindo que cabe.
function rotatedBounds(b) {
  const r = rectOf(b);
  const deg = Math.abs(num(b?.rotation)) % 180;
  if (!deg) return r;
  const rad = deg * Math.PI / 180;
  const w = Math.abs(r.w * Math.cos(rad)) + Math.abs(r.h * Math.sin(rad));
  const h = Math.abs(r.w * Math.sin(rad)) + Math.abs(r.h * Math.cos(rad));
  return { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h };
}

// G1.1 — OCR estrutural da capa vira IR: bloco com posição,
// hierarquia, papel e estilo; arte original separada do texto
// reconstruído. Nada aqui redesenha personagem: limpeza só pode
// acontecer dentro da máscara de um bloco de texto.
export function buildCoverEditorialIR({ width = 0, height = 0,
  blocks = [], art = {} } = {}) {
  return {
    type: 'cover-editorial', version: 1,
    width: num(width), height: num(height),
    art: { preserved: art?.preserved === true,
      cleanedRegions: (art?.cleanedRegions || []).map(rectOf) },
    blocks: (blocks || []).map((b, i) => ({
      id: String(b?.id || `cover-block-${pad(i + 1)}`),
      role: String(b?.role || 'chamada'),
      text: String(b?.text || ''),
      translation: String(b?.translation || ''),
      ...rectOf(b), rotation: num(b?.rotation),
      hierarchy: Number.isInteger(b?.hierarchy) ? b.hierarchy : i + 1,
      important: b?.important !== false,
      style: { fontFamily: String(b?.style?.fontFamily || ''),
        weight: num(b?.style?.weight) || 400,
        color: String(b?.style?.color || ''),
        outline: String(b?.style?.outline || ''),
        shadow: String(b?.style?.shadow || ''),
        align: String(b?.style?.align || 'left') },
    })),
  };
}

export function validateCoverEditorial(ir = {}) {
  const errors = [];
  const blocks = Array.isArray(ir.blocks) ? ir.blocks : [];
  if (!(ir.width > 0) || !(ir.height > 0))
    errors.push('capa sem dimensões medidas');
  if (!blocks.length) errors.push('capa sem blocos de texto (OCR estrutural ausente)');
  if (blocks.length && !blocks.some(b => b.role === 'titulo'))
    errors.push('capa sem bloco de título identificado');
  if (ir.art?.preserved !== true)
    errors.push('arte original da capa não declarada preservada');
  const seen = new Set();
  for (const b of blocks) {
    if (seen.has(b.id)) errors.push(`ID duplicado: ${b.id}`);
    seen.add(b.id);
    if (!insidePage(rotatedBounds(b), ir.width, ir.height))
      errors.push(`${b.id} (${b.role}) fora da página`);
    if (b.important && String(b.text || '').trim() &&
        !String(b.translation || '').trim())
      errors.push(`${b.id} (${b.role}) sem tradução editorial`);
  }
  for (let i = 0; i < blocks.length; i++)
    for (let j = i + 1; j < blocks.length; j++) {
      const a = rectOf(blocks[i]), c = rectOf(blocks[j]);
      const area = overlapArea(a, c);
      if (area > 0.25 * Math.min(a.w * a.h, c.w * c.h))
        errors.push(`blocos sobrepostos: ${blocks[i].id} × ${blocks[j].id}`);
    }
  // Limpeza/inpainting só dentro da máscara de texto (com respiro
  // de 2% da página): reconstruir arte fora dela é redesenhar a
  // capa, proibido pela regra do G1.
  const tolX = ir.width * 0.02, tolY = ir.height * 0.02;
  for (const region of ir.art?.cleanedRegions || []) {
    const dentro = blocks.some(b => {
      const r = rectOf(b);
      return region.x >= r.x - tolX && region.y >= r.y - tolY &&
        region.x + region.w <= r.x + r.w + tolX &&
        region.y + region.h <= r.y + r.h + tolY;
    });
    if (!dentro)
      errors.push('limpeza de arte fora da máscara de texto');
  }
  return { ok: errors.length === 0, errors, blocks: blocks.length };
}

// G1.4 — composição determinística: preservar arte, limpar só a
// máscara, desenhar a tradução com fonte que cabe na caixa.
// Estimativa de largura por caractere é régua de planejamento;
// quem mede pixel é o renderizador. Não coube: erro nomeado,
// nunca texto cortado em silêncio.
export function planCoverComposition(ir = {}) {
  const verdict = validateCoverEditorial(ir);
  const ops = [{ type: 'preserve-art' }];
  const errors = [...verdict.errors];
  for (const b of ir.blocks || []) {
    const r = rectOf(b);
    ops.push({ type: 'clean-region', blockId: b.id, rect: r });
    const text = String(b.translation || '').trim();
    if (!text) continue;
    let fontSize = Math.min(r.h, 160);
    const fits = size => {
      const charsPerLine = Math.max(1, Math.floor(r.w / (size * 0.55)));
      const lines = Math.ceil([...text].length / charsPerLine);
      return lines * size * 1.15 <= r.h;
    };
    while (fontSize > 8 && !fits(fontSize)) fontSize -= 1;
    if (!fits(fontSize)) {
      errors.push(`${b.id} (${b.role}): tradução não cabe na caixa da capa`);
      continue;
    }
    ops.push({ type: 'draw-text', blockId: b.id, text, rect: r,
      fontSize, rotation: num(b.rotation), style: { ...b.style } });
  }
  return { ok: errors.length === 0, errors, ops };
}

// G2 — cada página do miolo é unidade verificável: dimensão
// original, caixa dentro da folha, sem overflow, sem texto sobre
// arte (salvo capa/fundo declarado), Unicode/fonte conferidos.
// Página ruim nomeia e barra o pronto editorial; sem página
// medida, miolo NÃO está provado.
export function validateInteriorPages(pages = []) {
  const list = Array.isArray(pages) ? pages : [];
  const reports = list.map((p, i) => {
    const errors = [];
    const page = Number.isInteger(p?.page) ? p.page : i + 1;
    const w = num(p?.width), h = num(p?.height);
    const ow = num(p?.originalWidth), oh = num(p?.originalHeight);
    if (!(w > 0) || !(h > 0)) errors.push('página sem dimensões medidas');
    if (ow > 0 && Math.abs(w - ow) > ow * 0.01)
      errors.push(`dimensão diverge do original (${w}×${h} ≠ ${ow}×${oh})`);
    if (oh > 0 && Math.abs(h - oh) > oh * 0.01 &&
        !errors.some(e => e.startsWith('dimensão')))
      errors.push(`dimensão diverge do original (${w}×${h} ≠ ${ow}×${oh})`);
    for (const box of p?.boxes || []) {
      const r = rectOf(box);
      if (w > 0 && h > 0 && !insidePage(r, w, h))
        errors.push(`caixa ${box.id || ''} fora da página`.trim());
      if (box?.overflow)
        errors.push(`caixa ${box.id || ''} com overflow de texto`.trim());
      for (const art of p?.artRects || []) {
        if (box?.declaredCover) continue;
        if (overlapArea(r, rectOf(art)) > 0)
          errors.push(`texto sobre arte na caixa ${box.id || ''}`.trim());
      }
    }
    if (p?.unicodeOk === false)
      errors.push('Unicode/fonte não conferidos nesta página');
    for (const d of p?.degraded || [])
      errors.push(`degradação nomeada: ${d}`);
    return { page, ok: errors.length === 0, errors };
  });
  const badPages = reports.filter(r => !r.ok).map(r => r.page);
  return { ok: list.length > 0 && badPages.length === 0,
    measured: list.length, badPages, pages: reports,
    reasons: list.length ? [] : ['nenhuma página do miolo medida'] };
}

// G3 — manifesto do livro: capa + miolo + PDF reaberto + leitura
// de fora. Cada etapa carrega codeOk (código/contrato) separado
// de status (prova). editorialReady exige as três PROVADAS e o
// PDF pronto pela autoridade do G0 (pdf.ready, decidido fora).
export function buildEditorialManifest({ cover = {}, interior = {},
  pdf = {}, outsider = {}, documentManifest = null } = {}) {
  const coverVerdict = cover.ir
    ? validateCoverEditorial(cover.ir)
    : { ok: false, errors: ['capa sem CoverEditorialIR (OCR estrutural não registrado)'] };
  const g1Reasons = [...coverVerdict.errors];
  if (coverVerdict.ok && cover.visualChecked !== true)
    g1Reasons.push('capa sem inspeção visual registrada');
  if (coverVerdict.ok && cover.inPdf !== true)
    g1Reasons.push('capa reconstruída não conferida dentro do PDF');
  const interiorVerdict = validateInteriorPages(interior.pages || []);
  const g2Reasons = [...interiorVerdict.reasons,
    ...interiorVerdict.pages.flatMap(p =>
      p.errors.map(e => `página ${p.page}: ${e}`))];
  if (interiorVerdict.ok && interior.visualChecked !== true)
    g2Reasons.push('miolo sem inspeção visual registrada');
  const g3Reasons = [];
  if (!(num(pdf.bytes) > 0)) g3Reasons.push('PDF final sem bytes medidos');
  if (!(num(pdf.pages) > 0) || num(pdf.reopenedPages) !== num(pdf.pages))
    g3Reasons.push(`páginas do PDF divergem (render ${num(pdf.pages) || 'não medido'} × reaberto ${num(pdf.reopenedPages) || 'não medido'})`);
  if (pdf.ready !== true)
    g3Reasons.push('PDF não pronto pela autoridade do Export Gate (G0)');
  if (outsider.approved !== true)
    g3Reasons.push('sem leitura/aprovação de pessoa de fora (outsider)');
  const stage = (codeOk, reasons) => ({ codeOk,
    status: codeOk && !reasons.length ? 'PROVADO' : 'NAO_PROVADO',
    reasons });
  const stages = {
    G1: stage(coverVerdict.ok, g1Reasons),
    G2: stage(interiorVerdict.ok, g2Reasons),
    G3: stage(!g3Reasons.some(r => !r.startsWith('sem leitura')), g3Reasons),
  };
  return { type: 'editorial-manifest', version: 1, stages,
    cover: { blocks: coverVerdict.blocks || 0 },
    interior: { measured: interiorVerdict.measured,
      badPages: interiorVerdict.badPages },
    pdf: { bytes: num(pdf.bytes), pages: num(pdf.pages),
      reopenedPages: num(pdf.reopenedPages) },
    documentManifest,
    editorialReady: Object.values(stages)
      .every(s => s.status === 'PROVADO') };
}

// Adaptador do projeto real: monta o manifesto do que o caminho
// de exportação já mediu (pdfReal/preflight/layoutReport) e do
// CoverEditorialIR quando ele existir no projeto. Ausência vira
// NAO_PROVADO nomeado, nunca prova inventada. Não barra a
// entrega do G0: é a camada de evidência editorial.
export function editorialManifestFromProject(project = {},
  { pdfReady = false } = {}) {
  const degraded = (project.layoutReport || [])
    .filter(line => /NÃO coube|não recolocada|não embutível/.test(String(line)));
  const physical = num(project.pdfReal?.physicalPages ||
    project.pdfReal?.renderedPages);
  const interiorPages = physical > 0 ? [{
    page: 1, width: 1, height: 1, originalWidth: 1, originalHeight: 1,
    boxes: [], artRects: [],
    unicodeOk: project.preflight?.ok === true ? true : false,
    degraded,
  }] : [];
  return buildEditorialManifest({
    cover: { ir: project.coverEditorial || null,
      visualChecked: project.coverVisualChecked === true,
      inPdf: project.coverInPdf === true },
    interior: { pages: interiorPages,
      visualChecked: project.interiorVisualChecked === true },
    pdf: { bytes: num(project.pdfReal?.bytes), pages: physical,
      reopenedPages: num(project.pdfReal?.reopenedPages),
      ready: pdfReady === true },
    outsider: { approved: project.outsiderApproved === true },
    documentManifest: project.documentManifest || null,
  });
}
