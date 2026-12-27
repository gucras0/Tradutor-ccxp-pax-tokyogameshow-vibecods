// gate.js — gate puro por veredito (14/12/2026, LIC-102), publicado
// e importado pelo fluxo. Uma parte só fecha com veredito ACEITA ou NEUTRA;
// SUSPEITA/REJEITA bloqueia complete e exportação em todo formato.
// Dúvida vira SUSPEITA, nunca pronta. Sem chave, sem rede, sem estado.
// LIC-117: verifyFix falso, parte não avaliada e preflight com erro
// também barram a entrega; diagnóstico é caminho separado e marcado.
// LIC-122 P0: na rota de entrega (enforceExportGate), verifyFix
// ausente barra e pós-PDF (header/preflight/complete/offBox) barra.

const body = t => String(t || '')
  .replace(/<!--[^>]*-->/g, ' ')
  .replace(/<<<\/?(?:FONTE|TRADUCAO)>>>/g, ' ')
  .replace(/\s+/g, ' ').trim();
const norm = t => body(t).toLowerCase();
const hasLetters = t => /\p{L}/u.test(t);

const langKey = v => String(v || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').trim().split(/[^a-z]+/).filter(Boolean)[0] || '';
const LANG_ALIASES = { ingles: 'en', english: 'en', en: 'en', portugues: 'pt', pt: 'pt',
  guarani: 'gn', gn: 'gn', espanhol: 'es', espanol: 'es', spanish: 'es', es: 'es',
  urdu: 'ur', ur: 'ur', pashto: 'ps', pashtu: 'ps', ps: 'ps',
  panjabi: 'pa', punjabi: 'pa', pa: 'pa', sindhi: 'sd', sd: 'sd',
  zh: 'zh', saraiki: 'skr', skr: 'skr', brahui: 'brh', khowar: 'khw', balti: 'bft', shina: 'scl' };
const lang = v => { const k = langKey(v); return LANG_ALIASES[k] || (k.length <= 3 ? k : k.slice(0, 2)); };

const EN_FUNCTION = new Set(('the and with from this that when your you are for not is was were ' +
  'have has will would can could should into over under between through about after before ' +
  'there their they them than then what which while who whom been being does did each other ' +
  'some more most only also just like make made take come came see know get give find tell ' +
  'work call try ask need feel become leave put mean keep let begin seem help talk turn start ' +
  'show hear play run move live bring happen write provide sit stand lose pay meet include ' +
  'continue set learn change lead understand watch follow stop create speak read allow add ' +
  'spend grow open walk win offer remember love consider appear buy wait serve die send build ' +
  'stay fall cut reach kill remain world door house large blue').split(' '));

import { QA_ISSUE_CRITICAL } from './evidence.js?v=1.2.134';
import { translationQualityGate } from './translation-quality-gate.js?v=1.2.134';
const QA_CRITICAL = QA_ISSUE_CRITICAL; // LIC-262/263/302 régua única

function englishResidue(translation, neutralTerms = []) {
  let text = String(translation || '')
    .replace(/<!--[^>]*-->/g, ' ')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  for (const term of neutralTerms) {
    const t = String(term || '').trim();
    if (t) text = text.split(t).join(' ');
  }
  const words = text.toLowerCase().match(/[\p{L}']+/gu) || [];
  return [...new Set(words.filter(w => EN_FUNCTION.has(w)))];
}

export function gatePart({ source = '', translation = '', targetLanguage = '',
  sourceLanguage = '', qaIssues = [], legitEmpty = false, neutralTerms = [], glossary = [] } = {}) {
  const src = body(source), dst = body(translation);
  const reasons = [];
  if (!hasLetters(src) && !hasLetters(dst))
    return { verdict: 'NEUTRA', reasons: ['sem letras: dígitos/símbolos apenas'] };
  if (legitEmpty && !dst)
    return { verdict: 'NEUTRA', reasons: ['vazia legítima declarada'] };
  if (neutralTerms.some(t => norm(t) && norm(t) === norm(dst) && norm(t) === norm(src)))
    return { verdict: 'NEUTRA', reasons: ['termo neutro declarado no glossário'] };
  if (!dst)
    return { verdict: 'REJEITA', reasons: ['tradução vazia com fonte real'] };

  const sameLanguage = sourceLanguage && targetLanguage &&
    lang(sourceLanguage) && lang(sourceLanguage) === lang(targetLanguage);
  if (!sameLanguage && norm(src) === norm(dst) && hasLetters(src))
    reasons.push(`cópia idêntica ao original (${src.length} caracteres), sem piso de comprimento`);

  if (lang(targetLanguage) !== 'en') {
    const residue = englishResidue(translation, neutralTerms);
    if (residue.length >= 2)
      reasons.push(`resíduo em inglês no destino: ${residue.slice(0, 8).join(', ')}`);
  }

  // Portão de qualidade: mistura/cópia/truncamento barra antes da
  // diagramação/exportação, mesmo fora da lista fechada de resíduo.
  const quality = translationQualityGate({ source, translation,
    sourceLanguage, targetLanguage, neutralTerms, glossary });
  if (!quality.ok) reasons.push(...quality.issues);

  for (const issue of qaIssues || [])
    if (QA_CRITICAL.test(String(issue))) reasons.push(`QA crítico: ${issue}`);

  return reasons.length
    ? { verdict: 'SUSPEITA', reasons }
    : { verdict: 'ACEITA', reasons: [] };
}

export const gateTextHash = (source = '', translation = '') => {
  let h = 0x811c9dc5;
  for (const ch of `${body(source)}\u0000${body(translation)}`) {
    h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0;
  }
  return 'fnv1a-' + h.toString(16).padStart(8, '0');
};

export function gateParts(parts = [], options = {}) {
  const legit = new Set(options.legitEmpty || []);
  const neutral = new Set(options.neutralIndexes || []);
  return (parts || []).map((part, i) => neutral.has(i)
    ? { index: i + 1, verdict: 'NEUTRA', reasons: ['parte sem IA declarada'],
        textHash: gateTextHash(part?.source || '', part?.translation || '') }
    : {
    index: i + 1,
    textHash: gateTextHash(part?.source || '', part?.translation || ''),
    ...gatePart({
      source: part?.source || '', translation: part?.translation || '',
      targetLanguage: options.targetLanguage || part?.targetLanguage || '',
      sourceLanguage: options.sourceLanguage || part?.sourceLanguage || '',
      qaIssues: options.qaIssuesByIndex?.[i] || part?.qaIssues || [],
      legitEmpty: legit.has(i + 1),
      neutralTerms: options.neutralTerms || [],
    }) });
}

const normList = (list, total) => [...new Set((list || [])
  .map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 1 && n <= total))]
  .sort((a, b) => a - b);

const VERDICTS = new Set(['ACEITA', 'NEUTRA', 'SUSPEITA', 'REJEITA']);

export function preflightErrors(preflight) {
  if (!preflight) return [];
  const checks = (preflight.checks || []).filter(c => c?.level === 'erro');
  if (checks.length) return checks;
  const n = Number(preflight.summary?.errors) || 0;
  if (n > 0 || preflight.ok === false)
    return [{ id: 'preflight', level: 'erro',
      message: `preflight com ${n || 1} erro(s) sem detalhe localizado` }];
  return [];
}

// verifyFix barra quando a reprovação é crítica, faltante ou
// pendente. Aviso "conferir" sozinho (nome próprio, resíduo leve)
// fica no relatório e não tranca o livro inteiro. Sem detalhe de
// issues, ok===false barra (dúvida não entrega).
const VERIFY_CRITICAL = QA_ISSUE_CRITICAL; // LIC-262/263/302 régua única
// LIC-297 tickets #125/#126: qaProblemas=3 sem detalhe parecia erro;
// aviso conferir e critico contam separados, sem texto do livro.
export function qaIssueCounts(issues = []) {
  const list = issues || [];
  const criticos = list.filter(i =>
    QA_CRITICAL.test(String(i)) || VERIFY_CRITICAL.test(String(i))).length;
  return { total: list.length, criticos, avisos: list.length - criticos };
}
// LIC-298 (ZIP53): exportado p/ Pedra/auditoria usarem a MESMA
// régua do gate — aviso "conferir" sozinho não carimba PARCIAL
// nem derruba gateComplete com o PDF já entregue.
export const partsFingerprint = (parts = []) => {
  let h = 0x811c9dc5;
  const s = (parts || []).map(p => String(p?.translation || '')).join('\u0001');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'fnv1a-' + h.toString(16) + '-' + s.length;
};
export const verifyFixFailed = verifyFix => {
  if (verifyFix == null) return false;
  if (verifyFix === false) return true;
  if ((verifyFix.missingParts || []).length) return true;
  if ((verifyFix.pendingRepair || []).length) return true;
  if (verifyFix.ok !== false) return false;
  const issues = verifyFix.issues || [];
  if (!issues.length) return true;
  return issues.some(i => VERIFY_CRITICAL.test(String(i)));
};

export function completeByVerdict(records = [], { pendingRepair = [],
  suspectParts = [], uncertain = [], totalParts = null,
  verifyFix = null, preflight = null } = {}) {
  const list = records || [];
  const expected = Math.max(list.length,
    Number.isInteger(totalParts) && totalParts > 0 ? totalParts : 0);
  const total = expected;
  const suspect = normList([
    ...list.filter(r => r.verdict === 'SUSPEITA').map(r => r.index),
    ...(suspectParts || []),
  ], total);
  const faltando = normList(list
    .filter(r => r.verdict === 'REJEITA').map(r => r.index), total);
  const repair = normList(pendingRepair, total);
  const unc = normList(uncertain, total);
  const seen = new Set(list.map(r => Number(r.index))
    .filter(n => Number.isInteger(n) && n >= 1 && n <= total));
  const naoAvaliadas = normList([
    ...list.filter(r => !VERDICTS.has(r.verdict)).map(r => r.index),
    ...Array.from({ length: total }, (_, i) => i + 1).filter(n => !seen.has(n)),
  ], total);
  const prontas = list
    .filter(r => r.verdict === 'ACEITA' || r.verdict === 'NEUTRA').length;
  const vfFailed = verifyFixFailed(verifyFix);
  const pfErrors = preflightErrors(preflight);
  const complete = total > 0 && prontas === total &&
    !suspect.length && !faltando.length && !repair.length && !unc.length &&
    !naoAvaliadas.length && !vfFailed && !pfErrors.length;
  return { complete, prontas, totalParts: total, suspectParts: suspect,
    faltando, pendingRepair: repair, uncertain: unc, naoAvaliadas,
    verifyFixOk: verifyFix == null ? null : !vfFailed,
    preflightErrors: pfErrors,
    retomar: normList([...faltando, ...suspect, ...repair, ...unc,
      ...naoAvaliadas], total) };
}

// LIC-286: erro do gate resumido — 300 páginas divergentes não
// viram mensagem de 30 mil caracteres na tela/log/ticket.
export function resumirErros(erros = []) {
  const lista = (erros || []).map(c => c.message ? `${c.id}: ${c.message}` : c.id);
  const head = lista.slice(0, 5).join(' | ');
  return lista.length > 5 ? `${head} | … e mais ${lista.length - 5} divergência(s) (${lista.length} no total)` : head;
}
export function exportDecision(records = [], options = {}) {
  const comp = completeByVerdict(records, options);
  const blockedParts = normList([...comp.suspectParts, ...comp.faltando,
    ...comp.pendingRepair, ...comp.uncertain, ...comp.naoAvaliadas],
    comp.totalParts);
  const code = comp.complete ? 'OK'
    : comp.verifyFixOk === false ? 'VERIFY_FIX'
    : comp.preflightErrors.length ? 'PREFLIGHT'
    : comp.naoAvaliadas.length ? 'NAO_AVALIADA'
    : comp.suspectParts.length ? 'SUSPECT_PARTS'
    : comp.pendingRepair.length ? 'PENDING_REPAIR'
    : comp.faltando.length ? 'MISSING_PARTS' : 'INCOMPLETE';
  return { allowed: comp.complete, blockedParts, code, ...comp,
    reason: comp.complete ? 'todas as partes ACEITA/NEUTRA'
      : code === 'VERIFY_FIX'
        ? 'conferência verifyFix reprovou (verifyFix.ok === false)'
      : code === 'PREFLIGHT'
        ? `preflight com erro: ${resumirErros(comp.preflightErrors)}`
      : code === 'NAO_AVALIADA'
        ? `parte(s) não avaliada(s) pelo gate: ${comp.naoAvaliadas.join(', ')}`
      : comp.totalParts === 0 ? 'sem partes avaliadas: exportação não provada'
      : `parte(s) suspeita(s)/pendente(s): ${blockedParts.join(', ') || 'não identificada(s)'}` };
}

export function assertExportAllowed(records = [], options = {}) {
  const decision = exportDecision(records, options);
  if (!decision.allowed)
    throw new Error(`Exportação barrada pelo gate: ${decision.reason}. ` +
      'Nada foi entregue como tradução pronta; o guardado não se perde. ' +
      'Retomar só a parte suspeita/pendente, sem regastar as prontas.');
  return decision;
}

// Porta de entrega para projeto/documento. LIC-117: verifyFix
// falso, preflight com erro, pendente/suspeita e parte não avaliada
// barram. Diagnóstico (só diagramar/prévia) é caminho separado:
// passa marcado diagnostic:true, nunca como entrega pronta.
// LIC-144: enforcement OBRIGATÓRIO em toda saída de entrega —
// enforceExportGate:false/ausente NÃO desliga; só diagnóstico
// marcado (diagnostic/layoutOnly) passa, nunca como pronto.
// LIC-186: registro velho só amarra o texto que ele avaliou.
// NEUTRA declarada vale com hash igual ao texto atual (ou se o
// texto atual também é NEUTRA); sem hash, o texto atual manda.
// LIC-293 (campo ZIP47 sem PDF): evidência suspeita só por aviso
// "conferir" do QA (nome próprio traduzido, LIC-117) não barra a
// entrega nem derruba ACEITA — reparo não é elegível p/ aviso e o
// livro ficava sem PDF e sem caminho no Retomar. Crítico, motivo
// fora do QA ou suspeita sem motivo nomeado seguem barrando
// (LIC-263/264: dúvida não entrega).
export function evidenceBlocksExport(part = {}) {
  const ev = part?.evidence;
  if (!ev || (ev.status !== 'suspect' && ev.qa?.ok !== false))
    return false;
  const issues = ev.qa?.issues || [];
  if (issues.some(i => QA_CRITICAL.test(String(i)) ||
    VERIFY_CRITICAL.test(String(i)))) return true;
  const reasons = ev.reasons || [];
  if (!reasons.length) return true;
  return !reasons.every(r => /^QA: /.test(String(r)) &&
    !QA_CRITICAL.test(String(r).slice(4)) &&
    !VERIFY_CRITICAL.test(String(r).slice(4)));
}
export function reconcileGateRecords(parts = [], records = null, options = {}) {
  // LIC-263: evidência suspeita da parte derruba ACEITA mesmo sem
  // suspectParts espelhado (ZIP28); Magic Gate herda daqui.
  const mergedQa = (parts || []).map((part, i) => [
    ...(options.qaIssuesByIndex?.[i] || part?.qaIssues || []),
    ...(part?.evidence?.qa?.issues || [])]);
  const fresh = gateParts(parts, { ...options, qaIssuesByIndex: mergedQa })
    .map((f, i) => {
      if (evidenceBlocksExport(parts[i]) && f.verdict !== 'REJEITA')
        return { ...f, verdict: 'SUSPEITA',
          reasons: f.reasons.length ? f.reasons : ['evidência marcada suspeita'] };
      return f;
    });
  if (!records) return fresh;
  const byIndex = new Map(records.map(r => [Number(r.index), r]));
  return fresh.map((f, i) => {
    const old = byIndex.get(f.index);
    if (!old) return f;
    const sameText = old.textHash && old.textHash === f.textHash;
    // LIC-264: suspeita/rejeita nova vence NEUTRA velha.
    if (f.verdict === 'SUSPEITA' || f.verdict === 'REJEITA') return f;
    if (old.verdict === 'NEUTRA' && (sameText || f.verdict === 'NEUTRA')) return old;
    if ((old.verdict === 'SUSPEITA' || old.verdict === 'REJEITA') && sameText) return old;
    if (old.verdict === 'SUSPEITA' || old.verdict === 'REJEITA') return old;
    return f;
  });
}

export function assertProjectExportAllowed(project = {}, options = {}) {
  // LIC-148: diagnóstico só por opção explícita desta chamada;
  // flag guardada no projeto não desliga o gate de entrega.
  if (options.diagnostic || options.layoutOnly)
    return { allowed: true, diagnostic: true, code: 'DIAGNOSTIC',
      reason: 'exportação diagnóstica separada, não é entrega pronta' };
  let records = options.gateRecords || project.gateRecords ||
    project.gate?.records || null;
  // LIC-181 (Swarm adversária): registro velho não amarra texto
  // novo. Com partes, o gate reavalia o texto ATUAL (0 chamadas,
  // local) e o pior veredito manda: SUSPEITA/REJEITA de agora
  // derruba ACEITA velha (ex.: hidratação preencheu cópia nunca
  // avaliada); NEUTRA declarada guardada fica, porque a declaração
  // não está no texto. Sem registro, vale a reavaliação inteira.
  if (Array.isArray(project.parts) && project.parts.length) {
    records = reconcileGateRecords(project.parts, records, {
      targetLanguage: options.targetLanguage || project.targetLanguage || '',
      sourceLanguage: options.sourceLanguage || project.sourceLanguage || '',
      legitEmpty: options.legitEmpty || project.legitEmpty || [],
      // LIC-265 (Google08 Q5): qaIssuesByIndex do chamador não
      // pode cair no caminho — reconcile precisa enxergar.
      qaIssuesByIndex: options.qaIssuesByIndex || project.qaIssuesByIndex || undefined,
      neutralTerms: options.neutralTerms || project.neutralTerms || [] });
  }
  const evSuspect = (project.parts || []).map((p, i) =>
    evidenceBlocksExport(p) ? i + 1 : 0)
    .filter(Boolean); // LIC-263 defesa em profundidade; LIC-293 aviso não barra
  const suspect = [...new Set([...(options.suspectParts || project.suspectParts || []), ...evSuspect])];
  const pending = options.pendingRepair || project.pendingRepair || [];
  const uncertain = options.uncertain || project.uncertainParts ||
    project.uncertain || [];
  const verifyFix = options.verifyFix !== undefined ? options.verifyFix
    : project.verifyFix !== undefined ? project.verifyFix
    : project.verifyFixOk === 0 || project.verifyFixOk === false
      ? { ok: false }
    : project.verifyFixOk === 1 || project.verifyFixOk === true
      ? { ok: true } : null;
  const preflight = options.preflight !== undefined ? options.preflight
    : project.preflight || null;
  const totalParts = options.totalParts || project.parts?.length ||
    project.totalParts || null;
  const barra = reason => {
    throw new Error(`Exportação barrada pelo gate: ${reason}. ` +
      'Nada foi entregue como tradução pronta; o guardado não se perde. ' +
      'Retomar só o que falta, sem regastar as prontas.');
  };
  // LIC-122/144: entrega real exige verificação executada e parte
  // com fonte real traduzida. Obrigatório: false/ausente não desliga.
  {
    // LIC-144/145: conteúdo barra sempre e carimbo verifyFix
    // ausente barra SEMPRE na entrega — enforceExportGate
    // ausente/false não desliga (furo apontado pela Madame GPT:
    // conteúdo limpo sem verificação executada saía como pronto).
    // Só diagnóstico marcado passa, nunca como pronto.
    const faltando = (project.parts || []).map((p, i) => i + 1)
      .filter(n => hasLetters(body(project.parts[n - 1]?.source)) &&
        !body(project.parts[n - 1]?.translation));
    if (faltando.length)
      barra(`parte(s) faltando sem tradução: ${faltando.join(', ')}`);
    // Sinal conhecido barra pelo nome certo antes do não-avaliado.
    if (suspect.length) barra(`parte(s) suspeita(s): ${suspect.join(', ')}`);
    if (pending.length)
      barra(`parte(s) com reparo pendente: ${pending.join(', ')}`);
    if (uncertain.length) barra(`parte(s) incerta(s): ${uncertain.join(', ')}`);
    if (!records && totalParts > 0)
      barra(`parte(s) não avaliada(s) pelo gate: 1..${totalParts}`);
    if (verifyFixFailed(verifyFix))
      barra('conferência verifyFix reprovou (verifyFix.ok === false)');
    if (!records && !(project.parts?.length))
      barra('parte(s) não avaliada(s) pelo gate: sem registro nem partes');
  }
  // Conteúdo nomeado primeiro (suspeita/não avaliada); carimbo
  // ausente barra depois, mas barra sempre: sem verificação
  // executada não sai como pronto, enforce ou não.
  if (verifyFix?.partsFingerprint && project.parts?.length &&
      verifyFix.partsFingerprint !== partsFingerprint(project.parts))
    barra('verifyFix herdado/desatualizado: partes mudaram depois da verificação (VERIFY_NOT_CURRENT)');
  if (records) {
    const decision = assertExportAllowed(records, {
      pendingRepair: pending, suspectParts: suspect, uncertain,
      totalParts, verifyFix, preflight });
    if (verifyFix == null)
      barra('verificação final verifyFix não foi executada (VERIFY_NOT_RUN)');
    return decision;
  }
  if (verifyFix == null)
    barra('verificação final verifyFix não foi executada (VERIFY_NOT_RUN)');
  if (verifyFixFailed(verifyFix))
    barra('conferência verifyFix reprovou (verifyFix.ok === false)');
  const pf = preflightErrors(preflight);
  if (pf.length) barra(`preflight com erro: ${resumirErros(pf)}`);
  if (suspect.length) barra(`parte(s) suspeita(s): ${suspect.join(', ')}`);
  if (pending.length)
    barra(`parte(s) com reparo pendente: ${pending.join(', ')}`);
  if (uncertain.length) barra(`parte(s) incerta(s): ${uncertain.join(', ')}`);
  // Conferência rodou (verifyFix existe) mas nenhuma parte ganhou
  // veredito do gate: não avaliada não entrega como pronta.
  if (verifyFix != null && totalParts > 0)
    barra(`parte(s) não avaliada(s) pelo gate: 1..${totalParts}`);
  return null;
}

// Identidade leve do artefato físico (FNV-1a + tamanho): o gate
// vale para ESTES bytes, não para qualquer PDF com o mesmo header.
// Não é assinatura criptográfica; é amarra contra troca de artefato
// entre render, gate e tela de Pronto.
export function pdfArtifactFingerprint(bytes) {
  if (!(bytes instanceof Uint8Array)) return '';
  let h = 0x811c9dc5;
  for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return `${bytes.length}:${h.toString(16).padStart(8, '0')}`;
}
export function pixelCheckDefects(pixelCheck = {}) {
  if (pixelCheck?.status !== 'ok') return [];
  const out = [];
  if (pixelCheck.blankPages?.length) out.push(`páginas em branco ${pixelCheck.blankPages.join(',')}`);
  if (pixelCheck.artCollisionPages?.length) out.push(`colisão com arte ${pixelCheck.artCollisionPages.join(',')}`);
  return out;
}
export function exportedPdfReady(project = {}, bytes) {
  // Última porta antes de dizer "Pronto!": carimbo pdfGate antigo
  // não manda. O estado pode ter mudado depois do primeiro gate
  // (verifyFix, suspeita, pendência, preflight, tradução), então
  // revalida AGORA os dois portões, local, sem rede nem IA.
  // Exceção nunca vira Pronto.
  try {
    if (!(bytes instanceof Uint8Array) || !bytes.length) return false;
    if (project.pdfGate?.allowed !== true || project.pdfGate?.diagnostic)
      return false;
    // Exportar com aviso é uma coisa; dizer Pronto é outra:
    // verifyFix reprovado (mesmo aviso não-crítico, LIC-117) ou
    // gateComplete falso nunca vira Pronto na última porta.
    if (project.verifyFix === false || project.verifyFix?.ok === false ||
        project.verifyFixOk === false || project.verifyFixOk === 0 ||
        project.gateComplete === false ||
        project.gateComplete?.complete === false) return false;
    const semantic = assertProjectExportAllowed(project,
      { enforceExportGate: true });
    if (semantic?.allowed !== true) return false;
    const physical = assertExportedPdfGate(project, bytes,
      { enforceExportGate: true });
    return physical?.allowed === true && !physical?.diagnostic;
  } catch { return false; }
}

const deliveredBytesOf = data => {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data))
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  if (typeof data === 'string') return new TextEncoder().encode(data);
  if (Array.isArray(data) && data.every(n => Number.isInteger(n) && n >= 0 && n <= 255))
    return Uint8Array.from(data);
  return null;
};

