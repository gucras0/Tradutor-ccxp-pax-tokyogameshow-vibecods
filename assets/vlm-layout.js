// 1.1.142: Layout por Visão VLM. LIC-297: automatico nas paginas
// dificeis quando ha chave de visao, com estimativa+confirmacao antes
// de enviar/gastar; desmarcar desliga. Restrito/so-local/Missao nunca.
// Gera regiões validadas (0..1000 -> pontos PDF) p/ alimentar block.box
// do encaixe 1.1.138. Sem rede quando desligado/restrito; nunca salva
// imagem no cache. Adaptado do patch Gemini conferido na 1.1.138:
// assertEgressUrl(meta,url) real, chave Gemini em header (não na URL),
// anthropic-dangerous-direct-browser-access igual api.js, Cloudflare
// {accountId} substituído pelo projectId da chave.
import { assertEgressUrl } from './qualidade.js?v=1.1.325';
import { AI_PROVIDERS } from './providers.js?v=1.1.325';

export const VLM_REGION_TYPES = Object.freeze([
  'heading', 'paragraph', 'list', 'table', 'box', 'figure'
]);

const TEXT_TYPES = new Set(['heading', 'paragraph', 'list', 'table', 'box']);

export function vlmProviderSupport(entry = {}) {
  const p = String(entry?.provider || '').toLowerCase();
  const prov = AI_PROVIDERS[p];
  if (!prov || !prov.api) return { ok: false, reason: 'provedor sem API de chamada' };
  const model = String(entry?.model || prov.defaultModel || '').trim();
  if (p === 'gemini') return { ok: true, api: 'gemini', model: model || 'gemini-3.5-flash-lite', provider: p };
  if (p === 'claude') return { ok: true, api: 'anthropic', model: model || 'claude-sonnet-4-5', provider: p };
  if (p === 'chatgpt') {
    const ok = /^gpt-4|^gpt-5|^o[34]/i.test(model);
    return ok ? { ok: true, api: 'openai-compatible', model, provider: p, endpoint: prov.endpoint }
      : { ok: false, reason: `modelo ${model} sem suporte de visão confirmado` };
  }
  if (p === 'openrouter' || p === 'github') {
    const ok = /(gpt-4|gpt-5|claude|gemini|llama-4|vision|vl)/i.test(model);
    return ok ? { ok: true, api: 'openai-compatible', model, provider: p, endpoint: prov.endpoint }
      : { ok: false, reason: `modelo ${model} sem visão confirmada` };
  }
  if (p === 'groq' || p === 'cloudflare') {
    const ok = /(llama-4|llama-3\.2-.*vision|vision)/i.test(model);
    if (!ok) return { ok: false, reason: `modelo ${model} no ${prov.name} é texto puro` };
    let endpoint = entry.endpoint || prov.endpoint;
    if (endpoint?.includes('{accountId}')) {
      if (!entry.projectId) return { ok: false, reason: 'Cloudflare pede o Account ID junto da chave' };
      endpoint = endpoint.replace('{accountId}', encodeURIComponent(entry.projectId));
    }
    return { ok: true, api: 'openai-compatible', model, provider: p, endpoint };
  }
  if (p === 'ollama' && /(vl|vision|llava|gemma3|llama3\.2-vision|qwen2\.5vl)/i.test(model)) {
    return { ok: true, api: 'openai-compatible', model, provider: p, endpoint: entry.endpoint || prov.endpoint };
  }
  return { ok: false, reason: `${prov.name} sem suporte multimodal confirmado aqui` };
}

export function selectHardVlmPages(project = {}, { mode = 'hard', maxPages = 30 } = {}) {
  const total = Math.max(project.pages?.length || 0, project.layoutPages?.length || 0);
  const scanSet = new Set(project.scannedPages || []);
  const chosen = [];
  for (let i = 0; i < total; i++) {
    const pNum = i + 1;
    const lp = project.layoutPages?.[i] || {};
    const hard = scanSet.has(pNum) || (lp.columns || 1) >= 2
      || (lp.boxes?.length || 0) > 0 || !!lp.tableColumnWidths?.length;
    if (mode === 'all' || hard) chosen.push(pNum);
    if (chosen.length >= maxPages) break;
  }
  return chosen;
}

