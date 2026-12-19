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
      // Invariante declarado (número, copyright, onomatopeia com
      // asterisco): original preservado, não é falta de tradução
      // e nunca é apagado pela composição (Qwen F2).
      invariant: b?.invariant === true,
      confidence: b?.confidence != null && b?.confidence !== '' && Number.isFinite(Number(b?.confidence))
        ? (Number(b.confidence) > 1 && Number(b.confidence) <= 100
            ? Number(b.confidence) / 100 : Number(b.confidence)) : null,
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
    // Todo bloco com texto precisa de tradução ou declaração de
    // invariante: important:false não autoriza apagar o original
    // sem repor nada no lugar (Qwen F2).
    if (String(b.text || '').trim() && !b.invariant &&
        !String(b.translation || '').trim())
      errors.push(`${b.id} (${b.role}) sem tradução editorial`);
    if (b.important !== false && String(b.text || '').trim() && !b.invariant &&
        (b.confidence == null ||
        (!Number.isFinite(Number(b.confidence)) ||
         Number(b.confidence) < 0.5 || Number(b.confidence) > 1)))
      errors.push(`${b.id} (${b.role}) confiança baixa/inválida: revisão humana antes de compor a capa`);
    if (!String(b.text || '').trim() &&
        !String(b.translation || '').trim())
      errors.push(`${b.id} (${b.role}) bloco sem texto medido`);
    // Tradução sem fonte medida é texto inventado na capa
    // (Qwen E5): invariante preserva o original, não cria texto.
    if (!String(b.text || '').trim() &&
        String(b.translation || '').trim())
      errors.push(`${b.id} (${b.role}) tradução sem texto medido`);
  }
  for (let i = 0; i < blocks.length; i++)
    for (let j = i + 1; j < blocks.length; j++) {
      // Envelope girado também na sobreposição: retângulo cru
      // deixava texto girado sobre texto passar verde (Qwen F3).
      const a = rotatedBounds(blocks[i]), c = rotatedBounds(blocks[j]);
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
      const r = rotatedBounds(b);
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
  if (!verdict.ok) return { ok: false, errors, ops };
  for (const b of ir.blocks || []) {
    const r = rectOf(b);
    if (b.invariant) {
      ops.push({ type: 'preserve-text', blockId: b.id, rect: r });
      continue;
    }
    const text = String(b.translation || '').trim();
    if (!text) continue; // erro já nomeado na validação; sem limpeza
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
    // Limpeza só nasce junto do desenho que coube: clean-region
    // órfã apagava o original sem repor tradução (Qwen F2).
    ops.push({ type: 'clean-region', blockId: b.id, rect: r });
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
export function validateInteriorPages(pages = [],
  { expectedPages = 0 } = {}) {
  const list = Array.isArray(pages) ? pages : [];
  const reports = list.map((p, i) => {
    const errors = [];
    const page = Number.isInteger(p?.page) ? p.page : i + 1;
    const w = num(p?.width), h = num(p?.height);
    const ow = num(p?.originalWidth), oh = num(p?.originalHeight);
    if (!(w > 0) || !(h > 0)) errors.push('página sem dimensões medidas');
    if (!(ow > 0) || !(oh > 0))
      errors.push('dimensões do original não medidas');
    // Página vazia não é página medida: sem caixa com texto nem
    // caracteres medidos, só passa com branco confirmado e
    // registrado (OCR sem achados não prova página em branco).
    const boxes = Array.isArray(p?.boxes) ? p.boxes : [];
    const conteudoMedido = num(p?.chars) > 0 ||
      boxes.some(b => String(b?.text || '').trim());
    // Branco confirmado é registro nomeado {por, quando} (olho
    // canvas ou pessoa), nunca booleano nu (Qwen E5).
    const brancoRegistrado = p?.blankConfirmed &&
      String(p.blankConfirmed.por || '').trim() &&
      String(p.blankConfirmed.quando || '').trim();
    if (!conteudoMedido && !brancoRegistrado)
      errors.push('página sem conteúdo medido (vazia não provada)');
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
    if (p?.unicodeOk !== true)
      errors.push('Unicode/fonte não conferidos nesta página');
    for (const d of p?.degraded || [])
      errors.push(`degradação nomeada: ${d}`);
    return { page, ok: errors.length === 0, errors };
  });
  const badPages = reports.filter(r => !r.ok).map(r => r.page);
  const reasons = list.length ? [] : ['nenhuma página do miolo medida'];
  // Página duplicada não conta duas vezes, e medir uma página de
  // um livro de centenas não prova o miolo inteiro.
  const seen = new Set(), duplicated = new Set();
  for (const r of reports) {
    if (seen.has(r.page)) duplicated.add(r.page);
    seen.add(r.page);
  }
  if (duplicated.size)
    reasons.push(`página medida duplicada: ${[...duplicated].join(', ')}`);
  const expected = num(expectedPages);
  if (expected > 0 && seen.size !== expected)
    reasons.push(`miolo medido ${seen.size} de ${expected} páginas`);
  return { ok: list.length > 0 && badPages.length === 0 &&
      reasons.length === 0,
    measured: seen.size, badPages, pages: reports, reasons };
}

// G3 — manifesto do livro: capa + miolo + PDF reaberto + leitura
// de fora. Cada etapa carrega codeOk (código/contrato) separado
// de status (prova). editorialReady exige as três PROVADAS e o
// PDF pronto pela autoridade do G0 (pdf.ready, decidido fora).
// Prova é registro nomeado {por, quando, fingerprint}, nunca
// booleano nu: flag true sem registro não compra PROVADO, e
// evidência amarrada a outro PDF não prova este (Qwen F6).
// Fingerprint é o do gate (pdfArtifactFingerprint), reusado.
function evidenceReason(value, fingerprint, label) {
  if (value === true || value == null || value === false)
    return `${label} sem registro de evidência (por/quando)`;
  const por = String(value?.por || '').trim();
  const quando = String(value?.quando || '').trim();
  if (!por || !quando)
    return `${label} sem registro de evidência (por/quando)`;
  // Fingerprint ausente nunca prova: sem amarra ao artefato
  // entregue, o registro pode ser de outro PDF (Qwen E3).
  if (!fingerprint)
    return `${label} sem fingerprint do PDF entregue (prova sem amarra)`;
  if (String(value?.fingerprint || '') !== fingerprint)
    return `${label} com fingerprint de outro PDF ` +
      `(${value?.fingerprint || 'ausente'} ≠ ${fingerprint})`;
  return '';
}

export function buildEditorialManifest({ cover = {}, interior = {},
  pdf = {}, outsider = {}, documentManifest = null } = {}) {
  const fingerprint = String(pdf.fingerprint || '');
  const coverVerdict = cover.ir
    ? validateCoverEditorial(cover.ir)
    : { ok: false, errors: ['capa sem CoverEditorialIR (OCR estrutural não registrado)'] };
  const g1Reasons = [...coverVerdict.errors];
  if (coverVerdict.ok) {
    const visual = evidenceReason(cover.visualChecked, fingerprint,
      'capa sem inspeção visual');
    if (visual) g1Reasons.push(visual);
    const inPdf = evidenceReason(cover.inPdf, fingerprint,
      'capa reconstruída não conferida dentro do PDF');
    if (inPdf) g1Reasons.push(inPdf);
  }
  const interiorVerdict = validateInteriorPages(interior.pages || [],
    { expectedPages: interior.expectedPages });
  const g2Reasons = [...interiorVerdict.reasons,
    ...(interior.degraded || []).map(d => `degradação nomeada: ${d}`),
    ...interiorVerdict.pages.flatMap(p =>
      p.errors.map(e => `página ${p.page}: ${e}`))];
  if (interiorVerdict.ok) {
    const visual = evidenceReason(interior.visualChecked, fingerprint,
      'miolo sem inspeção visual');
    if (visual) g2Reasons.push(visual);
  }
  // G3: código (artefato) e prova (outsider) separados por
  // estrutura, nunca por prefixo de texto de razão (Qwen F6).
  const g3CodeReasons = [];
  if (!(num(pdf.bytes) > 0)) g3CodeReasons.push('PDF final sem bytes medidos');
  if (!(num(pdf.pages) > 0) || num(pdf.reopenedPages) !== num(pdf.pages))
    g3CodeReasons.push(`páginas do PDF divergem (render ${num(pdf.pages) || 'não medido'} × reaberto ${num(pdf.reopenedPages) || 'não medido'})`);
  if (pdf.ready !== true)
    g3CodeReasons.push('PDF não pronto pela autoridade do Export Gate (G0)');
  if (!fingerprint)
    g3CodeReasons.push('PDF sem fingerprint do artefato entregue');
  const outsiderReason = evidenceReason(outsider.approved, fingerprint,
    'sem leitura/aprovação de pessoa de fora (outsider)');
  const g3Reasons = [...g3CodeReasons,
    ...(outsiderReason ? [outsiderReason] : [])];
  const stage = (codeOk, reasons) => ({ codeOk,
    status: codeOk && !reasons.length ? 'PROVADO' : 'NAO_PROVADO',
    reasons });
  const stages = {
    G1: stage(coverVerdict.ok, g1Reasons),
    G2: stage(interiorVerdict.ok, g2Reasons),
    G3: stage(g3CodeReasons.length === 0, g3Reasons),
  };
  return { type: 'editorial-manifest', version: 1, stages,
    cover: { blocks: coverVerdict.blocks || 0 },
    interior: { measured: interiorVerdict.measured,
      badPages: interiorVerdict.badPages },
    pdf: { bytes: num(pdf.bytes), pages: num(pdf.pages),
      reopenedPages: num(pdf.reopenedPages),
      fingerprint: fingerprint || null },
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
  // Sem página fabricada: o miolo só entra com páginas reais
  // medidas pelo produtor (project.interiorPages), cobrindo todas
  // as páginas físicas. Ausência é NAO_PROVADO nomeado — uma
  // página 1×1 sem caixas já fez livro de 521 páginas sair com
  // G2 PROVADO (corrigido na v1.1.364).
  const interiorPages = Array.isArray(project.interiorPages)
    ? project.interiorPages : [];
  return buildEditorialManifest({
    cover: { ir: project.coverEditorial || bookCoverEditorialIRFromProject(project),
      visualChecked: project.coverVisualEvidence ??
        project.coverVisualChecked ?? false,
      inPdf: project.coverInPdfEvidence ??
        project.coverInPdf ?? false },
    interior: { pages: interiorPages, expectedPages: physical,
      degraded,
      visualChecked: project.interiorVisualEvidence ??
        project.interiorVisualChecked ?? false },
    pdf: { bytes: num(project.pdfReal?.bytes), pages: physical,
      reopenedPages: num(project.pdfReal?.reopenedPages),
      fingerprint: project.pdfReal?.fingerprint || '',
      ready: pdfReady === true },
    outsider: { approved: project.outsiderEvidence ??
      project.outsiderApproved ?? false },
    documentManifest: project.documentManifest || null,
  });
}

// Capa de livro (não só mangá): blocos medidos da primeira página
// (project.coverBlocks + dimensões) viram o mesmo CoverEditorialIR.
// Sem medição, null nomeado no manifesto — nunca capa inventada.
export function bookCoverEditorialIRFromProject(project = {}) {
  const blocks = project.coverBlocks || project.cover?.blocks;
  const width = num(project.coverWidth || project.cover?.width);
  const height = num(project.coverHeight || project.cover?.height);
  if (!Array.isArray(blocks) || !blocks.length || !width || !height) return null;
  return coverEditorialIRFromOcr({ width, height, blocks,
    artPreserved: project.coverArtPreserved === true }).ir;
}
// Produtor puro da capa (Qwen F4/P1): os balões que o caminho
// real já mediu (visão/OCR: bbox x0/y0/x1/y1, texto, tradução,
// tipo) viram CoverEditorialIR sem OCR novo, sem rede e sem
// renderizador novo. Papel vem da classificação existente — sem
// bloco 'titulo' o veredito barra nomeando, nunca chuta título.
// Eco/sem tradução não vira tradução fingida; onomatopeia e
// invariante preservam o original (asterisco/rodapé no desenho).
// cleanedRegions nasce vazia: produtor não declara limpeza que
// não mediu. Nada aqui declara PROVADO.
const COVER_ROLE = { titulo: 'titulo', legenda: 'chamada',
  fala: 'chamada', manuscrito: 'chamada', onomatopeia: 'efeito',
  chamada: 'chamada', credito: 'credito', subtitulo: 'subtitulo' };
export function coverEditorialIRFromOcr({ width = 0, height = 0,
  bubbles = [], blocks = null, artPreserved = false,
  cleanedRegions = [] } = {}) {
  const source = Array.isArray(blocks) ? blocks : (bubbles || []);
  const measured = source.filter(b => b && (b.bbox || b.w || b.width))
    .map(b => {
      const bb = b.bbox || {};
      const x = num(b.x ?? bb.x0), y = num(b.y ?? bb.y0);
      const w = num(b.w ?? b.width ?? (num(bb.x1) - x));
      const h = num(b.h ?? b.height ?? (num(bb.y1) - y));
      const text = String(b.text || '');
      const rawTranslation = String(b.translation || '');
      const echo = rawTranslation.trim() &&
        rawTranslation.trim() === text.trim();
      const invariant = b.invariant === true ||
        b.type === 'onomatopeia' || b.role === 'efeito';
      return { role: COVER_ROLE[b.role || b.type] || 'chamada',
        text, x, y, w, h, rotation: num(b.rotation),
        confidence: b.confidence ?? null, invariant,
        translation: (b.untranslated || (echo && !invariant))
          ? '' : rawTranslation,
        style: b.style || {} };
    });
  // Hierarquia medida: altura do bloco, maior primeiro (título
  // costuma ser o maior letreiro); empate mantém ordem de leitura.
  const ranked = [...measured].sort((a, b) => b.h - a.h);
  ranked.forEach((b, i) => { b.hierarchy = i + 1; });
  const ir = buildCoverEditorialIR({ width, height,
    art: { preserved: artPreserved === true, cleanedRegions },
    blocks: measured });
  return { ir, verdict: validateCoverEditorial(ir),
    plan: planCoverComposition(ir) };
}

// Produtor puro do miolo (Qwen E1): as medições que a reabertura
// do Export Gate já faz — tamanho físico de cada página reaberta,
// caracteres colocados por página, branco medido pelo olho canvas
// e Unicode conferido — viram project.interiorPages sem medição
// nova e sem página inventada. Limite nomeado: prova dimensão,
// cobertura e conteúdo; overflow/texto-sobre-arte (boxes/artRects)
// ficam para fatia posterior de geometria.
export function interiorPagesFromMeasurements({ sizes = [],
  originalSizes = [], pageChars = [], blankPages = [],
  unicodeOk = false, quando = '' } = {}) {
  const brancos = new Set((blankPages || []).map(Number));
  return (sizes || []).map((size, i) => {
    const original = originalSizes[i] || {};
    const page = { page: i + 1,
      width: num(size?.width), height: num(size?.height),
      originalWidth: num(original.width),
      originalHeight: num(original.height),
      chars: num(pageChars[i]), unicodeOk: unicodeOk === true,
      boxes: [], artRects: [] };
    if (brancos.has(i + 1) && !(page.chars > 0))
      page.blankConfirmed = { por: 'olho-canvas',
        quando: String(quando || 'medido-na-exportacao') };
    return page;
  });
}

// Registrador de evidência nomeada (Qwen E4): a pessoa inspeciona
// e registra {por, quando} amarrado ao fingerprint do PDF que o
// gate entregou. Sem fingerprint, recusa nomeando — prova solta
// não entra. Outsider é registro separado, nunca automático:
// quem chama decide o tipo; aqui só grava com amarra.
const EVIDENCE_FIELDS = { 'capa-visual': 'coverVisualEvidence',
  'capa-pdf': 'coverInPdfEvidence',
  'miolo-visual': 'interiorVisualEvidence',
  outsider: 'outsiderEvidence' };
export function registrarEvidenciaEditorial(project = {}, tipo,
  { por = '', quando = '' } = {}) {
  const field = EVIDENCE_FIELDS[tipo];
  if (!field) throw new Error(`tipo de evidência desconhecido: ${tipo}`);
  const fingerprint = String(project.pdfReal?.fingerprint || '');
  if (!fingerprint)
    throw new Error('sem fingerprint do PDF entregue: exporte e ' +
      'valide o PDF antes de registrar a inspeção');
  const quem = String(por || '').trim();
  if (!quem) throw new Error('evidência sem nome de quem inspecionou');
  project[field] = { por: quem,
    quando: String(quando || new Date().toISOString()),
    fingerprint };
  return project[field];
}