// Grok-06: carimbo da geração para TODA saída, não só PDF. Quem gera
// (exportBookFormats/exportEbookFormat) carimba nome+tamanho+
// fingerprint no projeto; a última porta confere os bytes entregues
// contra esse carimbo. Sem carimbo, não é Pronto — arquivo trocado
// depois da geração não herda a palavra.
export function stampDeliveredArtifacts(project = {}, files = []) {
  const stamps = (files || []).map(file => {
    const bytes = deliveredBytesOf(file?.data);
    return { name: String(file?.name || ''), bytes: bytes?.length || 0,
      fingerprint: bytes ? pdfArtifactFingerprint(bytes) : '' };
  }).filter(s => s.name && s.bytes > 0 && s.fingerprint);
  try {
    const prior = Array.isArray(project.deliveredArtifacts)
      ? project.deliveredArtifacts : [];
    const byName = new Map(prior.map(s => [s.name, s]));
    for (const s of stamps) byName.set(s.name, s);
    project.deliveredArtifacts = [...byName.values()];
  } catch { /* projeto congelado: sem carimbo, sem Pronto */ }
  return stamps;
}
export function deliveredArtifactStamped(project = {}, file = {}) {
  const bytes = deliveredBytesOf(file?.data);
  if (!bytes?.length) return false;
  const name = String(file?.name || '');
  const stamp = (project.deliveredArtifacts || [])
    .find(s => s?.name === name);
  return !!stamp && stamp.bytes === bytes.length &&
    stamp.fingerprint === pdfArtifactFingerprint(bytes);
}