export function planVlmLayout({ pages = [], keyEntry = null, mode = 'hard', restricted = false, mission = false, localOnly = false } = {}) {
  if (restricted || mission || localOnly) {
    return { allowed: false, reason: 'Modo restrito/Missão ativo: VLM bloqueado — nada sai deste aparelho.', pages: [], calls: 0 };
  }
  const sup = vlmProviderSupport(keyEntry);
  if (!sup.ok) {
    return { allowed: false, reason: `Chave atual não serve p/ visão (${sup.reason}).`, pages: [], calls: 0 };
  }
  const count = pages.length;
  const tokLow = count * 900, tokHigh = count * 2200;
  return {
    allowed: count > 0,
    provider: sup.provider,
    model: sup.model,
    mode,
    pages,
    calls: count,
    tokens: { low: tokLow, high: tokHigh },
    estimatePt: `Visão VLM (${sup.provider} · ${sup.model}): vai enviar ${count} página(s) ${mode === 'hard' ? 'difíceis (scan/2+ colunas/tabelas/caixas)' : 'selecionadas'} em imagem reduzida (<=896px) para detectar caixas. Estimativa: ${tokLow.toLocaleString('pt-BR')}–${tokHigh.toLocaleString('pt-BR')} tokens. Nada de texto traduzido ou chave vai salvo fora. Confirmar envio?`
  };
}

export function shouldAutoVlmLayout({ project = {}, keyEntries = [],
  restricted = false, mission = false, localOnly = false } = {}) {
  if (restricted || mission || localOnly || project.restricted
    || project.localOnly) return false;
  if (!selectHardVlmPages(project, { mode: 'hard', maxPages: 30 }).length)
    return false;
  return (keyEntries || []).some(e => e?.provider
    && vlmProviderSupport(e).ok);
}

const boxIou = (a, b) => {
  const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const inter = ix * iy;
  if (!inter) return 0;
  return inter / Math.max(1, a.width * a.height + b.width * b.height - inter);
};

export function validateVlmRegions(rawPayload, pageWidth = 595, pageHeight = 842, { minConfidence = 0.6 } = {}) {
  let obj = rawPayload;
  if (typeof rawPayload === 'string') {
    const cleaned = rawPayload.replace(/^```(?:json)?\s*|\s*```$/gim, '').trim();
    const m = cleaned.match(/\{[\s\S]*\}/);
    try { obj = JSON.parse(m ? m[0] : cleaned); } catch { return { valid: [], rejected: 1, error: 'json_invalido' }; }
  }
  const list = Array.isArray(obj?.regions) ? obj.regions : null;
  if (!list) return { valid: [], rejected: 1, error: 'schema_sem_regions' };
  const valid = [];
  let rejected = 0;
  for (const r of list.slice(0, 60)) {
    const type = String(r?.type || '').toLowerCase();
    const x = Number(r?.x), y = Number(r?.y), w = Number(r?.w), h = Number(r?.h);
    const conf = Number(r?.confidence ?? 0);
    if (!VLM_REGION_TYPES.includes(type) || !Number.isFinite(x) || !Number.isFinite(y)
        || !Number.isFinite(w) || !Number.isFinite(h) || conf < minConfidence) { rejected++; continue; }
    if (x < 0 || y < 0 || w < 30 || h < 12 || x + w > 1005 || y + h > 1005) { rejected++; continue; }
    const rect = {
      type,
      x: (x / 1000) * pageWidth,
      y: (y / 1000) * pageHeight,
      width: (Math.min(1000 - x, w) / 1000) * pageWidth,
      height: (Math.min(1000 - y, h) / 1000) * pageHeight,
      order: Number.isFinite(Number(r?.order)) ? Number(r.order) : valid.length + 1,
      confidence: conf,
      anchor: String(r?.anchor || '').slice(0, 120).trim()
    };
    if (TEXT_TYPES.has(type) && valid.some(v => TEXT_TYPES.has(v.type) && boxIou(v, rect) > 0.45)) {
      rejected++; continue;
    }
    valid.push(rect);
  }
  valid.sort((a, b) => a.order - b.order || a.y - b.y || a.x - b.x);
  return { valid, rejected, error: null };
}

const invariantTokens = t => new Set((String(t || '').match(/\b(?:\d+d\d+|\d+(?:[.,]\d+)?|[A-Z]{2,})\b/g) || []).map(x => x.toLowerCase()));

