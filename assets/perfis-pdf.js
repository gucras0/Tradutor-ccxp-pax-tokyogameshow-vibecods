// 1.1.148: Passo 5 Congresso — Perfis nomeados + JSON avançado opcional
// com whitelist fechada. Módulo preguiçoso: não entra na abertura KISS.
// Sem chave de API salva; Modo Missão nunca grava em disco.
// Adaptado do patch da assistente: grafica/booklet separados, sem
// chamar de "1:1 Fiel" o que não embute arte (ticket #31).
import { PDF_PROFILES, normalizePrintOptions } from './layout.js?v=1.2.126';

export const PDF_PROFILE_STORAGE_KEY = 'tradutor-pdf-perfil';

export const NAMED_PDF_PROFILES = Object.freeze({
  auto: { label: 'Automático (padrão KISS)', options: {} },
  digital: { label: PDF_PROFILES.digital.label, options: { profile: 'digital' } },
  caseira: { label: PDF_PROFILES.caseira.label, options: { profile: 'caseira' } },
  grafica: { label: PDF_PROFILES.grafica.label, options: { profile: 'grafica' } },
  booklet: { label: PDF_PROFILES.booklet.label, options: { profile: 'booklet' } },
  'juramentada-tp': {
    label: 'Minuta / Conferência TPIC (Lei nº 14.195/2021 — sem fé pública automática)',
    options: { profile: 'caseira', swornPageNumbers: true, pureBlack: true },
    notice: 'Fé pública é ato pessoal do tradutor juramentado (Lei nº 14.195/2021). Marque também "Juramentada (termo exato)" para o laudo completo.'
  }
});

export const ALLOWED_PDF_JSON_KEYS = Object.freeze([
  'profile', 'minFontSize', 'reflow', 'mirroredMargins',
  'spineGutter', 'bleedMm', 'cropMarks', 'pureBlack', 'columns', 'headerText'
]);

const clamp = (v, lo, hi, fallback) => Number.isFinite(Number(v))
  ? Math.min(hi, Math.max(lo, Number(v))) : fallback;

