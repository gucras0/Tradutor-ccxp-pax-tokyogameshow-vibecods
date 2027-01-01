// SPDX-License-Identifier: AGPL-3.0-only
// G31: ponte deterministica entre proposta de IA/Qwen e o compositor.
// Patch externo auditado (26/12/2026): a IA pode sugerir LaTeX; este
// arquivo decide se entra no .tex. Detector != compilador; geometria
// nunca vem daqui. Preco ($10) nao e matematica; x = 10 e incerto.

const COMMANDS_MATH = new Set([
  'frac','dfrac','tfrac','sqrt','sum','prod','int','iint','iiint','oint',
  'lim','log','ln','sin','cos','tan','exp','min','max','alpha','beta',
  'gamma','delta','epsilon','theta','lambda','mu','nu','pi','rho',
  'sigma','tau','phi','omega','infty','pm','mp','times','cdot','div',
  'leq','geq','neq','approx','equiv','propto','in','notin','subset',
  'subseteq','cup','cap','emptyset','forall','exists','partial','nabla',
  'mathbf','mathrm','mathit','mathsf','mathbb','mathcal','operatorname',
  'text','left','right','big','Big','bigg','Bigg','overline','underline',
  'hat','vec','bar','tilde','dot','ddot','begin','end'
]);
const ENVS_MATH = new Set(['equation','equation*','align','align*','aligned',
  'gather','gather*','multline','multline*','displaymath','math','matrix',
  'pmatrix','bmatrix','Bmatrix','vmatrix','Vmatrix','cases','array','split']);
const DANGEROUS = /\\(?:input|include|includegraphics|write|write18|openout|openin|closeout|closein|catcode|usepackage|documentclass|newcommand|renewcommand|def|edef|gdef|xdef|let|csname|endcsname|directlua|latelua|luaexec|immediate|special|href|url|expandafter|noexpand)\b/i;

function balanced(s) {
  let depth = 0, escaped = false;
  for (const ch of String(s)) {
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth < 0) return false; }
  }
  return depth === 0 && !escaped;
}
function commandHits(s) {
  const out = [], re = /\\([A-Za-z]+)\b/g;
  let m; while ((m = re.exec(String(s)))) out.push(m[1]);
  return out;
}
const hasStrongSyntax = s => commandHits(s).some(c => COMMANDS_MATH.has(c));

export function validarLatexSeguro(latex = '') {
  const value = String(latex ?? '').normalize('NFC').trim();
  const erros = [];
  if (!value) erros.push('latex-vazio');
  if (value.length > 4000) erros.push('latex-longo-demais');
  if (DANGEROUS.test(value)) erros.push('latex-comando-perigoso');
  if (!balanced(value)) erros.push('latex-chaves-desbalanceadas');
  const comandos = commandHits(value);
  const fora = comandos.filter(c => !COMMANDS_MATH.has(c));
  if (fora.length) erros.push('latex-comando-fora-allowlist:' + [...new Set(fora)].join(','));
  for (const m of value.matchAll(/\\(?:begin|end)\{([^}]+)\}/g))
    if (!ENVS_MATH.has(m[1])) erros.push('latex-ambiente-proibido:' + m[1]);
  return { ok: erros.length === 0, erros, latex: value, comandos };
}

const preco = s => /^\s*\d+(?:[.,]\d+)?\s*(?:reais|euros|dolares)?\s*$/i.test(s);
function candidatoDollar(content) {
  const t = content.trim();
  if (!t || preco(t)) return false;
  if (/^\d/.test(t) && !/[\\^_]/.test(t)) return false; // $10 e $20
  return /[A-Za-z\\]/.test(t);
}

