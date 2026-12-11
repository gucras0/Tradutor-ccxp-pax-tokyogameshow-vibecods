// 1.1.146: Motor de IA unificado (leitura -> tradução ->
// rediagramação) + comparador em amostra antes de imprimir.
// Adaptado do patch da assistente sobre o comparador 1.1.145 já
// existente: módulo preguiçoso (fora da abertura KISS), zero fetch
// próprio, nunca inventa modelo/nota/token; restrito/Missão = 0 rede.
import { AI_PROVIDERS } from './providers.js?v=1.1.156';
import { vlmProviderSupport, selectHardVlmPages, matchVlmRegionsToBlocks } from './vlm-layout.js?v=1.1.156';
import { layoutBookPage, comparePageVisual, preflightFromPlan, createDocument, parseMarkdownBlocks } from './layout.js?v=1.1.156';

export const MOTOR_STORAGE_KEY = 'tradutor-motor-ia';
export const MAX_SAMPLE_PAGES = 4; // teto mantido (decisão 10/12)

export function callableProvidersFromKeys(keyEntries = []) {
  return (keyEntries || []).filter(e => {
    const prov = AI_PROVIDERS[String(e?.provider || '').toLowerCase()];
    return !!(prov && prov.api); // Muse api:null é manual, nunca chamada falsa
  });
}

export function capabilitiesForEngine(entry = null) {
  if (!entry?.provider)
    return { provider: '', model: '', callable: false, isLocal: true, readingVision: false, translation: false, layoutVlm: false, reason: 'sem chave' };
  const p = String(entry.provider).toLowerCase();
  const prov = AI_PROVIDERS[p];
  if (!prov?.api)
    return { provider: p, model: entry.model || '', callable: false, isLocal: true, readingVision: false, translation: false, layoutVlm: false, reason: `${prov?.name || p} é manual (sem API automática)` };
  const model = String(entry.model || prov.defaultModel || '').trim();
  const isLocal = !!prov.noKey || /^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(String(entry.endpoint || prov.endpoint || ''));
  const vlm = vlmProviderSupport({ ...entry, model });
  return { provider: p, name: prov.name, model, callable: true, isLocal,
    readingVision: !!vlm.ok, translation: true, layoutVlm: !!vlm.ok, reason: vlm.ok ? '' : vlm.reason };
}

export function resolveEnginePlan({ mode = 'auto', single = null, reading = null,
  translation = null, layout = null, restricted = false, mission = false, localOnly = false } = {}) {
  const lockedLocal = !!(restricted || mission || localOnly);
  const pick = stage => mode === 'single' ? single : mode === 'stages' ? stage : null;
  const resolveStage = (stageName, stageEntry, needsVision = false) => {
    if (mode === 'auto' && !stageEntry)
      return { mode: lockedLocal ? 'local-padrao' : 'auto', provider: '', model: '', usesNetwork: false,
        fallbackReason: lockedLocal ? 'restrito/Missão: só aparelho' : '' };
    const cap = capabilitiesForEngine(stageEntry);
    if (!cap.callable)
      return { mode: 'local-fallback', provider: cap.provider, model: cap.model, usesNetwork: false,
        fallbackReason: cap.reason || `${stageName}: caiu para local` };
    if (lockedLocal && !cap.isLocal)
      return { mode: 'local-bloqueado', provider: cap.provider, model: cap.model, usesNetwork: false, blocked: true,
        fallbackReason: `${stageName}: ${cap.provider} bloqueado em modo restrito/Missão (0 rede)` };
    if (needsVision && !cap.readingVision)
      return { mode: 'local-sem-visao', provider: cap.provider, model: cap.model, usesNetwork: false,
        fallbackReason: `${stageName}: ${cap.provider} (${cap.model}) sem visão — caiu para local` };
    return { mode: needsVision ? 'vlm-ia' : 'ia', provider: cap.provider, model: cap.model,
      usesNetwork: !cap.isLocal, blocked: false, fallbackReason: '' };
  };
  return { mode, lockedLocal,
    reading: resolveStage('Leitura', pick(reading), true),
    translation: resolveStage('Tradução', pick(translation), false),
    layout: resolveStage('Rediagramação', pick(layout), true) };
}

