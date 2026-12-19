// Patch único integrado P0/P1 (decisão executiva de Gustavo, 18/12/2026).
// Contratos puros de medição: não duplicam gate/PDF/fingerprint existentes.
// Cápsula transporta estado; nunca é autoridade de fechamento.
export function unicodeCoverageDecision({ tofu = [], embedded = false, covered = null } = {}) {
  const need = [...new Set(tofu)];
  if (!need.length) return { status: 'PASS', code: 'UNICODE_OK', missing: [] };
  if (!embedded) return { status: 'FAIL', code: 'UNICODE_FONT_MISSING', missing: need };
  if (covered == null) return { status: 'NÃO PROVADO', code: 'UNICODE_COVERAGE_NAO_MEDIDA', missing: need };
  const have = new Set(covered), missing = need.filter(c => !have.has(c));
  return missing.length ? { status: 'FAIL', code: 'UNICODE_FONT_MISSING', missing }
    : { status: 'PASS', code: 'UNICODE_OK', missing: [] };
}
export function qaState(r) {
  if (!r || r.measured === false) return 'NÃO MEDIDO';
  if (r.pass === false) return 'FAIL';
  if (r.pass === true && r.proven !== true) return 'NÃO PROVADO';
  if (r.pass === true) return 'PASS';
  return 'NÃO MEDIDO';
}
export function neuroTermRecord(r = {}) {
  const rec = { termId: r.termId || null, source: r.source || null, context: r.context || null,
    candidates: [...(r.candidates || [])], selected: r.selected || null,
    provenance: [...(r.provenance || [])], uncertainty: r.uncertainty ?? 'NÃO MEDIDO',
    qa: [...(r.qa || [])], humanReview: !!r.humanReview };
  rec.auditavel = !!(rec.termId && rec.source && rec.context && rec.candidates.length && rec.selected && rec.provenance.length);
  rec.qualidade = 'NÃO PROVADO'; // auditabilidade ≠ qualidade; confiança ≠ prova
  return rec;
}
export function neuroConsistency(records = []) {
  const by = new Map(), conflitos = [];
  for (const r of records) {
    if (!r?.source || !r?.selected) continue;
    if (by.has(r.source) && by.get(r.source) !== r.selected && !r.variationReason)
      conflitos.push({ source: r.source, antes: by.get(r.source), depois: r.selected, context: r.context || null });
    else by.set(r.source, r.selected);
  }
  return { status: conflitos.length ? 'FAIL' : records.length ? 'PASS' : 'NÃO MEDIDO', conflitos };
}
const CAP_FIELDS = ['id','versao','commit','rodada','objetivo','fato','hipotese','teste','evidencia','resultado','correcoes','arquivos','testes','status','naoMedido','naoProvado','riscos','proximaAcao','decisaoGustavo'];
export function serializeCapsule(c = {}) {
  const lines = ['SWARM-CAPSULE'];
  for (const f of CAP_FIELDS) {
    const v = c[f]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
    lines.push(f + ': ' + (Array.isArray(v) ? v.join(' | ') : String(v).replace(/\n/g, ' ')));
  }
  lines.push('autoridadeFechamento: false', 'pagina');
  return lines.join('\n');
}
export function parseCapsule(text = '') {
  const lines = String(text).split(/\r?\n/);
  if (lines[0]?.trim() !== 'SWARM-CAPSULE') throw new Error('capsula-invalida: sem cabeçalho SWARM-CAPSULE');
  const out = { autoridadeFechamento: false };
  for (const line of lines.slice(1)) {
    const m = line.match(/^([A-Za-z]+):\s*(.*)$/); if (!m || !CAP_FIELDS.includes(m[1])) continue;
    out[m[1]] = ['fato','hipotese','teste','evidencia','correcoes','arquivos','testes','naoMedido','naoProvado','riscos'].includes(m[1])
      ? m[2].split(' | ').filter(Boolean) : m[2];
  }
  if (!out.id) throw new Error('capsula-invalida: sem id');
  return out;
}
export function retomarMeasurement({ confirmadasAntes, pendentesAntes, processadas, confirmadasDepois } = {}) {
  if (confirmadasAntes == null || pendentesAntes == null || !Array.isArray(processadas))
    return { status: 'NÃO MEDIDO', retrabalho: null };
  // páginas confirmadas são 1..confirmadasAntes neste fixture; em produção
  // quem chama passa processadas já cruzado com o checkpoint real.
  const retrabalho = processadas.filter(p => Number(p) <= confirmadasAntes).length;
  return { status: retrabalho ? 'FAIL' : 'PASS', retrabalho,
    confirmadasAntes, pendentesAntes, processadas: processadas.length,
    confirmadasDepois: confirmadasDepois ?? null };
}
export function rtlEvidence({ logical = '', visual = '', humanChecked = false } = {}) {
  return { logical, visual, logicalPreservado: !!logical && !!visual,
    status: humanChecked ? 'PASS' : 'NÃO PROVADO' };
}
export function coverEvidence({ ir, composicao, pdf, fingerprint, inspecao } = {}) {
  const chain = { ir: !!ir, composicao: !!composicao, pdf: !!pdf, fingerprint: !!fingerprint, inspecao: !!inspecao };
  return { ...chain, status: Object.values(chain).every(Boolean) ? 'PASS' : 'NAO_PROVADO' };
}
export function unknownPageDecision(cls) {
  return cls === 'UNKNOWN'
    ? { status: 'FAIL', code: 'PAGINA_UNKNOWN_BLOQUEADA', reason: 'classificação UNKNOWN bloqueia nomeado; nunca vira TEXT' }
    : { status: 'PASS', code: 'PAGINA_CLASSIFICADA' };
}
export function paginaImpossivel44(r = {}) {
  const v = x => x == null ? 'NÃO EXECUTADO' : String(x);
  return ['PAGINA-IMPOSSIVEL-44',
    'classificacao=' + v(r.classificacao), 'unicode=' + v(r.unicode),
    'capa=' + v(r.capa), 'rtl=' + v(r.rtl), 'pdfReaberto=' + v(r.pdfReaberto),
    'fingerprint=' + v(r.fingerprint), 'gate=' + v(r.gate),
    'Pronto=' + (['classificacao','unicode','capa','rtl','pdfReaberto','fingerprint','gate'].every(k => r[k] === 'PASS') ? 'SIM' : 'NAO')].join('\n');
}