export function matchVlmRegionsToBlocks(blocks = [], regions = []) {
  const flowIdx = [];
  blocks.forEach((b, idx) => { if (b && b.type !== 'footnote') flowIdx.push(idx); });
  const textRegions = (regions || []).filter(r => TEXT_TYPES.has(r.type));
  const figures = (regions || []).filter(r => r.type === 'figure')
    .map(r => ({ x: r.x, y: r.y, width: r.width, height: r.height }));
  if (!flowIdx.length || !textRegions.length) {
    return { blocks, figures, stats: { matched: 0, figures: figures.length, unmatchedRegions: textRegions.length, unmatchedBlocks: flowIdx.length } };
  }
  const out = blocks.map(b => ({ ...b }));
  const usedBlocks = new Set();
  let matched = 0;
  textRegions.forEach((reg, rPos) => {
    const regRel = textRegions.length > 1 ? rPos / (textRegions.length - 1) : 0;
    const regInv = invariantTokens(reg.anchor);
    let bestIdx = -1, bestScore = -1;
    flowIdx.forEach((bIdx, fPos) => {
      if (usedBlocks.has(bIdx)) return;
      const b = out[bIdx];
      let score = 0;
      if (b.type === reg.type) score += 3;
      else if ((b.type === 'paragraph' || b.type === 'list') && (reg.type === 'paragraph' || reg.type === 'list')) score += 2;
      const bRel = flowIdx.length > 1 ? fPos / (flowIdx.length - 1) : 0;
      score += Math.max(0, 2 - Math.abs(regRel - bRel) * 4);
      if (regInv.size) {
        const bInv = invariantTokens(b.text);
        let hits = 0;
        for (const tok of regInv) if (bInv.has(tok)) hits++;
        score += Math.min(3, hits * 1.5);
      }
      if (score > bestScore) { bestScore = score; bestIdx = bIdx; }
    });
    if (bestIdx >= 0 && bestScore >= 2.2) {
      usedBlocks.add(bestIdx);
      out[bestIdx].box = { x: reg.x, y: reg.y, width: reg.width, height: reg.height };
      matched++;
    }
  });
  return {
    blocks: out, figures,
    stats: { matched, figures: figures.length, unmatchedRegions: textRegions.length - matched, unmatchedBlocks: flowIdx.length - matched }
  };
}

export function buildVlmPrompt() {
  return 'Analyze this page image layout. Return ONLY valid JSON with no markdown: {"regions":[{"type":"heading|paragraph|list|table|box|figure","x":0,"y":0,"w":100,"h":100,"order":1,"confidence":0.95,"anchor":"first 6 original words"}]}. Coordinates x,y,w,h MUST be integers 0..1000 relative to page width and height. Do NOT translate.';
}