// F22: prova física específica por formato, na mesma autoridade.
// Extensão/mime/carimbo não provam artefato: ZIP-based reabre pelo
// diretório central e confere entradas obrigatórias; MOBI confere
// BOOKMOBI; texto confere UTF-8 e marcador do formato; imagem/áudio
// conferem assinatura. Formato desconhecido não herda Pronto.
function zipEntryNames(bytes) {
  if (!bytes || bytes.length < 22) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65536); i--)
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return null;
  const count = view.getUint16(eocd + 10, true);
  let pos = view.getUint32(eocd + 16, true);
  if (!count || pos >= eocd) return null;
  const names = [], dec = new TextDecoder('utf-8', { fatal: true });
  try {
    for (let n = 0; n < count; n++) {
      if (pos + 46 > eocd || view.getUint32(pos, true) !== 0x02014b50) return null;
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const local = view.getUint32(pos + 42, true);
      if (local + 4 > bytes.length || view.getUint32(local, true) !== 0x04034b50)
        return null;
      names.push(dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen)));
      pos += 46 + nameLen + extraLen + commentLen;
    }
  } catch { return null; }
  return pos === eocd ? names : null;
}
export function physicalArtifactProof(file = {}) {
  const name = String(file?.name || '').trim();
  const bytes = deliveredBytesOf(file?.data);
  const ext = (name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
  const fail = why => { throw new Error(
    `Artefato barrado na prova física (${ext || 'sem extensão'}): ${name} — ${why}. Nada foi entregue como pronto.`); };
  if (!name || !bytes?.length) fail('vazio, sem nome ou bytes não medidos');
  const head = n => new TextDecoder('latin1').decode(bytes.slice(0, n));
  let entries = null;
  if (['zip', 'epub', 'docx', 'cbz', 'odt'].includes(ext)) {
    entries = zipEntryNames(bytes);
    if (!entries?.length) fail('ZIP não reabriu pelo diretório central');
    if (entries.some(e => e.startsWith('/') || e.split('/').includes('..')))
      fail('entrada com caminho inseguro');
    const has = re => entries.some(e => re.test(e));
    if (ext === 'epub' && !(has(/^mimetype$/) &&
        has(/^META-INF\/container\.xml$/) && has(/\.opf$/i)))
      fail('EPUB sem mimetype/container.xml/OPF');
    if (ext === 'docx' && !(has(/^\[Content_Types\]\.xml$/) &&
        has(/^word\/document\.xml$/)))
      fail('DOCX sem [Content_Types].xml/word/document.xml');
    if (ext === 'odt' && !has(/^content\.xml$/)) fail('ODT sem content.xml');
    if (ext === 'cbz' && !has(/\.(jpe?g|png|webp|gif|avif)$/i))
      fail('CBZ sem página de imagem');
    if (ext === 'zip' && !entries.some(e => !e.endsWith('/')))
      fail('ZIP sem arquivo');
  } else if (ext === 'pdf') {
    if (head(5) !== '%PDF-') fail('cabeçalho %PDF- ausente');
  } else if (ext === 'mobi' || ext === 'azw' || ext === 'azw3') {
    if (bytes.length < 68 ||
        new TextDecoder('latin1').decode(bytes.slice(60, 68)) !== 'BOOKMOBI')
      fail('assinatura BOOKMOBI ausente');
  } else if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
    const ok = ext === 'png' ? head(8) === '\x89PNG\r\n\x1a\n'
      : ext === 'webp' ? head(4) === 'RIFF' &&
          new TextDecoder('latin1').decode(bytes.slice(8, 12)) === 'WEBP'
      : ext === 'gif' ? /^GIF8[79]a/.test(head(6))
      : bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!ok) fail('assinatura de imagem inválida');
  } else if (ext === 'mp3' || ext === 'wav') {
    const ok = ext === 'mp3' ? head(3) === 'ID3' ||
        (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
      : head(4) === 'RIFF' &&
        new TextDecoder('latin1').decode(bytes.slice(8, 12)) === 'WAVE';
    if (!ok) fail('assinatura de áudio inválida');
  } else if (['txt', 'md', 'markdown', 'srt', 'vtt', 'ass', 'ssa',
      'html', 'htm', 'xhtml', 'xml', 'tmx', 'xliff', 'xlf', 'tbx',
      'json', 'jsonl', 'csv', 'opf', 'css', 'svg', 'tex', 'log'].includes(ext)) {
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { fail('texto não é UTF-8 válido'); }
    if (!text.trim() || text.includes('\0')) fail('texto vazio ou com NUL');
    const marker = { vtt: /^WEBVTT/, srt: /-->/, ass: /\[Script Info\]|Dialogue:/,
      ssa: /\[Script Info\]|Dialogue:/, html: /<!doctype html|<html[\s>]/i,
      htm: /<!doctype html|<html[\s>]/i, xhtml: /<html[\s>]/i,
      tmx: /<tmx[\s>]/i, xliff: /<xliff[\s>]/i, xlf: /<xliff[\s>]/i,
      tbx: /<tbx|<martif/i, xml: /<\?xml|<[a-z]/i, opf: /<package[\s>]/i,
      svg: /<svg[\s>]/i }[ext];
    if (marker && !marker.test(text)) fail('marcador do formato ausente');
    if (ext === 'json') { try { JSON.parse(text); } catch { fail('JSON inválido'); } }
    // ZIP110: logs-por-balao.jsonl (v468) barrado como formato
    // desconhecido. Prova fisica JSONL: cada linha nao vazia e
    // um JSON valido, pelo menos uma linha.
    // Parcial42 campo v478: qr-forense.svg (modo juramentado)
    // barrado como formato desconhecido e a entrega virou parcial
    // pelo proprio artefato. Prova SVG: marcador <svg>, sem
    // script/evento/javascript: embutido.
    if (ext === 'svg' &&
        /<script[\s>]|\son\w+\s*=|javascript:/i.test(text))
      fail('SVG com script/evento embutido');
    if (ext === 'jsonl') {
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      if (!lines.length) fail('JSONL vazio');
      for (const line of lines) {
        try { JSON.parse(line); }
        catch { fail('JSONL com linha invalida'); }
      }
    }
  } else fail('formato sem prova física conhecida');
  return { ok: true, kind: ext, bytes: bytes.length,
    entries: entries ? entries.length : null,
    fingerprint: pdfArtifactFingerprint(bytes) };
}