export function detectarLatex(texto = '') {
  const value = String(texto ?? '').normalize('NFC');
  if (!value.trim()) return { isLatex: false, confidence: 0, kind: 'text', reason: 'vazio' };
  if (DANGEROUS.test(value)) return { isLatex: false, confidence: 0, kind: 'unsafe', reason: 'comando-perigoso' };
  if (/\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)/.test(value))
    return { isLatex: true, confidence: 0.99, kind: 'math', reason: 'delimitador-matematico' };
  const dollar = value.match(/\$([^$\n]+)\$/);
  if (dollar && candidatoDollar(dollar[1]))
    return { isLatex: true, confidence: 0.95, kind: 'math', reason: 'inline-dollar' };
  if (hasStrongSyntax(value) && balanced(value) && validarLatexSeguro(value).ok)
    return { isLatex: true, confidence: 0.98, kind: 'math', reason: 'comando-matematico' };
  if (/\b[A-Za-z]\s*(?:\^|_|=)\s*[A-Za-z0-9{(]/.test(value))
    return { isLatex: false, confidence: 0.4, kind: 'incerto', reason: 'sintaxe-incerta-nao-destruir' };
  return { isLatex: false, confidence: 0.01, kind: 'text', reason: 'texto-comum' };
}

function scanDelimited(text) {
  const out = [];
  const re = /\\begin\{(equation\*?|align\*?|gather\*?|multline\*?)\}([\s\S]*?)\\end\{\1\}|\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$([^$\n]+)\$/g;
  let m, last = 0;
  while ((m = re.exec(text))) {
    const isDollar = m[6] !== undefined;
    if (isDollar && !candidatoDollar(m[6])) continue; // preco fica texto
    if (m.index > last) out.push({ kind: 'text', value: text.slice(last, m.index) });
    out.push({ kind: 'math', value: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: 'text', value: text.slice(last) });
  return out;
}

export function particionarTextoLatex(texto = '') {
  const text = String(texto ?? '').normalize('NFC');
  const out = [];
  for (const part of scanDelimited(text)) {
    if (part.kind === 'math') { out.push(part); continue; }
    const rest = part.value;
    let cursor = 0, m;
    const re = /\\(?:frac|dfrac|tfrac|sqrt|sum|prod|int|iint|iiint|oint|lim|alpha|beta|gamma|delta|epsilon|theta|lambda|mu|nu|pi|rho|sigma|tau|phi|omega|infty|mathbf|mathrm|mathit|mathbb|mathcal|operatorname|text)\b/g;
    while ((m = re.exec(rest))) {
      const start = m.index;
      let end = start + m[0].length;
      // consome grupos {...}, [...] e scripts ^x/_x seguidos
      for (;;) {
        let i = end;
        while (rest[i] === ' ') i++;
        if (rest[i] === '{' || rest[i] === '[') {
          const open = rest[i], close = open === '{' ? '}' : ']';
          let depth = 0;
          while (i < rest.length) {
            if (rest[i] === open) depth++;
            else if (rest[i] === close) { depth--; if (depth === 0) { i++; break; } }
            i++;
          }
          end = i; continue;
        }
        if ((rest[i] === '^' || rest[i] === '_') && /[A-Za-z0-9]/.test(rest[i + 1] || '')) {
          end = i + 2; continue;
        }
        break;
      }
      const candidate = rest.slice(start, end).trim();
      if (!validarLatexSeguro(candidate).ok) continue;
      if (start > cursor) out.push({ kind: 'text', value: rest.slice(cursor, start) });
      out.push({ kind: 'math', value: candidate });
      cursor = end; re.lastIndex = end;
    }
    if (cursor < rest.length) out.push({ kind: 'text', value: rest.slice(cursor) });
  }
  return out.filter(x => x.value !== '');
}

const ESCAPE_MAP = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}',
  '#': '\\#', '$': '\\$', '%': '\\%', '&': '\\&', '_': '\\_',
  '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
export function escapeTextoLatex(texto = '') {
  return String(texto ?? '').normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\\{}#$%&_~^]/g, c => ESCAPE_MAP[c])
    .replace(/\n/g, '\\\\ ');
}

function stripOuterMath(s) {
  const t = String(s).trim();
  const env = t.match(/^\\begin\{(equation\*?|align\*?|gather\*?|multline\*?|displaymath)\}([\s\S]*?)\\end\{\1\}$/i);
  if (env) return env[2].trim();
  if (t.startsWith('$$') && t.endsWith('$$')) return t.slice(2, -2).trim();
  if (t.startsWith('\\[') && t.endsWith('\\]')) return t.slice(2, -2).trim();
  if (t.startsWith('\\(') && t.endsWith('\\)')) return t.slice(2, -2).trim();
  if (t.startsWith('$') && t.endsWith('$') && t.length > 2) return t.slice(1, -1).trim();
  return t;
}

export function renderizarConteudoLatex(texto = '') {
  return particionarTextoLatex(texto).map(part => {
    if (part.kind === 'text') return escapeTextoLatex(part.value);
    const content = stripOuterMath(part.value);
    const display = /^\\begin\{|^\$\$|^\\\[/.test(part.value.trim());
    return validarLatexSeguro(content).ok
      ? (display ? `\\[${content}\\]` : `\\(${content}\\)`)
      : escapeTextoLatex(part.value);
  }).join('');
}

export function normalizarPropostaLatexIA(proposta = {}, meta = {}) {
  const latex = String(proposta.latex ?? '').trim();
  const sourceText = String(proposta.traducao ?? proposta.texto ?? '').normalize('NFC');
  const detect = detectarLatex(latex || sourceText);
  const candidate = latex || (detect.isLatex ? sourceText : '');
  const content = candidate ? stripOuterMath(candidate) : '';
  const valid = candidate ? validarLatexSeguro(content) : { ok: true, erros: [] };
  const confRaw = proposta.latexConfidence ?? proposta.confidence;
  return Object.freeze({
    regionId: proposta.id_regiao || proposta.id || meta.regionId || null,
    page: meta.page ?? proposta.page ?? null,
    kind: candidate && valid.ok ? 'math' : 'text',
    original: String(meta.original ?? proposta.texto ?? '').normalize('NFC'),
    text: sourceText,
    latex: candidate && valid.ok ? content : null,
    confidence: Number.isFinite(Number(confRaw)) && confRaw != null
      ? Math.max(0, Math.min(1, Number(confRaw))) : detect.confidence,
    source: proposta.source || meta.source || 'qwen-local',
    provenance: proposta.provenance || 'qwen-local',
    reason: proposta.reason || detect.reason,
    valid: !!valid.ok,
    errors: valid.erros || []
  });
}

export function conteudoDaRegiaoLatex(regiao = {}) {
  const ir = regiao.latexIR;
  if (ir?.kind === 'math' && ir.latex && validarLatexSeguro(ir.latex).ok)
    return `\\(${ir.latex}\\)`;
  return renderizarConteudoLatex(regiao.traducao ?? regiao.translation ?? '');
}
