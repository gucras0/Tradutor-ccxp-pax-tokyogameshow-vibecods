// 1.1.145: comparar IAs escolhidas numa amostra curta ANTES de
// traduzir/imprimir o livro todo. Desligado por padrão; estimativa
// + confirmação antes de qualquer chamada; restrito/Missão/Estação
// bloqueia (fallback local/padrão, nada sai). A pessoa escolhe a
// vencedora — placar é transparente, não decide sozinho.
export const isMetaModel = (provider = '', model = '') =>
  /meta|llama/i.test(String(model || '')) ||
  ['together', 'groq', 'sambanova', 'cerebras'].includes(String(provider || '').toLowerCase()) && /llama/i.test(String(model || ''));

// Meta/Muse primeiro (pedido do Gustavo), depois a ordem dada.
export function orderCandidates(candidates = []) {
  return [...candidates].map((c, i) => ({ c, i }))
    .sort((a, b) => (isMetaModel(b.c.provider, b.c.model) - isMetaModel(a.c.provider, a.c.model)) || a.i - b.i)
    .map(x => x.c);
}

export function planComparison({ candidates = [], sampleChars = 0, restricted = false, mission = false, localOnly = false } = {}) {
  const list = orderCandidates(candidates.filter(c => c?.provider && c?.model));
  if (restricted || mission || localOnly)
    return { allowed: false, candidates: list, calls: 0, reason: 'Restrito/Missão/Estação Espacial: comparação por IA bloqueada — nada sai deste aparelho; segue o motor local/padrão.' };
  if (list.length < 2)
    return { allowed: false, candidates: list, calls: 0, reason: 'Comparar pede pelo menos 2 IAs/modelos marcados (outra chave ou outro modelo da mesma chave em Avançado).' };
  if (!sampleChars)
    return { allowed: false, candidates: list, calls: 0, reason: 'Sem amostra legível do livro para comparar; segue o padrão sem gastar.' };
  const tokEach = Math.ceil(sampleChars / 4) * 2 + 600;
  return { allowed: true, candidates: list, calls: list.length,
    tokens: { low: tokEach * list.length, high: Math.ceil(tokEach * 1.6) * list.length },
    estimatePt: `Comparar ${list.length} IA(s) numa amostra de ${sampleChars.toLocaleString('pt-BR')} caracteres (${list.map(c => c.provider + '/' + c.model).join(' · ')}): ${list.length} chamada(s), estimativa ${ (tokEach * list.length).toLocaleString('pt-BR')}–${(Math.ceil(tokEach * 1.6) * list.length).toLocaleString('pt-BR')} tokens no total. É só a amostra — o livro todo traduz depois, uma vez, com a IA que você escolher. Confirmar?` };
}

// Amostra representativa sem gastar o livro: página do meio com
// texto bastante (evita capa/licença), teto de caracteres.
export function sampleFromPages(pages = [], maxChars = 3600) {
  const usable = pages.map((p, i) => ({ page: i + 1, text: String(p || '').trim() }))
    .filter(p => p.text.length >= 400);
  if (!usable.length) return null;
  const mid = usable[Math.floor(usable.length / 2)];
  const text = mid.text.slice(0, maxChars);
  return { page: mid.page, start: mid.page, end: mid.page,
    source: `<!-- página ${mid.page} -->\n${text}`, chars: text.length };
}

const nums = t => (String(t || '').match(/\b\d+(?:[.,]\d+)?(?:d\d+)?\b/gi) || []).map(x => x.toLowerCase());
const structLines = t => String(t || '').split('\n').filter(l => /^\s*(#{1,6}\s|[-*]\s|\||>)/.test(l)).length;

// Placar transparente 0–100: QA local (inglês/glossário/estrutura
// via qaTranslation de quem chama), números preservados, tamanho
// plausível. Não prova qualidade literária — a pessoa lê e escolhe.
export function scoreCandidate({ source = '', translation = '', issues = [] } = {}) {
  const src = String(source || '').replace(/<!--[^>]*-->/g, '');
  const dst = String(translation || '').replace(/<!--[^>]*-->/g, '');
  const issueList = [...issues];
  const english = issueList.filter(i => /inglês|sem traduzir|cópia|identico|idêntico/i.test(i)).length;
  const glossary = issueList.filter(i => /termo|glossário|variante/i.test(i)).length;
  const srcNums = nums(src), dstNums = new Set(nums(dst));
  const numsOk = srcNums.length ? srcNums.filter(n => dstNums.has(n)).length / srcNums.length : 1;
  const ratio = src.length ? dst.length / src.length : 0;
  const sizeOk = ratio >= 0.55 && ratio <= 1.9 ? 1 : Math.max(0, 1 - Math.abs(Math.log2(Math.max(ratio, 0.01))));
  const structSrc = structLines(src), structDst = structLines(dst);
  const structOk = structSrc ? Math.min(1, structDst / structSrc) : 1;
  let score = 100 - Math.min(45, issueList.length * 9) - english * 10 - glossary * 6
    - Math.round((1 - numsOk) * 20) - Math.round((1 - sizeOk) * 15) - Math.round((1 - structOk) * 10);
  if (!dst.trim()) score = 0;
  return { score: Math.max(0, Math.min(100, Math.round(score))),
    issues: issueList, english, glossary,
    numbers: `${srcNums.filter(n => dstNums.has(n)).length}/${srcNums.length}`,
    sizeRatio: Math.round(ratio * 100) / 100,
    structure: `${structDst}/${structSrc}` };
}

export async function runComparison({ candidates = [], sample, glossary = [], targetLanguage = '',
  restricted = false, mission = false, localOnly = false,
  confirmFn = () => false, callCandidate, qaFn = () => ({ issues: [] }), onStage = () => {} } = {}) {
  const plan = planComparison({ candidates, sampleChars: sample?.chars || 0, restricted, mission, localOnly });
  if (!plan.allowed) return { ...plan, results: [] };
  if (!confirmFn(plan.estimatePt)) return { ...plan, allowed: false, cancelled: true, results: [],
    reason: 'Comparação cancelada na estimativa — nada foi gasto; segue o padrão.' };
  const results = await Promise.all(plan.candidates.map(async candidate => {
    const t0 = Date.now();
    try {
      onStage(`Comparando ${candidate.provider}/${candidate.model}…`);
      const translation = await callCandidate(candidate, sample);
      const qa = qaFn({ start: sample.start, end: sample.end, source: sample.source, translation }, glossary, { targetLanguage });
      return { candidate, ok: true, translation: String(translation || ''),
        ms: Date.now() - t0, ...scoreCandidate({ source: sample.source, translation, issues: qa?.issues || [] }) };
    } catch (e) {
      return { candidate, ok: false, translation: '', ms: Date.now() - t0,
        score: 0, issues: [String(e?.message || e)], english: 0, glossary: 0,
        numbers: '0/0', sizeRatio: 0, structure: '0/0' };
    }
  }));
  results.sort((a, b) => b.score - a.score || a.ms - b.ms);
  return { ...plan, results, samplePage: sample.page };
}