// Última porta da tela: o Export Gate prova a entrega semântica;
// esta prova mínima confere o artefato que realmente voltou para a
// UI. Lista vazia, contagem divergente, arquivo vazio/sem nome ou
// PDF sem assinatura física não baixam e não viram "Pronto".
export function assertDeliveredExportFiles(files = [], expectedCount = 0) {
  if (!Array.isArray(files) || !files.length)
    throw new Error('Exportação não produziu nenhum arquivo validado.');
  const expected = Math.floor(Number(expectedCount) || 0);
  if (expected > 0 && files.length !== expected)
    throw new Error(`Exportação incompleta: ${files.length} de ${expected} arquivo(s) retornado(s).`);
  const bytesOf = deliveredBytesOf;
  for (const file of files) {
    const name = String(file?.name || '').trim();
    const bytes = bytesOf(file?.data);
    const size = bytes?.length ??
      (typeof Blob !== 'undefined' && file?.data instanceof Blob ? file.data.size : 0);
    if (!name)
      throw new Error('Artefato de exportação vazio ou sem nome: sem nome.');
    if (size <= 0)
      throw new Error(`Artefato de exportação vazio ou sem nome: ${name}.`);
    physicalArtifactProof(file);
  }
  return files;
}

// LIC-122/144 segunda porta: artefato físico, obrigatória na
// entrega; diagnóstico passa marcado, nunca pronto.
export function assertExportedPdfGate(project = {}, bytes, options = {}) {
  if (options.diagnostic || options.layoutOnly)
    return { allowed: true, diagnostic: true, code: 'DIAGNOSTIC',
      reason: 'PDF diagnóstico separado, não é entrega pronta' };
  const barra = reason => {
    throw new Error(`Exportação barrada pelo gate pós-PDF: ${reason}. ` +
      'Nada foi entregue como tradução pronta; o guardado não se perde.');
  };
  const head = bytes instanceof Uint8Array
    ? new TextDecoder().decode(bytes.slice(0, 5)) : '';
  if (head !== '%PDF-') barra('arquivo não é um PDF válido (cabeçalho %PDF-)');
  const pf = preflightErrors(project.preflight || null);
  if (project.preflight?.ok !== true || pf.length)
    barra(`preflight do PDF reprovado${pf.length ? ': ' + pf.map(c => c.id).join(', ') : ''}`);
  if (project.pdfReal?.complete !== true)
    barra('PDF incompleto (pdfReal.complete !== true)');
  if (!Number.isFinite(project.pdfReal?.offBoxChars))
    barra('caracteres fora da área NÃO MEDIDOS (offBoxChars ausente)');
  if (project.pdfReal.offBoxChars !== 0)
    barra(`caracteres fora da área (offBoxChars=${project.pdfReal.offBoxChars})`);
  // LIC-180: gerar não basta — os bytes têm que ter sido
  // reabertos e contados antes da entrega.
  if (project.pdfReal?.reopened !== true ||
      !(project.pdfReal?.reopenedPages > 0))
    barra('PDF não foi reaberto e conferido (reabertura ausente)');
  // Páginas FÍSICAS do render (booklet/continuação mudam a conta);
  // pages é página-fonte e não serve de régua da reabertura.
  const declaredPages = Number(project.pdfReal?.physicalPages ||
    project.pdfReal?.renderedPages || 0);
  if (!declaredPages)
    barra('páginas físicas do render NÃO MEDIDAS (physicalPages ausente)');
  if (project.pdfReal.reopenedPages !== declaredPages)
    barra(`páginas reabertas (${project.pdfReal.reopenedPages}) divergem do render (${declaredPages})`);
  if (!project.pdfReal?.fingerprint ||
      project.pdfReal.bytes !== bytes.length ||
      project.pdfReal.fingerprint !== pdfArtifactFingerprint(bytes))
    barra('identidade dos bytes diverge do PDF reaberto (fingerprint/tamanho)');
  // Olho de pixel é evidência do gate: defeito MEDIDO barra.
  // Ausente/erro/amostra não vira "olhado": sai nomeado NÃO MEDIDO
  // ou parcial no resultado (sem canvas o PDF não fica refém,
  // mas ninguém declara conferência visual que não houve).
  const px = project.pdfReal?.pixelCheck || null;
  const defects = pixelCheckDefects(px || {});
  if (defects.length) barra(`olho de pixel reprovou: ${defects.join('; ')}`);
  const pixelMeasured = px?.status === 'ok' && px.inspected > 0;
  const pixelSampled = !!(px?.sampled || (pixelMeasured && px.totalPages > px.inspected));
  return { allowed: true, code: 'OK',
    reason: 'PDF reaberto e pós-validado' + (pixelMeasured
      ? (pixelSampled ? `; olho de pixel parcial ${px.inspected}/${px.totalPages} (amostra)` : `; olho de pixel ${px.inspected}/${px.totalPages}`)
      : '; olho de pixel NÃO MEDIDO'),
    pixelMeasured, pixelSampled,
    pixelStatus: px?.status || 'ausente' };
}

