// 1.1.144: glossário vivo de sessão entre partes simultâneas.
// Oficial sempre manda; conflito resolve pela menor página;
// Missão/restrito/só-local: só RAM, nunca grava em disco.
// Puso/espaço dobram só na chave (Qwen 16/12/2026): oficial com
// apóstrofo reto barra sessão com saltillo, sem reescrever saída.
const normKey = s => String(s || '').normalize('NFC')
  .replace(/[’‘ʼʻʾ`´\uA78B\uA78C]/g, "'")
  .replace(/\s+/g, ' ').trim().toLowerCase();

export function createLiveGlossary(officialGlossary = [],
  { mission = false, restricted = false, localOnly = false } = {}) {
  const persistAllowed = !(mission || restricted || localOnly);
  const official = Array.isArray(officialGlossary) ? officialGlossary : [];
  const officialKeys = new Set(official.map(t => normKey(t?.original)).filter(Boolean));
  const liveMap = new Map();
  const conflicts = [];
  let version = 0;
  const observe = (original = '', translation = '', page = 1) => {
    const orig = String(original || '').trim();
    const trans = String(translation || '').trim();
    const key = normKey(orig);
    if (!key || !trans || orig.length < 2 || orig.length > 80 || trans.length > 100)
      return false;
    if (officialKeys.has(key)) return false;
    const pg = Math.max(1, Number(page) || 1);
    const cur = liveMap.get(key);
    if (!cur) {
      liveMap.set(key, { original: orig, translation: trans, page: pg,
        forbidden: [], source: `sessao-p${pg}` });
      version++;
      return true;
    }
    if (normKey(cur.translation) === normKey(trans)) return false;
    conflicts.push({ original: orig, prev: cur.translation, prevPage: cur.page,
      next: trans, nextPage: pg });
    if (pg < cur.page) {
      liveMap.set(key, { original: orig, translation: trans, page: pg,
        forbidden: [], source: `sessao-p${pg}` });
      version++;
      return true;
    }
    return false;
  };
  // Extração local, 0 chamada de IA: nota explícita [N. do T.: X = Y]
  // e candidato capitalizado preservado igual nos dois lados.
  const observePart = (source = '', translation = '', startPage = 1, candidates = []) => {
    const dst = String(translation || ''), src = String(source || '');
    let added = 0;
    for (const m of dst.matchAll(/\[N\.\s*do\s*T\.:\s*([^:=\]]{2,50}?)\s*(?:=|:)\s*([^\].\n]{2,60}?)(?:\.|\]|;)/gi))
      if (observe(m[1], m[2], startPage)) added++;
    for (const c of candidates || []) {
      const term = String(c?.term || c || '').trim();
      if (term.length >= 3 && /^[A-ZÀ-Þ]/.test(term)
          && src.includes(term) && dst.includes(term)
          && observe(term, term, startPage)) added++;
    }
    return added;
  };
  const mergedGlossary = (base = official) =>
    [...(Array.isArray(base) ? base : official), ...liveMap.values()];
  const snapshot = () => ({ version, persistAllowed, count: liveMap.size,
    entries: [...liveMap.values()].map(e => ({ ...e })),
    conflicts: conflicts.map(c => ({ ...c })) });
  const clear = () => { liveMap.clear(); conflicts.length = 0; version++; };
  return { observe, observePart, mergedGlossary, snapshot, clear, persistAllowed };
}