export function selectSamplePages(project = {}, { maxPages = MAX_SAMPLE_PAGES } = {}) {
  const total = Math.max(project.pages?.length || 0, project.layoutPages?.length || 0);
  if (!total) return [];
  const chosen = new Set([1]);
  for (let i = 0; i < total && chosen.size < maxPages; i++) {
    const lp = project.layoutPages?.[i] || {}, txt = String(project.pages?.[i] || '');
    if (lp.tableColumnWidths?.length || /\|.*\|/.test(txt) || /[іїєґІЇЄҐ₴]/.test(txt)) chosen.add(i + 1);
  }
  for (const pNum of selectHardVlmPages(project, { mode: 'hard', maxPages: total })) {
    if (chosen.size >= maxPages) break;
    chosen.add(pNum);
  }
  for (const s of project.scannedPages || []) {
    if (chosen.size >= maxPages) break;
    chosen.add(s);
  }
  return [...chosen].filter(p => p >= 1 && p <= total).sort((a, b) => a - b).slice(0, maxPages);
}

export function estimateComparisonRun({ candidates = [], samplePages = [],
  restricted = false, mission = false, localOnly = false } = {}) {
  const locked = !!(restricted || mission || localOnly);
  const valid = callableProvidersFromKeys(candidates)
    .filter(c => !locked || capabilitiesForEngine(c).isLocal);
  const pages = samplePages.length;
  if (!valid.length || !pages)
    return { allowed: false, candidates: [], calls: 0, tokens: { low: 0, high: 0 },
      reason: locked ? 'Modo restrito/Missão: só comparação local (sem provedores de rede).'
        : 'Escolha pelo menos 1 IA com chave válida e 1 página de amostra.' };
  const totalCalls = valid.reduce((n, c) =>
    n + pages * (1 + (capabilitiesForEngine(c).layoutVlm ? 1 : 0)), 0);
  const tokLow = totalCalls * 600, tokHigh = totalCalls * 2200;
  return { allowed: true, pages, calls: totalCalls, tokens: { low: tokLow, high: tokHigh },
    candidates: valid.map(c => ({ provider: c.provider,
      model: c.model || AI_PROVIDERS[c.provider]?.defaultModel || '' })),
    estimatePt: `Comparar ${valid.length} IA(s) em ${pages} página(s) de amostra (${samplePages.join(', ')}): até ${totalCalls} chamada(s), ~${tokLow.toLocaleString('pt-BR')}–${tokHigh.toLocaleString('pt-BR')} tokens no total. Partes já traduzidas pela mesma IA são reutilizadas sem regastar. Confirmar?` };
}

const sampleCacheKey = (cand, pageNum, source) => {
  let h = 5381; const s = String(source || '').slice(0, 800);
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `${cand.provider}|${cand.model || ''}|p${pageNum}|${h.toString(36)}`;
};

