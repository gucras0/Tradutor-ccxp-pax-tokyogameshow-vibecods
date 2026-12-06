// Concordância final em português ao redor dos termos do glossário.
//
// Além do artigo/possessivo colado no termo, corrige a janela inteira do
// sintagma: determinantes e adjetivos antes (com distância), adjetivo e
// particípio depois, predicativo após cópula/relativo, pronome de retomada,
// singular/plural (inclusive numerais que forçam o plural do termo) e
// maiúsculas de título/tabela. Só mexe em palavra de classe conhecida ou
// particípio regular em posição segura — o que está certo fica intacto, e
// cada correção volta listada para o relatório.

const PAIRS = [
  ['o', 'a'], ['os', 'as'], ['um', 'uma'], ['uns', 'umas'],
  ['do', 'da'], ['dos', 'das'], ['no', 'na'], ['nos', 'nas'],
  ['ao', 'à'], ['aos', 'às'], ['pelo', 'pela'], ['pelos', 'pelas'],
  ['seu', 'sua'], ['seus', 'suas'], ['meu', 'minha'], ['meus', 'minhas'],
  ['teu', 'tua'], ['teus', 'tuas'], ['nosso', 'nossa'], ['nossos', 'nossas'],
  ['este', 'esta'], ['estes', 'estas'], ['esse', 'essa'], ['esses', 'essas'],
  ['aquele', 'aquela'], ['aqueles', 'aquelas'],
  ['ele', 'ela'], ['eles', 'elas'], ['dele', 'dela'], ['deles', 'delas'],
  ['nele', 'nela'], ['neles', 'nelas'], ['este', 'esta'],
  ['todo', 'toda'], ['todos', 'todas'], ['outro', 'outra'], ['outros', 'outras'],
  ['mesmo', 'mesma'], ['mesmos', 'mesmas'], ['próprio', 'própria'], ['próprios', 'próprias'],
  ['algum', 'alguma'], ['alguns', 'algumas'], ['nenhum', 'nenhuma'],
  ['vários', 'várias'], ['muitos', 'muitas'], ['poucos', 'poucas'],
  ['ambos', 'ambas'], ['dois', 'duas'], ['certo', 'certa'], ['certos', 'certas']
];
const GENDERED = new Map();
for (const [m, f] of PAIRS) { GENDERED.set(m, { m, f }); GENDERED.set(f, { m, f }); }
const PLURAL_OF = new Map([['o', 'os'], ['a', 'as'], ['um', 'uns'], ['uma', 'umas'],
  ['do', 'dos'], ['da', 'das'], ['no', 'nos'], ['na', 'nas'], ['ao', 'aos'], ['à', 'às'],
  ['pelo', 'pelos'], ['pela', 'pelas'], ['seu', 'seus'], ['sua', 'suas'],
  ['meu', 'meus'], ['minha', 'minhas'], ['teu', 'teus'], ['tua', 'tuas'],
  ['nosso', 'nossos'], ['nossa', 'nossas'], ['este', 'estes'], ['esta', 'estas'],
  ['esse', 'esses'], ['essa', 'essas'], ['aquele', 'aqueles'], ['aquela', 'aquelas'],
  ['ele', 'eles'], ['ela', 'elas'], ['dele', 'deles'], ['dela', 'delas'],
  ['nele', 'neles'], ['nela', 'nelas'], ['todo', 'todos'], ['toda', 'todas'],
  ['outro', 'outros'], ['outra', 'outras'], ['mesmo', 'mesmos'], ['mesma', 'mesmas'],
  ['próprio', 'próprios'], ['própria', 'próprias'], ['algum', 'alguns'], ['alguma', 'algumas'],
  ['nenhum', 'nenhuns'], ['nenhuma', 'nenhumas'], ['certo', 'certos'], ['certa', 'certas']]);
const SINGULAR_OF = new Map([...PLURAL_OF].map(([s, p]) => [p, s]));

// Adjetivos com flexão -o/-a comuns em RPG (radical sem a vogal final).
const ADJ_STEMS = new Set(('médi máxim mínim nov antig poderos frac fortíssim rápid lent alt baix long curt ' +
  'pesad levíssim grandíssim pequen enormíssim próxim últim primeir segund terceir quart quint sext sétim oitav non décim ' +
  'únic dupl tripl complet inteir chei vazi abert fechad limpo suj sec molhad quent fri morn dur maci ásper lis ' +
  'afiado ceg brilhos escu clar vermelh pret branc dourad pratead enferrujad blindad reforçad encantad amaldiçoad ' +
  'sagrad profan divin human mecânic elétric químic térmic sonor luminoso silencios perigos segur insegur ' +
  'rar comum incomum especialíssim normalíssim estranh conhecid desconhecid visívelíssim invisívelíssim ' +
  'ativ inativ viv mort ferid curad envenenad paralisad atordoad ceg surd mud louco são').split(' ')
  .map(w => w.replace(/[oa]$/, '')));