export function parsePdfJsonConfig(rawText = '') {
  const txt = String(rawText || '').trim();
  if (!txt) return { ok: true, options: {}, ignoredKeys: [], error: '' };
  let parsed;
  try { parsed = JSON.parse(txt); } catch {
    return { ok: false, options: {}, ignoredKeys: [], error: 'JSON inválido: mantendo o perfil selecionado.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, options: {}, ignoredKeys: [], error: 'JSON precisa ser um objeto { ... }.' };
  }
  const ignoredKeys = Object.keys(parsed).filter(k => !ALLOWED_PDF_JSON_KEYS.includes(k));
  const out = {};
  if (typeof parsed.profile === 'string' && PDF_PROFILES[parsed.profile.toLowerCase()]) {
    out.profile = parsed.profile.toLowerCase();
  }
  if (parsed.minFontSize != null) out.minFontSize = clamp(parsed.minFontSize, 6, 16, 8.5);
  if (typeof parsed.reflow === 'boolean') out.reflow = parsed.reflow;
  if (typeof parsed.mirroredMargins === 'boolean') out.mirroredMargins = parsed.mirroredMargins;
  if (parsed.spineGutter != null) out.spineGutter = clamp(parsed.spineGutter, 0, 48, 18);
  if (parsed.bleedMm != null) out.bleedMm = clamp(parsed.bleedMm, 0, 10, 0);
  if (typeof parsed.cropMarks === 'boolean') out.cropMarks = parsed.cropMarks;
  if (typeof parsed.pureBlack === 'boolean') out.pureBlack = parsed.pureBlack;
  if (parsed.columns != null) out.columns = Math.round(clamp(parsed.columns, 1, 3, 2));
  if (typeof parsed.headerText === 'string') out.headerText = parsed.headerText.slice(0, 60);
  return { ok: true, options: out, ignoredKeys, error: '' };
}

export function resolvePdfProfileOptions(profileId = 'auto', rawJson = '') {
  const preset = NAMED_PDF_PROFILES[profileId] || NAMED_PDF_PROFILES.auto;
  const jsonRes = parsePdfJsonConfig(rawJson);
  const merged = { ...preset.options, ...(jsonRes.ok ? jsonRes.options : {}) };
  const normalized = normalizePrintOptions(merged);
  // auto sem JSON = {} de verdade: padrão atual intacto, sem forçar
  // pureBlack/margens do normalize por cima do fluxo de sempre.
  const options = profileId === 'auto' && !Object.keys(merged).length ? {}
    : { ...merged, ...normalized, ...(merged.swornPageNumbers ? { swornPageNumbers: true } : {}) };
  return {
    profileId: NAMED_PDF_PROFILES[profileId] ? profileId : 'auto',
    options,
    jsonOk: jsonRes.ok,
    jsonError: jsonRes.error,
    ignoredKeys: jsonRes.ignoredKeys,
    notice: preset.notice || ''
  };
}

export function savePdfProfileConfig(storage, { profileId = 'auto', rawJson = '' } = {}, { mission = false } = {}) {
  if (!storage || mission) return false;
  try {
    storage.setItem(PDF_PROFILE_STORAGE_KEY, JSON.stringify({ profileId, rawJson: String(rawJson || '').slice(0, 2000) }));
    return true;
  } catch { return false; }
}

export function loadPdfProfileConfig(storage, { mission = false } = {}) {
  if (!storage || mission) return { profileId: 'auto', rawJson: '' };
  try {
    const raw = storage.getItem(PDF_PROFILE_STORAGE_KEY);
    const obj = raw ? JSON.parse(raw) : null;
    return {
      profileId: obj?.profileId && NAMED_PDF_PROFILES[obj.profileId] ? obj.profileId : 'auto',
      rawJson: typeof obj?.rawJson === 'string' ? obj.rawJson : ''
    };
  } catch { return { profileId: 'auto', rawJson: '' }; }
}

export function mountPdfProfilesUi(adv, { isMission = () => false, storage = globalThis.localStorage, doc = globalThis.document, onChange = () => {} } = {}) {
  if (!adv || !doc || doc.getElementById('pdf-perfil-bloco')) return null;
  const box = doc.createElement('details'); box.id = 'pdf-perfil-bloco';
  const sum = doc.createElement('summary'); sum.textContent = 'Perfil de PDF e JSON opcional';
  const sel = doc.createElement('select'); sel.id = 'pdf-perfil-select';
  for (const [id, info] of Object.entries(NAMED_PDF_PROFILES)) {
    const o = doc.createElement('option'); o.value = id; o.textContent = info.label; sel.append(o);
  }
  const ta = doc.createElement('textarea'); ta.id = 'pdf-perfil-json'; ta.rows = 3;
  ta.placeholder = 'JSON opcional (ex.: {"minFontSize": 9, "pureBlack": false})';
  const msg = doc.createElement('p'); msg.className = 'nota'; msg.id = 'pdf-perfil-status';
  const saved = loadPdfProfileConfig(storage, { mission: isMission() });
  sel.value = saved.profileId; ta.value = saved.rawJson;
  const apply = () => {
    const res = resolvePdfProfileOptions(sel.value, ta.value);
    const warns = [res.jsonError, res.ignoredKeys.length ? `Chaves ignoradas por segurança: ${res.ignoredKeys.join(', ')}` : '', res.notice].filter(Boolean);
    msg.textContent = warns.join(' · ') || 'Perfil pronto (não altera tradução já feita).';
    savePdfProfileConfig(storage, { profileId: res.profileId, rawJson: ta.value }, { mission: isMission() });
    onChange(res);
    return res;
  };
  sel.addEventListener('change', apply);
  ta.addEventListener('input', apply);
  box.append(sum, sel, ta, msg);
  adv.append(box);
  apply();
  return { box, getOptions: apply };
}

// Grafica honesta (Perplexity parte 4, item 19): dpi efetivo da
// pagina no tamanho fisico; abaixo de 300 avisa, nunca finge.
// Sem pixel ou sem tamanho fisico: nao medido nomeado.
export function dpiEfetivo(pxLargura, larguraMm) {
  const px = Number(pxLargura), mm = Number(larguraMm);
  if (!(px > 0) || !(mm > 0)) return null;
  return px / (mm / 25.4);
}
export function avisoDpiGrafica(pxLargura, larguraMm) {
  const dpi = dpiEfetivo(pxLargura, larguraMm);
  if (dpi == null) return 'AVISO: dpi efetivo nao medido (sem pixel ou tamanho fisico); grafica nao provada.';
  if (dpi >= 300) return null;
  return `AVISO: ${Math.round(dpi)} dpi efetivos, abaixo de 300; original nao sustenta grafica sem upscale provado.`;
}
export function caixaComSangriaMm(wMm, hMm, sangriaMm) {
  const s = Math.max(0, Number(sangriaMm) || 0);
  return { w: Number(wMm) + 2 * s, h: Number(hMm) + 2 * s, sangriaMm: s };
}