export async function compareEnginesOnSample({ project = {}, candidates = [], samplePages = null,
  translatePageFn, readPageFn = null, layoutVlmFn = null, qaFn = null, pixelInspectFn = null,
  cache = new Map(), signal = null, restricted = false, mission = false, localOnly = false,
  onProgress = () => {} } = {}) {
  const pages = samplePages?.length ? samplePages : selectSamplePages(project);
  const locked = !!(restricted || mission || localOnly);
  const pool = callableProvidersFromKeys(candidates)
    .filter(c => !locked || capabilitiesForEngine(c).isLocal);
  if (!pool.length || !pages.length) return { pages, results: [], blocked: locked };
  const measure = (t, s) => String(t).length * s * 0.5;
  const results = [];
  for (let ci = 0; ci < pool.length; ci++) {
    if (signal?.aborted) break;
    const cand = pool[ci], cap = capabilitiesForEngine(cand), t0 = performance.now();
    let calls = 0, fromCacheCount = 0, promptTokens = 0, outputTokens = 0, totalTokens = 0, hasUsage = false;
    let charsRead = 0, illegibleCount = 0, qaOkCount = 0, issuesCount = 0;
    let englishResidueCount = 0, untranslatedCount = 0;
    let boxedMatched = 0, collisions = 0, overflowLines = 0, blankPixelPages = 0;
    const previewParts = [], builtPages = [];
    let readMode = 'local-texto';
    onProgress({ candidateIndex: ci + 1, totalCandidates: pool.length, provider: cap.provider, model: cap.model });
    for (const pNum of pages) {
      if (signal?.aborted) break;
      let pageSource = String(project.pages?.[pNum - 1] || '');
      if (readPageFn && cap.readingVision && !locked) {
        try { const r = await readPageFn(pNum, cand, { signal });
          if (r?.text) { pageSource = r.text; readMode = 'vlm-ia'; calls++; } }
        catch { readMode = 'local-fallback'; }
      } else if (!cap.readingVision) readMode = 'local-sem-visao';
      charsRead += pageSource.replace(/<!--[^>]*-->/g, '').trim().length;
      illegibleCount += (pageSource.match(/\[ileg[ií]vel\]|\[illegible\]/gi) || []).length;
      const existingPart = (project.parts || []).find(pt =>
        pt.start <= pNum && pt.end >= pNum && pt.translation &&
        pt.provider === cap.provider && (!pt.model || pt.model === cap.model));
      const ck = sampleCacheKey(cap, pNum, pageSource);
      let translated = '';
      if (existingPart?.translation) { translated = existingPart.translation; fromCacheCount++; }
      else if (!locked && cache.has(ck)) { translated = cache.get(ck).translation; fromCacheCount++; }
      else if (typeof translatePageFn === 'function') {
        const out = await translatePageFn({ pageNumber: pNum,
          source: `<!-- página ${pNum} -->\n${pageSource.replace(/<!--\s*página\s+\d+\s*-->/gi, '').trim()}`,
          targetLanguage: project.targetLanguage || 'português brasileiro',
          glossary: project.glossary || [] }, cand, { signal });
        calls++;
        translated = String(out?.text || out || '');
        if (!locked && translated) cache.set(ck, { translation: translated });
        if (out?.usage) { hasUsage = true;
          promptTokens += Number(out.usage.promptTokens || out.usage.prompt_tokens || 0);
          outputTokens += Number(out.usage.outputTokens || out.usage.output_tokens || 0);
          totalTokens += Number(out.usage.totalTokens || out.usage.total_tokens || 0); }
      }
      if (!translated.includes(`<!-- página ${pNum} -->`))
        translated = `<!-- página ${pNum} -->\n` + translated;
      if (previewParts.length < 2)
        previewParts.push(`Pág. ${pNum}: ${translated.replace(/<!--[^>]*-->/g, '').trim().slice(0, 180)}`);
      if (typeof qaFn === 'function') {
        const qa = qaFn({ start: pNum, end: pNum, source: pageSource, translation: translated },
          project.glossary || [], { targetLanguage: project.targetLanguage || 'português brasileiro' });
        if (qa?.ok) qaOkCount++;
        const iss = qa?.issues || [];
        issuesCount += iss.length;
        englishResidueCount += iss.filter(i => /resíduo em inglês/i.test(i)).length;
        untranslatedCount += iss.filter(i => /idêntico ao original|sem traduzir/i.test(i)).length;
      }
      const lp = project.layoutPages?.[pNum - 1] || {};
      let blocks = parseMarkdownBlocks(translated.replace(/<!--[^>]*-->/g, ''));
      if (layoutVlmFn && cap.layoutVlm && !locked) {
        try { const vRes = await layoutVlmFn(pNum, cand, { signal });
          if (vRes?.regions?.length) {
            const matched = matchVlmRegionsToBlocks(blocks, vRes.regions);
            blocks = matched.blocks; boxedMatched += matched.stats.matched; } }
        catch { /* fallback fluxo normal declarado no modo */ }
      }
      const pgObj = { width: lp.width || 595, height: lp.height || 842,
        columns: lp.columns || 2, number: pNum, language: project.targetLanguage || '',
        blocks, images: [], boxes: [] };
      const lay = layoutBookPage(pgObj, measure, { profile: 'digital' });
      collisions += comparePageVisual(pgObj, lay, 0).collisions || 0;
      overflowLines += lay.overflowLines || 0;
      builtPages.push(pgObj);
    }
    const doc = createDocument({ kind: 'livro', title: project.pdfName || 'Amostra', pages: builtPages });
    const preflight = preflightFromPlan(doc, {
      plan: builtPages.map((pg, idx) => ({ page: pg, index: idx, physicalIndex: idx, kind: 'original',
        layout: layoutBookPage(pg, measure, { profile: 'digital' }) })),
      continuations: 0, blankPages: 0,
      print: { minFontSize: 8.5, reflow: true, mirroredMargins: false, pureBlack: false,
        profile: 'digital', bleedMm: 0, cropMarks: false } }, { profile: 'digital' });
    if (typeof pixelInspectFn === 'function') {
      const px = await pixelInspectFn(doc, cand, { signal }).catch(() => null);
      blankPixelPages = px?.blankPages?.length || 0;
    }
    results.push({ provider: cap.provider, name: cap.name, model: cap.model,
      aborted: !!signal?.aborted,
      leitura: { mode: readMode, charsRead, illegibleCount },
      traducao: { pagesTested: builtPages.length, qaOkCount, issuesCount,
        englishResidueCount, untranslatedCount, preview: previewParts.join('\n') },
      diagramacao: { mode: cap.layoutVlm && !locked ? 'vlm-ou-fluxo' : 'fluxo-local',
        boxedMatched, collisions, overflowLines, blankPixelPages,
        preflightErrors: preflight.summary.errors, preflightWarnings: preflight.summary.warnings },
      custo: { wallMs: Math.round(performance.now() - t0), calls, fromCacheCount,
        tokens: hasUsage ? { promptTokens, outputTokens, totalTokens } : null } });
  }
  return { pages, results, blocked: false };
}