const INVARIANT = new Set(['grande', 'grandes', 'leve', 'leves', 'forte', 'fortes', 'livre', 'livres',
  'simples', 'capaz', 'capazes', 'feliz', 'felizes', 'difícil', 'difíceis', 'fácil', 'fáceis',
  'visível', 'visíveis', 'invisível', 'invisíveis', 'possível', 'possíveis', 'impossível', 'impossíveis',
  'especial', 'especiais', 'normal', 'normais', 'mortal', 'mortais', 'letal', 'letais', 'final', 'finais',
  'total', 'totais', 'geral', 'gerais', 'igual', 'iguais', 'maior', 'maiores', 'menor', 'menores',
  'melhor', 'melhores', 'pior', 'piores', 'superior', 'superiores', 'inferior', 'inferiores']);
const ADVERBS = new Set(['muito', 'bem', 'mais', 'tão', 'quase', 'já', 'ainda', 'não', 'totalmente', 'completamente']);
const COPULAS = new Map([['é', 'são'], ['foi', 'foram'], ['era', 'eram'], ['está', 'estão'],
  ['estava', 'estavam'], ['ficou', 'ficaram'], ['parece', 'parecem'], ['continua', 'continuam'],
  ['permanece', 'permanecem'], ['segue', 'seguem'], ['será', 'serão'], ['seria', 'seriam']]);
const COPULA_SG = new Map([...COPULAS].map(([s, p]) => [p, s]));
const PLURAL_QUANTIFIERS = new Set(['vários', 'várias', 'muitos', 'muitas', 'poucos', 'poucas',
  'alguns', 'algumas', 'ambos', 'ambas', 'dois', 'duas', 'três', 'quatro', 'cinco', 'seis',
  'sete', 'oito', 'nove', 'dez', 'todos', 'todas']);
const SINGULAR_QUANTIFIERS = new Set(['um', 'uma', 'cada', 'qualquer', 'nenhum', 'nenhuma']);