// Autoridade única do "Pronto": done, fila terminada, 100% ou
// ausência de failure não provam entrega. A palavra só sai com
// completude provada E artefato já gerado e conferido agora.
export function deliveredExportReady(project = {}, files = [], formats = []) {
  try {
    if (project?.completion && project.completion.complete !== true)
      return false;
    if (project?.gateComplete === false ||
        project?.gateComplete?.complete === false) return false;
    if (project?.verifyFix === false || project?.verifyFix?.ok === false ||
        verifyFixFailed(project?.verifyFix)) return false;
    if ((project?.ocrFailed || []).length) return false;
    for (const fmt of formats || []) {
      const ext = '.' + String(fmt).toLowerCase().replace(/^\./, '');
      if (!files.some(f => String(f?.name || '').toLowerCase().endsWith(ext)))
        return false;
    }
    assertDeliveredExportFiles(files,
      formats?.length ? formats.length : files.length);
    if (assertProjectExportAllowed(project,
      { enforceExportGate: true })?.allowed !== true) return false;
    const pdfs = files.filter(f => /\.pdf$/i.test(f?.name || ''));
    if ((formats || []).includes('pdf') && !pdfs.length) return false;
    // Grok-06: toda saída (EPUB/DOCX/MOBI/ZIP/TXT...) precisa do
    // carimbo da geração conferindo com os bytes de agora; PDF
    // passa também pela porta física reaberta.
    if (!files.every(f => deliveredArtifactStamped(project, f)))
      return false;
    return pdfs.every(f => exportedPdfReady(project, f.data));
  } catch { return false; }
}

