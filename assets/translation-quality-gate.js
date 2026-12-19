// translation-quality-gate.js — portão determinístico de qualidade da
// tradução (17/12/2026). Tradução neural parcialmente traduzida
// (inglês + português misturado) não entra na diagramação: o QA acusa
// e o loop de reparo corrige; persistindo, o gate barra a exportação.
// Sem rede, sem chave, sem LLM juiz: só medição local. Não prova que
// a tradução está certa — reprova mistura/cópia/vazio/marcador e
// declara NÃO PROVADO quando o trecho é curto demais para decidir.

const strip = t => String(t || '')
  .replace(/<!--[^>]*-->/g, ' ')
  .replace(/\[N\. do T\.:[^\]]*\]/gi, ' ')
  .replace(/`[^`\n]+`/g, ' ')
  .replace(/https?:\/\/\S+/g, ' ');
const body = t => strip(t).replace(/\s+/g, ' ').trim();
const fold = t => body(t).toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');
const langKey = v => fold(v).split(/[^a-z]+/).filter(Boolean)[0] || '';
const LANG = { ingles: 'en', english: 'en', en: 'en', portugues: 'pt', pt: 'pt',
  espanhol: 'es', espanol: 'es', spanish: 'es', es: 'es', guarani: 'gn', gn: 'gn',
  pashto: 'ps', ps: 'ps', panjabi: 'pa', punjabi: 'pa', pa: 'pa', urdu: 'ur', ur: 'ur',
  sindhi: 'sd', sd: 'sd', dari: 'prs', prs: 'prs', saraiki: 'skr', skr: 'skr', balochi: 'bal', bal: 'bal' };
const lang = v => LANG[langKey(v)] || langKey(v).slice(0, 2);

// Inglês comum fora da lista fechada antiga do QA/gate (go, home,
// need...): é onde a mistura neural escapava. Homógrafos do português
// ficam fora (come, do, no, a, as, me, se, via, real, local, final).
// Os que estão na lista inglesa mas são português correto na forma
// dobrada (serve, só->so, divide, capital, rádio->radio, material,
// natural, decide, gás->gas, metal, ideia->idea, área->area, face,
// time, once, case, dance, imagine, complete, general, numeral,
// prove, force, tire) só contam como resíduo fora do destino pt:
// página limpa reprovou por "serve, so" na prova do PDF real.
const PT_HOMOGRAPHS = new Set(('serve so divide dance material general ' +
  'capital radio imagine complete time case once idea face area numeral ' +
  'gas metal natural decide tire prove force').split(' '));
const EN_COMMON = new Set(('the and with from this that when your you are for not is was were ' +
  'have has will would can could should into over under between through about after before ' +
  'there their they them than then what which while who whom been being does did each other ' +
  'some more most only also just like made take came see know get give find tell work call ' +
  'try ask need feel become leave put mean keep let begin seem help talk turn start show ' +
  'hear play run move live bring happen write provide sit stand lose pay meet include ' +
  'continue set learn change lead understand watch follow stop create speak read allow add ' +
  'spend grow open walk win offer remember love consider appear buy wait serve die send ' +
  'build stay fall cut reach kill remain go goes going gone home back away out up down off ' +
  'again still already always never ever very much many few own same too really now here ' +
  'where why how all any both because but if or so than until while upon within without ' +
  'toward towards across behind beyond plus except around among along following across ' +
  'door house world large blue green black white red night day man woman child people ' +
  'time year way thing hand part eye place week case point government company system ' +
  'question night play point mother answer found study still learn should world high ' +
  'every near add food between own below country plant last school father keep tree ' +
  'never start city earth light thought head under story saw left few while might close ' +
  'something seem next hard open example begin life always those both paper together got ' +
  'group often run important children side feet car mile night walk white sea began grow ' +
  'took river four carry state once book hear stop without second later miss idea enough ' +
  'eat face watch far indian really almost let above girl sometimes mountain cut young ' +
  'talk soon list song being leave family body music color stand sun questions fish area ' +
  'mark dog horse birds problem complete room knew since ever piece told usually didnt ' +
  'friends easy heard order red door sure become top ship across today during short ' +
  'better best however low hours black products happened whole measure remember early ' +
  'waves reached listen wind rock space covered fast several hold himself toward five ' +
  'step morning passed vowel true hundred against pattern numeral table north slowly ' +
  'money map busy pulled draw voice seen cold cried plan notice south sing war ground ' +
  'fall king town unit figure certain field travel wood fire upon done english road half ' +
  'ten fly gave box finally wait correct oh quickly person became produce fact street ' +
  'inch multiply nothing course stay wheel full force blue object decide surface deep ' +
  'moon island foot system busy test record boat common gold possible plane stead dry ' +
  'wonder laugh thousand ago ran check game shape equate hot miss brought heat snow tire ' +
  'bring yes distant fill east paint language among grand ball yet wave drop heart present ' +
  'heavy dance engine position arm wide sail material size vary settle speak weight general ' +
  'ice matter circle pair include divide syllable felt perhaps pick sudden count square ' +
  'reason length represent art subject region energy hunt probable bed brother egg ride ' +
  'cell believe fraction forest sit race window store summer train sleep prove lone leg ' +
  'exercise wall catch mount wish sky board joy winter sat written wild instrument kept ' +
  'glass grass cow job edge sign visit past soft fun bright gas weather month million bear ' +
  'finish happy hope flower clothe strange gone jump baby eight village meet root buy ' +
  'raise solve metal whether push seven paragraph third shall held hair describe cook ' +
  'either result burn hill safe cat century consider type law bit coast copy phrase silent ' +
  'tall sand soil roll temperature finger industry value fight lie beat excite natural view ' +
  'sense capital wont chair danger fruit rich thick soldier process operate practice separate ' +
  'difficult doctor please protect noon whose locate ring character insect caught period ' +
  'indicate radio spoke atom human history effect electric expect crop modern element hit ' +
  'student corner party supply whose imagine provide agree thus capital wont chair danger ' +
  'damage armor weapon character chapter scene setting players equipment skills attributes').split(' '));

export function translationQualityGate({ source = '', translation = '',
  sourceLanguage = '', targetLanguage = '', glossary = [], neutralTerms = [] } = {}) {
  const src = body(source), dst = body(translation);
  const base = { sourceLanguage: lang(sourceLanguage) || null,
    targetLanguage: lang(targetLanguage) || null,
    residualSourceRatio: 0, targetRatio: null };
  const fail = (reason, issues) => ({ ok: false, status: 'reparo', reason,
    issues, action: 'repair-translation', ...base });
  if (!/\p{L}/u.test(src) && !/\p{L}/u.test(dst))
    return { ok: true, status: 'nao-provado', reason: 'sem-letras',
      issues: [], action: 'seguir', ...base };
  if (!dst) return fail('empty', ['Tradução vazia com fonte real.']);
  const nums = t => (String(t).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660)
    .replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0)
    .match(/\d+(?:[.,]\d+)?/g) || []).map(n => n.replace(',', '.')).sort();
  const srcNums = nums(src), dstNums = nums(dst);
  const big = a => a.filter(n => Math.abs(Number(n)) >= 100);
  if ((/[\u0660-\u0669\u06F0-\u06F9]/.test(src + dst) &&
       srcNums.length && srcNums.join('|') !== dstNums.join('|')) ||
      (base.sourceLanguage && big(srcNums).length && big(srcNums).join('|') !== big(dstNums).join('|')))
    return fail('numbers-mismatch',
      [`Números divergem: fonte ${srcNums.join(', ')} × tradução ${dstNums.join(', ') || 'nenhum'}.`]);
  const srcNeg = base.sourceLanguage === 'en' ? /\b(not|never|no|none|nobody|nothing)\b/i
    : base.sourceLanguage === 'es' ? /\b(no|nunca|jamás|jamas|nadie|nada)\b/i
    : base.sourceLanguage === 'pt' ? /\b(não|nao|nunca|jamais|nem|ninguém|ninguem|nada)\b/i
    : /\b(não|nao|nunca|jamais|nem|not|never)\b/i;
  const dstNeg = /(نہیں|نہ|مت|نه|مه)/.test(dst) ||
    /\b(não|nao|nunca|jamais|jamás|jamas|nem|not|never|no|none|nobody|nothing|nadie|nada|ninguém|ninguem)\b/i.test(dst);
  if (base.targetLanguage !== 'gn' && srcNeg.test(src) && !dstNeg)
    return fail('negation-missing', ['Negação da fonte sem correspondente na tradução.']);
  if (/<<<\/?(?:FONTE|TRADUCAO)>>>|⟦TXL*\d+⟧|\[(?:tradu[çc][ãa]o|texto traduzido)[^\]]*\]/i.test(translation))
    return fail('internal-marker', ['Marcador interno vazou na tradução.']);

  const sameLang = base.sourceLanguage && base.targetLanguage &&
    base.sourceLanguage === base.targetLanguage;
  const words = fold(dst).match(/[a-z][a-z']*/g) || [];

  // Glossário: termo obrigatório que some é defeito nomeado; termo
  // mantido de propósito não conta como resíduo.
  const kept = new Set();
  const issues = [];
  for (const term of glossary || []) {
    const original = String(term?.original || '').trim();
    const translated = String(term?.translation || '').trim();
    if (!original || !translated) continue;
    if (fold(original) === fold(translated)) kept.add(fold(translated));
    else if (fold(src).includes(fold(original)) && !fold(dst).includes(fold(translated)))
      issues.push(`Termo obrigatório não usado: ${original} = ${translated}.`);
  }
  for (const t of neutralTerms || []) if (t) kept.add(fold(t));
  if (issues.length) return fail('glossary-missing', issues);

  if (!sameLang) {
    // Segmento copiado: frase do original (>=25 caracteres) dentro da
    // tradução, mesmo curta demais para o piso antigo de 120.
    const dstFold = fold(dst);
    for (const sentence of src.split(/(?<=[.!?…])\s+|\n+/)) {
      const clean = fold(sentence);
      if (clean.length >= 25 && dstFold.includes(clean) &&
          /[a-z]{3,}\s+[a-z]{2,}\s+[a-z]{2,}/.test(clean))
        return fail('copied-segment',
          [`Segmento sem traduzir dentro da tradução: “${body(sentence).slice(0, 80)}”.`]);
    }
    // Mistura: inglês comum repetido/distinto no destino que não é
    // inglês. Um token só pode ser nome/termo; dois já é mistura.
    // Grok-06: vale também com origem não-inglesa (japonês→português
    // misturado aprovava porque o teste só rodava com origem en).
    if (base.targetLanguage !== 'en') {
      // Nome próprio capitalizado (D6 System, Wizards of the Coast)
      // não é mistura: token Capitalizado fora de início de frase e
      // conector curto entre nomes próprios ficam fora da conta.
      const toks = [...dst.matchAll(/[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ']*/g)]
        .map(m => ({ raw: m[0], w: fold(m[0]),
          cap: /^[A-ZÀ-Ö][a-zà-öø-ÿ]+$/.test(m[0]),
          allCap: /^[A-ZÀ-Ö]{2,}$/.test(m[0]),
          start: m.index === 0 || /[.!?…]\s*$/.test(dst.slice(0, m.index)) }));
      const hits = toks.filter((t, i) => EN_COMMON.has(t.w) && !kept.has(t.w) &&
        !(base.targetLanguage === 'pt' && PT_HOMOGRAPHS.has(t.w)) &&
        !(t.cap && !t.start) &&
        !(t.allCap && (toks[i - 1]?.allCap || toks[i + 1]?.allCap || toks[i + 1]?.cap)) &&
        !(['the', 'of'].includes(t.w) && (toks[i - 1]?.cap || toks[i - 1]?.w === 'of') && toks[i + 1]?.cap))
        .map(t => t.w);
      const distinct = [...new Set(hits)];
      base.residualSourceRatio = words.length
        ? Math.round(hits.length / words.length * 1000) / 1000 : 0;
      if (distinct.length >= 2 || hits.length >= 3)
        return fail('mixed-language',
          [`Tradução misturada (resíduo da língua de origem: ${distinct.slice(0, 8).join(', ')}): traduzir o trecho inteiro, sem deixar frase/palavra no original.`]);
    }
  }

  // Truncada grosseira entre línguas de tamanho parecido (en/pt/es):
  // só acusa colapso, nunca expansão nem língua compacta de origem.
  if (src.length > 300 && ['en', 'pt', 'es'].includes(base.sourceLanguage) &&
      ['en', 'pt', 'es', 'gn'].includes(base.targetLanguage)) {
    base.targetRatio = Math.round(dst.length / src.length * 1000) / 1000;
    if (base.targetRatio < 0.3)
      return fail('truncated',
        [`Tradução curta demais (${Math.round(base.targetRatio * 100)}% do original): suspeita de truncamento/omissão.`]);
  }

  if (words.length < 4)
    return { ok: true, status: 'nao-provado', reason: 'curto-demais',
      issues: [], action: 'revisao-humana', ...base };
  return { ok: true, status: 'aprovada', reason: null, issues: [],
    action: 'seguir', ...base };
}