function matchCase(replacement, matched) {
  if (!matched) return replacement;
  if (matched === matched.toUpperCase() && matched !== matched.toLowerCase()) return replacement.toUpperCase();
  if (matched[0] === matched[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

export function pluralizeWord(word) {
  const w = word.toLowerCase();
  if (/ão$/.test(w)) return w.replace(/ão$/, 'ões');
  if (/ã$/.test(w)) return w + 's';
  if (/m$/.test(w)) return w.replace(/m$/, 'ns');
  if (/[rz]$/.test(w)) return w + 'es';
  if (/l$/.test(w)) return w.replace(/l$/, 'is');
  if (/[aeiouáéíóúâêôãõ]$/.test(w)) return w + 's';
  return w + 's';
}

function pluralVariant(translation) {
  const words = translation.split(/\s+/);
  if (words.length === 1) return pluralizeWord(words[0]);
  const out = [...words];
  out[0] = pluralizeWord(words[0]);
  // "Canhão de Trilho" → só o núcleo pluraliza; "Tensão Máxima" → os dois.
  if (!/^(de|da|do|das|dos|em|para|com)$/i.test(words[1])) {
    out[out.length - 1] = pluralizeWord(words[words.length - 1]);
  }
  return out.join(' ');
}

function isParticiple(w) {
  return /(ado|ada|ados|adas|ido|ida|idos|idas)$/.test(w) && w.length >= 5 &&
    !['cuidado', 'estado', 'lado', 'mercado', 'recado', 'dado', 'fado', 'vida', 'comida', 'bebida', 'saída', 'entrada', 'estrada'].includes(w);
}
function isAdjective(w) {
  if (INVARIANT.has(w) || isParticiple(w)) return true;
  const stem = w.replace(/(os|as|o|a)$/, '');
  return /(o|a|os|as)$/.test(w) && ADJ_STEMS.has(stem);
}
function flexWord(word, gender, number) {
  const w = word.toLowerCase();
  let out = w;
  const pair = GENDERED.get(w);
  if (pair) out = gender === 'f' ? pair.f : pair.m;
  else if (INVARIANT.has(w)) out = w;
  else if (/(os|as)$/.test(w)) out = w.slice(0, -2) + (gender === 'f' ? 'as' : 'os');
  else if (/(o|a)$/.test(w)) out = w.slice(0, -1) + (gender === 'f' ? 'a' : 'o');
  // número
  const isPlural = /s$/.test(out) && !['mais', 'mas'].includes(out);
  if (number === 'pl' && !isPlural) out = PLURAL_OF.get(out) || pluralizeWord(out);
  if (number === 'sg' && isPlural) out = SINGULAR_OF.get(out) || out.replace(/s$/, '');
  return matchCase(out, word);
}

function tokenize(text) {
  const tokens = [];
  const re = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*|\d+(?:[.,]\d+)?/g;
  let m;
  while ((m = re.exec(text))) tokens.push({ word: m[0], lower: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length });
  return tokens;
}
const gap = (text, a, b) => text.slice(a.end, b.start); // pontuação entre tokens

export function correctConcordance(text, glossary = []) {
  const source = String(text || '');
  const terms = (Array.isArray(glossary) ? glossary : [])
    .filter(t => t && t.translation && ['m', 'f', 'masculino', 'feminino'].includes(String(t.gender || '').toLowerCase()))
    .map(t => ({ translation: String(t.translation), gender: String(t.gender).toLowerCase().startsWith('f') ? 'f' : 'm' }))
    .sort((a, b) => b.translation.length - a.translation.length);
  if (!terms.length || !source) return { text: source, corrections: [] };

  const tokens = tokenize(source);
  const edits = []; // {start,end,to,kind,term}
  const used = new Set();
  const addEdit = (start, end, to, kind, term) => {
    const from = source.slice(start, end);
    if (from === to) return;
    if (edits.some(e => start < e.end && end > e.start)) return;
    edits.push({ start, end, from, to, kind, term: term.translation });
  };
  const flexToken = (tok, gender, number, kind, term) =>
    addEdit(tok.start, tok.end, flexWord(tok.word, gender, number), kind, term);

  // Ocorrências dos termos (singular e plural gerado), sem sobreposição.
  const occurrences = [];
  for (const term of terms) {
    for (const [variant, number] of [[term.translation, 'sg'], [pluralVariant(term.translation), 'pl']]) {
      const words = variant.toLowerCase().split(/\s+/);
      for (let i = 0; i + words.length <= tokens.length; i++) {
        if (words.some((w, j) => tokens[i + j].lower !== w)) continue;
        if (words.some((_, j) => used.has(i + j))) continue;
        // tokens do termo têm que ser vizinhos (só espaço entre eles)
        if (words.some((_, j) => j && !/^\s+$/.test(gap(source, tokens[i + j - 1], tokens[i + j])))) continue;
        words.forEach((_, j) => used.add(i + j));
        occurrences.push({ term, number, from: i, to: i + words.length - 1 });
      }
    }
  }
  occurrences.sort((a, b) => a.from - b.from);

  for (const occ of occurrences) {
    const { term } = occ;
    let number = occ.number;
    const before = tokens[occ.from - 1];
    // Numeral/quantificador força o número do termo.
    if (before && ((/^\d+$/.test(before.word) && Number(before.word) > 1) || PLURAL_QUANTIFIERS.has(before.lower)) && number === 'sg') {
      addEdit(tokens[occ.from].start, tokens[occ.to].end,
        matchCase(pluralVariant(term.translation), source.slice(tokens[occ.from].start, tokens[occ.to].end)),
        'plural do termo', term);
      number = 'pl';
    } else if (before && SINGULAR_QUANTIFIERS.has(before.lower) && number === 'pl') {
      addEdit(tokens[occ.from].start, tokens[occ.to].end,
        matchCase(term.translation, source.slice(tokens[occ.from].start, tokens[occ.to].end)),
        'singular do termo', term);
      number = 'sg';
    }

    // Antes: janela do sintagma (determinantes/adjetivos, com distância).
    for (let i = occ.from - 1, steps = 0; i >= 0 && steps < 4; i--, steps++) {
      const tok = tokens[i];
      if (/[.!?;:|]/.test(gap(source, tok, tokens[i + 1]))) break;
      if (ADVERBS.has(tok.lower)) continue;
      if (GENDERED.has(tok.lower) || isAdjective(tok.lower)) {
        flexToken(tok, term.gender, number, 'antes do termo', term);
        // "a média do Canhão": a contração fecha o sintagma; não atravessa.
        if (/^(do|da|dos|das|no|na|nos|nas|ao|à|aos|às|pelo|pela|pelos|pelas)$/.test(tok.lower)) break;
        continue;
      }
      break;
    }

    const after = idx => tokens[idx];
    const safeAfterAdj = idx => {
      const next = tokens[idx + 1];
      if (!next) return true;
      const g = gap(source, tokens[idx], next);
      if (/[.!?;:|)\]]/.test(g) || /\n/.test(g)) return true;
      if (['e', 'ou', 'mas', 'que', 'de', 'da', 'do', 'em', 'no', 'na', 'para', 'com', 'por', 'pelo', 'pela',
        'ao', 'à', 'ontem', 'hoje', 'agora', 'aqui', 'ali', 'muito', 'bem', 'mais'].includes(next.lower) ||
        COPULAS.has(next.lower) || COPULA_SG.has(next.lower)) return true;
      // "Canhão de Trilho Média dispara" (rótulo) vs "média distância" (modifica o nome seguinte)
      if (/^[A-ZÀ-Ö]/.test(tokens[idx].word)) return true;
      return !['distância', 'altura', 'largura', 'velocidade', 'alcance', 'duração', 'frequência', 'capacidade', 'potência'].includes(next.lower) &&
        /(ou|am|em|ava|avam|ando|endo|indo|ará|erá|irá)$/.test(next.lower);
    };
    const fixAdjChain = startIdx => {
      let i = startIdx;
      if (tokens[i] && ADVERBS.has(tokens[i].lower)) i++;
      if (!tokens[i] || !isAdjective(tokens[i].lower) || !safeAfterAdj(i)) return;
      flexToken(tokens[i], term.gender, number, 'adjetivo/particípio depois', term);
      // "média e pesada"
      if (tokens[i + 1]?.lower === 'e' && tokens[i + 2] && isAdjective(tokens[i + 2].lower) && safeAfterAdj(i + 2)) {
        flexToken(tokens[i + 2], term.gender, number, 'adjetivo/particípio depois', term);
      }
    };

    const n1 = after(occ.to + 1);
    if (n1 && !/[.!?]/.test(gap(source, tokens[occ.to], n1))) {
      const complement = before && /^(do|da|dos|das|no|na|nos|nas|de)$/.test(before.lower) && tokens[occ.from - 2];
      if ((COPULAS.has(n1.lower) || COPULA_SG.has(n1.lower)) && !complement) {
        // verbo de ligação concorda em número; predicativo em gênero/número
        const right = number === 'pl' ? (COPULAS.get(n1.lower) || n1.lower) : (COPULA_SG.get(n1.lower) || n1.lower);
        addEdit(n1.start, n1.end, matchCase(right, n1.word), 'verbo de ligação', term);
        fixAdjChain(occ.to + 2);
      } else if (n1.lower === 'que') {
        let i = occ.to + 2;
        if (tokens[i] && (COPULAS.has(tokens[i].lower) || COPULA_SG.has(tokens[i].lower))) i++;
        fixAdjChain(i);
      } else if (['ele', 'ela', 'eles', 'elas'].includes(n1.lower) && /[,;:—-]/.test(gap(source, tokens[occ.to], n1))) {
        flexToken(n1, term.gender, number, 'pronome de retomada', term);
      } else {
        fixAdjChain(occ.to + 1);
      }
    }
  }

  // Pronome no começo da frase seguinte, se a frase anterior só tem um termo.
  const sentences = source.split(/(?<=[.!?])\s+/);
  let offset = 0;
  const sentenceSpans = sentences.map(s => { const span = { start: offset, end: offset + s.length }; offset += s.length + 1; return span; });
  for (let s = 1; s < sentenceSpans.length; s++) {
    const prevOcc = occurrences.filter(o => tokens[o.from].start >= sentenceSpans[s - 1].start && tokens[o.from].start < sentenceSpans[s - 1].end);
    if (prevOcc.length !== 1) continue;
    const first = tokens.find(t => t.start >= sentenceSpans[s].start && t.start < sentenceSpans[s].end);
    if (first && ['ele', 'ela', 'eles', 'elas'].includes(first.lower)) {
      flexToken(first, prevOcc[0].term.gender, prevOcc[0].number, 'pronome de retomada', prevOcc[0].term);
    }
  }

  edits.sort((a, b) => b.start - a.start);
  let out = source;
  for (const e of edits) out = out.slice(0, e.start) + e.to + out.slice(e.end);
  const corrections = edits.reverse().map(e => ({
    from: e.from, to: e.to, kind: e.kind, term: e.term,
    context: source.slice(Math.max(0, e.start - 30), Math.min(source.length, e.end + 30)).replace(/\s+/g, ' ').trim()
  }));
  return { text: out, corrections };
}

export function concordanceIssues(text = '', glossary = []) {
  return correctConcordance(text, glossary).corrections
    .map(c => `Concordância (${c.kind}): "${c.from}" → "${c.to}" junto de "${c.term}".`);
}

export function applyConcordance(texts = [], glossary = []) {
  const before = concordanceIssues(texts.join('\n'), glossary);
  const corrections = [];
  const corrected = texts.map(text => {
    const r = correctConcordance(text, glossary);
    corrections.push(...r.corrections);
    return r.text;
  });
  const after = concordanceIssues(corrected.join('\n'), glossary);
  return { texts: corrected, before, fixes: corrections.length, corrections, after, ok: after.length === 0 };
}

export function correctionsReport(corrections = []) {
  if (!corrections.length) return 'Correções de concordância: nenhuma.';
  return ['Correções de concordância:', ...corrections.map(c => `- ${c.kind}: "${c.from}" → "${c.to}" (${c.term}) em "…${c.context}…"` )].join('\n');
}