export function finalReadyDecision({ outs = [], failures = [] } = {}) {
  const reasons = [];
  if (failures?.length) reasons.push('falha na fila');
  if (!outs?.length) reasons.push('nenhuma saída');
  const units = [];
  const collect = out => {
    if (!out) return;
    units.push(out);
    for (const extra of out.extras || []) collect(extra);
  };
  for (const out of outs || []) collect(out);
  for (const out of units) {
    if (out.diagnostic || out.partial === true || out.complete === false)
      reasons.push('saída parcial/diagnóstico não é entrega');
    if ((out.project?.ocrFailed || []).length)
      reasons.push('página OCR falhou/não lida');
    if (out.failures?.length) reasons.push('unidade do arquivo falhou');
    if (out.failed) reasons.push('lote sem tradução');
    const mangaAudit = out.mangaAudit || out.audit;
    if (mangaAudit && mangaAudit.complete !== true)
      reasons.push('mangá incompleto');
    if (mangaAudit?.qc && mangaAudit.qc.ok !== true)
      reasons.push('mangá QC resíduo/JBC/pixels barrado');
    if (/\.cbz$/i.test(out.name || '') && !mangaAudit && !out.project)
      reasons.push('mangá sem auditoria');
    if (!out.data) { reasons.push('artefato ainda não gerado'); if (out.project && (out.project.suspectParts?.length || out.project.pendingRepair?.length || out.project.verifyFix?.ok === false || out.project.completion?.complete === false)) reasons.push('projeto/PDF não conferido na última porta'); continue; }
    try { assertDeliveredExportFiles([out], 1); }
    catch { reasons.push('artefato inválido'); continue; }
    if (out.project && !deliveredExportReady(out.project, [out], []))
      reasons.push('projeto/PDF não conferido na última porta');
    // Grok-07: saída sem .project (mangá, legenda, EPUB solto)
    // também precisa do carimbo da geração nos próprios bytes;
    // sem carimbo ou com byte trocado, não herda Pronto.
    if (!out.project && !deliveredArtifactStamped(out, out))
      reasons.push('artefato sem carimbo da geração');
  }
  const unique = [...new Set(reasons)];
  return { ready: unique.length === 0, partial: unique.length > 0,
    reasons: unique };
}