export async function detectPageBoxesWithVlm(pageInput = {}, keyEntry = {}, options = {}) {
  const proj = options.project || {};
  if (options.restricted || options.localOnly || options.mission || proj.restricted || proj.localOnly) {
    throw new Error('Modo restrito/Missão: envio de página para VLM bloqueado.');
  }
  const sup = vlmProviderSupport(keyEntry);
  if (!sup.ok) throw new Error(sup.reason);
  const pageNumber = pageInput.pageNumber || 1;
  if (!options.mission && !options.restricted && !options.localOnly && typeof options.cacheGet === 'function' && options.cacheKey) {
    const hit = await options.cacheGet(options.cacheKey).catch(() => null);
    if (hit?.regions?.length) return { ...hit, fromCache: true };
  }
  const base64 = String(pageInput.base64 || '');
  const mimeType = pageInput.mimeType || 'image/jpeg';
  if (!base64) throw new Error(`Página ${pageNumber}: sem imagem reduzida para VLM.`);
  const callFetch = options.fetchImpl || globalThis.fetch;
  if (typeof callFetch !== 'function') throw new Error('fetch indisponível para VLM.');
  const prompt = buildVlmPrompt();
  const key = String(keyEntry.apiKey || '').trim();
  let url = '', headers = { 'Content-Type': 'application/json' }, bodyObj = null;
  if (sup.api === 'gemini') {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(sup.model)}:generateContent`;
    headers = { ...headers, 'x-goog-api-key': key };
    bodyObj = { contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } };
  } else if (sup.api === 'anthropic') {
    url = 'https://api.anthropic.com/v1/messages';
    headers = { ...headers, 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
    bodyObj = { model: sup.model, max_tokens: 1800, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: mimeType, data: base64 } }, { type: 'text', text: prompt }] }] };
  } else {
    url = sup.endpoint;
    if (key) headers.Authorization = `Bearer ${key}`;
    bodyObj = { model: sup.model, temperature: 0, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } }] }] };
  }
  assertEgressUrl({ restricted: !!options.restricted, localOnly: !!options.localOnly }, url);
  const res = await callFetch(url, { method: 'POST', signal: options.signal, headers, body: JSON.stringify(bodyObj) });
  if (!res?.ok) throw new Error(`VLM respondeu HTTP ${res?.status || 0}`);
  const json = await res.json();
  const rawText = sup.api === 'gemini' ? (json?.candidates?.[0]?.content?.parts?.[0]?.text || '')
    : sup.api === 'anthropic' ? (json?.content?.[0]?.text || '')
    : (json?.choices?.[0]?.message?.content || '');
  const parsed = validateVlmRegions(rawText, pageInput.width || 595, pageInput.height || 842);
  const out = { pageNumber, regions: parsed.valid, rejected: parsed.rejected, error: parsed.error, fromCache: false };
  if (!options.mission && !options.restricted && !options.localOnly && typeof options.cacheSet === 'function' && options.cacheKey && parsed.valid.length) {
    await options.cacheSet(options.cacheKey, { pageNumber, regions: parsed.valid, rejected: parsed.rejected }).catch(() => {});
  }
  return out;
}

// Fluxo da tela (basico.js só chama): estima, confirma, renderiza
// página difícil reduzida, cache JSON. Devolve mapa ou {reason}.
export async function collectVlmRegions({ project, book, keyEntries = [], preferredKey = null, rendererFactory, canvasFactory, cacheGet, cacheSet, idbOp, fingerprint = '', confirmFn, restricted = false, mission = false, auto = false, onStage = () => {} }) {
  cacheGet ??= k => idbOp('readonly', s => s.get(k)); cacheSet ??= (k, v) => idbOp('readwrite', s => s.put(v, k));
  const validKeys = keyEntries.filter(e => e.provider && vlmProviderSupport(e).ok);
  const preferred = preferredKey && validKeys.find(e => e.provider === preferredKey.provider);
  const key = preferred ? { ...preferred, model: preferredKey.model || preferred.model } : (validKeys[0] || null);
  const hard = selectHardVlmPages(project, { mode: 'hard', maxPages: 30 });
  const plan = planVlmLayout({ pages: hard, keyEntry: key, mode: 'hard', restricted: restricted || !!project.restricted, mission, localOnly: !!project.localOnly });
  if (!plan.allowed) return { regionsByPage: null, reason: auto ? '' : plan.reason };
  if (!confirmFn(plan.estimatePt)) return { regionsByPage: null, reason: '' };
  onStage('Detectando caixas (Visão VLM)…');
  const renderer = rendererFactory(book, { maxSide: 896 });
  const canvas = canvasFactory ? canvasFactory() : document.createElement('canvas');
  const map = new Map();
  try {
    for (const pNum of hard) {
      const ck = fingerprint ? `vlm:${fingerprint}:p${pNum}` : '';
      let res = ck ? await cacheGet(ck).catch(() => null) : null;
      if (!res?.regions?.length) {
        await renderer.show(pNum, canvas);
        const lp = project.layoutPages?.[pNum - 1] || {};
        res = await detectPageBoxesWithVlm(
          { pageNumber: pNum, base64: canvas.toDataURL('image/jpeg', 0.78).split(',')[1] || '', mimeType: 'image/jpeg', width: lp.width || 595, height: lp.height || 842 },
          key, { project, mission, restricted, localOnly: !!project.localOnly, cacheKey: ck, cacheGet, cacheSet });
      }
      if (res?.regions?.length) map.set(pNum, res.regions);
    }
  } finally { canvas.width = canvas.height = 0; await renderer.close(); }
  return { regionsByPage: map.size ? Object.fromEntries(map) : null, reason: '' };
}

export function mountVlmCheckbox(adv, isMission, $) {
  if (!adv || $('vlm-layout')) return;
  const label = document.createElement('label'); label.className = 'check';
  label.innerHTML = '<input type=checkbox id=vlm-layout checked> Diagramação igual automática (visão detecta caixas/tabelas nas páginas difíceis; estima e confirma antes de usar sua chave)';
  const box = label.firstChild;
  const paint = () => { const r = isMission() || $('ia-labs-restrito')?.checked || $('estacao-espacial')?.checked; box.disabled = !!r; if (r) box.checked = false; };
  adv.append(label); paint(); document.addEventListener('change', paint);
}