export function saveWinningEngineChoice(storage, choice, { mission = false } = {}) {
  if (!storage || mission) return false; // nunca grava em Missão; nunca salva chave
  const clean = e => e?.provider ? { provider: String(e.provider), model: String(e.model || '') } : null;
  const payload = { mode: ['auto', 'single', 'stages'].includes(choice?.mode) ? choice.mode : 'auto',
    single: clean(choice?.single), reading: clean(choice?.reading),
    translation: clean(choice?.translation), layout: clean(choice?.layout),
    updatedAt: new Date().toISOString() };
  try { storage.setItem(MOTOR_STORAGE_KEY, JSON.stringify(payload)); return true; }
  catch { return false; }
}

export function loadWinningEngineChoice(storage) {
  try { const raw = storage?.getItem?.(MOTOR_STORAGE_KEY);
    const obj = raw ? JSON.parse(raw) : null;
    return obj && typeof obj === 'object' ? obj : null; }
  catch { return null; }
}

export function mountMotorIaUi(adv, { isMission = () => false, isRestricted = () => false,
  getKeyEntries = () => [], getProject = () => null, onSelectChoice = () => {},
  onRunCompare = null, storage = globalThis.localStorage, doc = globalThis.document } = {}) {
  if (!adv || !doc || doc.getElementById('motor-ia-bloco')) return null;
  const wrap = doc.createElement('details'); wrap.id = 'motor-ia-bloco';
  const sum = doc.createElement('summary');
  sum.textContent = 'Motor de IA avançado (escolher por etapa e comparar IAs)';
  wrap.append(sum);
  const modeSel = doc.createElement('select'); modeSel.id = 'motor-ia-modo';
  [['auto', 'Automático (padrão KISS)'], ['single', 'Uma IA para tudo'],
   ['stages', 'Por etapa (Leitura / Tradução / Rediagramação)']]
    .forEach(([v, lbl]) => { const o = doc.createElement('option');
      o.value = v; o.textContent = lbl; modeSel.append(o); });
  const stageBox = doc.createElement('div'); stageBox.hidden = true;
  const mkSel = id => { const s = doc.createElement('select'); s.id = id; return s; };
  const sRead = mkSel('motor-leitura'), sTrans = mkSel('motor-traducao'), sLay = mkSel('motor-diagramacao');
  const noteCap = doc.createElement('p'); noteCap.className = 'nota';
  stageBox.append(sRead, sTrans, sLay, noteCap);
  const cmpBtn = doc.createElement('button');
  cmpBtn.type = 'button'; cmpBtn.className = 'mini'; cmpBtn.id = 'motor-comparar-btn';
  cmpBtn.textContent = 'Comparar IAs na amostra antes de imprimir';
  const cmpArea = doc.createElement('div'); cmpArea.id = 'motor-comparar-placar';
  const saved = loadWinningEngineChoice(storage);
  if (saved?.mode) modeSel.value = saved.mode;
  const parseVal = v => { if (!v) return null;
    const [p, ...m] = v.split('|'); return { provider: p, model: m.join('|') }; };
  const paintOptions = () => {
    const entries = callableProvidersFromKeys(getKeyEntries());
    const locked = isMission() || isRestricted();
    const fill = (sel, label, needVision, savedEntry) => {
      const prev = sel.value || (savedEntry ? `${savedEntry.provider}|${savedEntry.model}` : '');
      sel.textContent = '';
      const def = doc.createElement('option'); def.value = '';
      def.textContent = `${label}: Automático / local`; sel.append(def);
      for (const e of entries) {
        const cap = capabilitiesForEngine(e);
        if (locked && !cap.isLocal) continue;
        const o = doc.createElement('option');
        o.value = `${cap.provider}|${cap.model}`;
        o.textContent = `${cap.name} (${cap.model})${needVision && !cap.readingVision ? ' [sem visão -> local]' : ''}`;
        sel.append(o);
      }
      if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
    };
    fill(sRead, 'Leitura', true, saved?.reading);
    fill(sTrans, 'Tradução', false, saved?.translation || saved?.single);
    fill(sLay, 'Rediagramação VLM', true, saved?.layout);
    stageBox.hidden = modeSel.value === 'auto';
    sRead.hidden = modeSel.value === 'single';
    sLay.hidden = modeSel.value === 'single';
    const plan = resolveEnginePlan({ mode: modeSel.value, single: parseVal(sTrans.value),
      reading: parseVal(sRead.value), translation: parseVal(sTrans.value),
      layout: parseVal(sLay.value), restricted: isRestricted(),
      mission: isMission(), localOnly: isRestricted() });
    noteCap.textContent = [plan.reading.fallbackReason, plan.translation.fallbackReason,
      plan.layout.fallbackReason].filter(Boolean).join(' · ');
    return plan;
  };
  const persistNow = () => {
    const choice = { mode: modeSel.value,
      single: modeSel.value === 'single' ? parseVal(sTrans.value) : null,
      reading: parseVal(sRead.value), translation: parseVal(sTrans.value),
      layout: parseVal(sLay.value) };
    saveWinningEngineChoice(storage, choice, { mission: isMission() });
    onSelectChoice(choice, paintOptions());
  };
  [modeSel, sRead, sTrans, sLay].forEach(el => el.addEventListener('change', persistNow));
  cmpBtn.addEventListener('click', async () => {
    if (typeof onRunCompare !== 'function') return;
    cmpBtn.disabled = true; cmpArea.textContent = 'Preparando amostra…';
    try {
      const out = await onRunCompare(callableProvidersFromKeys(getKeyEntries()), getProject());
      cmpArea.textContent = '';
      if (!out?.results?.length) { cmpArea.textContent = out?.reason || 'Nenhuma IA executada.'; return; }
      for (const r of out.results) {
        const card = doc.createElement('div'); card.className = 'bolha';
        const title = doc.createElement('p'); title.className = 'quem';
        title.textContent = `${r.name} (${r.model})`;
        const stats = doc.createElement('p'); stats.className = 'nota';
        const tokTxt = r.custo.tokens ? `${r.custo.tokens.totalTokens} tokens` : 'tokens não informados';
        stats.textContent = `Leitura: ${r.leitura.mode} (${r.leitura.charsRead} chars) · QA: ${r.traducao.qaOkCount}/${r.traducao.pagesTested} ok, inglês=${r.traducao.englishResidueCount}, cópia=${r.traducao.untranslatedCount} · Diagramação: caixas=${r.diagramacao.boxedMatched}, colisões=${r.diagramacao.collisions}, branco=${r.diagramacao.blankPixelPages} · ${r.custo.wallMs}ms · ${tokTxt} (cache=${r.custo.fromCacheCount})`;
        const prev = doc.createElement('p'); prev.className = 'nota';
        prev.textContent = r.traducao.preview;
        const winBtn = doc.createElement('button');
        winBtn.type = 'button'; winBtn.className = 'mini'; winBtn.textContent = 'Usar esta IA';
        winBtn.addEventListener('click', () => {
          modeSel.value = 'single'; sTrans.value = `${r.provider}|${r.model}`;
          persistNow(); winBtn.textContent = '✓ Escolhida (pronto preservado)'; });
        card.append(title, stats, prev, winBtn); cmpArea.append(card);
      }
    } finally { cmpBtn.disabled = false; }
  });
  wrap.append(modeSel, stageBox, cmpBtn, cmpArea);
  adv.append(wrap); paintOptions();
  return { wrap, refresh: paintOptions };
}