// Entrega física governada pela decisão: ready=false => zero
// download de entrega, progresso <100, status nunca Pronto/baixei.
// Diagnóstico nomeado é rota separada e não passa por aqui.
export function deliverGatedFiles({ ready = false, files = [],
  download = () => {}, onDelivered = () => {} } = {}) {
  if (!ready) return { downloadCalls: 0, progress: 99,
    status: 'Parcial — entrega barrada, não baixei a entrega. Guardado fica; diagnóstico separado, sem selo' };
  let downloadCalls = 0;
  for (const f of files) { download(f.name, f.data, f.mime); downloadCalls++; onDelivered(f); }
  return { downloadCalls, progress: 100,
    status: `Pronto: baixei ${files.map(f => f.name).join(', ')}` };
}
// Audiolivro: mesma autoridade, sem gate paralelo. Valida projeto
// conferido + bytes/mime do artefato antes do download físico.
export function assertAudiobookDelivery(project = null, file = {}) {
  if (!project) throw new Error('Audiolivro barrado: sem projeto conferido nesta tela; traduza ou retome o livro antes de baixar.');
  assertProjectExportAllowed(project, { enforceExportGate: true });
  const raw = file?.data;
  const bytes = raw instanceof Uint8Array ? raw
    : ArrayBuffer.isView(raw) ? new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
    : raw instanceof ArrayBuffer ? new Uint8Array(raw) : null;
  if (!bytes?.length) throw new Error('Audiolivro barrado: artefato de áudio vazio; nada foi baixado.');
  const mime = String(file.mime || '');
  if (!/^(audio\/|text\/(plain|markdown))/.test(mime))
    throw new Error('Audiolivro barrado: tipo de artefato não reconhecido; nada foi baixado.');
  // F03 físico: mime declarado não prova artefato. MP3 precisa de
  // ID3 ou sincronia de frame MPEG; WAV, de RIFF/WAVE; roteiro,
  // de texto UTF-8 legível. Lixo com mime de áudio não baixa.
  const head = String.fromCharCode(...bytes.slice(0, 12));
  const mp3 = head.startsWith('ID3') ||
    (bytes.length > 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 &&
     ((bytes[1] >> 3) & 3) !== 1 && ((bytes[1] >> 1) & 3) !== 0);
  const wav = head.startsWith('RIFF') && head.slice(8, 12) === 'WAVE';
  let kind = '';
  if (mime === 'audio/mpeg' || mime === 'audio/mp3') kind = mp3 ? 'mp3' : '';
  else if (/audio\/(wav|x-wav|wave)/.test(mime)) kind = wav ? 'wav' : '';
  else if (mime.startsWith('audio/')) kind = mp3 ? 'mp3' : wav ? 'wav' : '';
  else {
    try { kind = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim() ? 'roteiro' : ''; }
    catch { kind = ''; }
  }
  if (!kind) throw new Error('Audiolivro barrado: artefato não confere com o tipo declarado (cabeçalho físico inválido); nada foi baixado.');
  // Carimbo deliveredArtifacts + prova física por formato antes do
  // download: os bytes baixados são os bytes conferidos agora.
  const artifact = { name: String(file.name ||
    (kind === 'roteiro' ? 'roteiro-narracao.txt' : 'audiolivro.' + kind)),
    data: bytes, mime };
  const proof = physicalArtifactProof(artifact);
  stampDeliveredArtifacts(project, [artifact]);
  if (!deliveredArtifactStamped(project, artifact))
    throw new Error('Audiolivro barrado: carimbo do artefato não conferiu; nada foi baixado.');
  return { ok: true, kind, bytes: bytes.length,
    fingerprint: proof.fingerprint, stamped: true };
}
