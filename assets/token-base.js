// 1.1.197 Google IA (tokens/netcode): baseline por unidade atrás
// da flag tradutor-token-base-v1, desligada por padrão (?tokenbase=1
// liga, =0 desliga). Um token não carrega um livro; economia só é
// real medindo entrada+saída+retries na mesma unidade com
// qualidade aprovada. Este módulo só lê o usage que o provedor já
// devolve na resposta: zero chamada extra, zero contagem remota,
// nada de texto/chave/nome. Flag nunca desliga pending,
// confirmação pós-gravação nem livro restrito no aparelho.
export function tokenBaseEnabled(search = '', stored = null) {
  try {
    const v = new URLSearchParams(search).get('tokenbase');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {}
  return stored === '1';
}

const num = (...vals) => {
  // LIC-267: token negativo, booleano ou texto vazio não é
  // medição — '' viraria 0 e true viraria 1 inventados.
  for (const v of vals) {
    if (v == null || typeof v === 'boolean') continue;
    if (typeof v === 'string' && !v.trim()) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return null;
};

// Normaliza usage de Gemini/OpenAI-compatível/Anthropic/Watson e
// do formato já normalizado (promptTokens...). Ausente continua
// ausente: sem nenhum campo, devolve null (desconhecido, não zero
// fingido). cachedTokens é subconjunto da entrada.
export function normalizeUsage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const cacheRead = num(raw.cache_read_input_tokens, raw.cachedContentTokenCount,
    raw.total_cached_tokens, raw.totalCachedTokens, raw.cached_tokens,
    raw.cachedTokenCount, raw.prompt_tokens_details?.cached_tokens,
    raw.input_tokens_details?.cached_tokens, raw.cachedTokens);
  // 16/12/2026: escrita de cache também é custo (OpenAI
  // cache_write_tokens, Anthropic cache_creation_input_tokens);
  // ausente fica null, nunca zero fingido.
  const cacheWriteTokens = num(raw.cache_creation_input_tokens,
    raw.cache_write_tokens, raw.input_tokens_details?.cache_write_tokens,
    raw.prompt_tokens_details?.cache_write_tokens, raw.cacheWriteTokens);
  const cacheWrite = cacheWriteTokens ?? 0;
  let input = num(raw.promptTokens, raw.promptTokenCount, raw.prompt_token_count,
    raw.prompt_tokens, raw.inputTokens, raw.input_tokens);
  // Anthropic: input_tokens é só a parte sem cache; entrada total
  // soma leitura+escrita de cache.
  if (raw.cache_read_input_tokens != null || raw.cache_creation_input_tokens != null)
    input = (input || 0) + (cacheRead || 0) + cacheWrite;
  const output = num(raw.outputTokens, raw.candidatesTokenCount,
    raw.candidates_token_count, raw.completion_tokens, raw.output_tokens);
  const thinking = num(raw.thinkingTokens, raw.thoughtsTokenCount,
    raw.thoughts_token_count, raw.thinking_tokens, raw.thinkingTokenCount,
    raw.completion_tokens_details?.reasoning_tokens);
  // OpenAI: reasoning já dentro de completion_tokens — não soma de
  // novo. Gemini: thoughtsTokenCount é separado, soma conforme usage.
  const thinkingInOutput = raw.completion_tokens_details?.reasoning_tokens != null
    || raw.thinkingInOutput === true;
  if (input == null && output == null && cacheRead == null) return null;
  // LIC-264: só cache medido não fabrica total 0.
  const hasSum = input != null || output != null || (!thinkingInOutput && thinking != null);
  const total = num(raw.totalTokens, raw.totalTokenCount, raw.total_token_count,
    raw.total_tokens) ?? (hasSum
    ? (input || 0) + (output || 0) + (thinkingInOutput ? 0 : (thinking || 0)) : null);
  return { inputTokens: input, outputTokens: output, usageIncomplete: input == null || output == null,
    cachedTokens: cacheRead, cacheWriteTokens, thinkingTokens: thinking ?? null, thinkingInOutput, totalTokens: total };
}

export function createTokenBaseline() {
  const attempts = [], skips = [], quality = new Map();
  return {
    record({ unit = 0, provider = '', model = '', usage = null, ok = true } = {}) {
      attempts.push({ unit, provider: String(provider || '').slice(0, 40),
        model: String(model || '').slice(0, 80), usage: normalizeUsage(usage), ok: !!ok });
    },
    recordSkip(unit = 0, reason = '') {
      skips.push({ unit, reason: String(reason || 'sem-ia').slice(0, 40) });
    },
    markQuality(unit = 0, ok = true) { quality.set(unit, !!ok); },
    summary() {
      // LIC-262 (Google05): campo nunca medido é null (nao-medido),
      // nunca 0 fingido — cache/pensamento ausentes não são zero.
      const sum = k => { const vals = attempts.map(a => a.usage?.[k])
        .filter(v => v != null && Number.isFinite(Number(v)));
        return vals.length ? vals.reduce((n, v) => n + Number(v), 0) : null; };
      const sumOk = ok => { const list = attempts.filter(a => a.ok === ok);
        const vals = list.map(a => a.usage?.totalTokens).filter(v => v != null);
        if (vals.length) return vals.reduce((n, v) => n + Number(v), 0);
        // LIC-263: categoria vazia com usage medido é 0 medido
        // (sem retry = retry 0); categoria com tentativa sem
        // usage segue null, nunca zero fingido.
        return !list.length && attempts.some(a => a.usage) ? 0 : null; };
      const skipReasons = {};
      for (const s of skips) skipReasons[s.reason] = (skipReasons[s.reason] || 0) + 1;
      return {
        attempts: attempts.length,
        okAttempts: attempts.filter(a => a.ok).length,
        failedAttempts: attempts.filter(a => !a.ok).length,
        usageKnown: attempts.filter(a => a.usage).length,
        usageUnknown: attempts.filter(a => !a.usage).length,
        usageIncomplete: attempts.filter(a => a.usage?.usageIncomplete).length,
        usefulTokens: sumOk(true),
        retryTokens: sumOk(false),
        inputTokens: sum('inputTokens'), outputTokens: sum('outputTokens'),
        cachedTokens: sum('cachedTokens'), cacheWriteTokens: sum('cacheWriteTokens'),
        thinkingTokens: sum('thinkingTokens'),
        totalTokens: sum('totalTokens'),
        skipped: skips.length, skipReasons,
        qualityOk: [...quality.values()].filter(Boolean).length,
        qualityBad: [...quality.values()].filter(v => !v).length,
        // LIC-266: unidades avaliadas nomeadas — paridade de
        // contagem sem ser a mesma unidade não prova economia.
        qualityUnits: [...quality.keys()],
        // LIC-270 (Sala labs143): misturar provedor com pensamento
        // dentro da saída e outro com pensamento separado não pode
        // zerar o pensamento cobrável do segundo. O resumo separa
        // o cobrável por tentativa; 'mixed' nomeia a mistura.
        thinkingBillableTokens: (() => {
          const measured = attempts.filter(a => a.usage?.thinkingTokens != null);
          if (!measured.length) return null;
          return measured.filter(a => !a.usage.thinkingInOutput)
            .reduce((n, a) => n + Number(a.usage.thinkingTokens), 0);
        })(),
        thinkingInOutput: (() => {
          const measured = attempts.filter(a => a.usage?.thinkingTokens != null);
          const inside = measured.some(a => a.usage.thinkingInOutput);
          const outside = measured.some(a => !a.usage.thinkingInOutput);
          return inside && outside ? 'mixed' : inside;
        })(),
        perUnit: attempts.map(a => ({ unit: a.unit, provider: a.provider,
          ok: a.ok, totalTokens: a.usage?.totalTokens ?? null })),
      };
    },
  };
}

// Economia só com gasto total menor (retries dentro), usage
// conhecido e qualidade sem cair. Qualquer outro caso: não é
// economia provada.
export function tokenBaselineVerdict(before = {}, after = {}, opts = {}) {
  const costMode = opts.paidTier === true && (opts.priceBefore || opts.priceAfter);
  if (!costMode && (!before.totalTokens || !after.totalTokens))
    return { economy: false, reason: 'sem baseline medido' };
  if (before.usageUnknown || after.usageUnknown || before.usageIncomplete || after.usageIncomplete)
    return { economy: false, reason: 'usage desconhecido/incompleto em tentativa' };
  if ((before.okAttempts ?? null) !== (after.okAttempts ?? null))
    return { economy: false, reason: 'okAttempts sem paridade (parcial não compara)' };
  if ((before.skipped || 0) !== (after.skipped || 0))
    return { economy: false, reason: 'puladas sem paridade (pular não é economizar)' };
  if (!(before.qualityOk > 0) || !(after.qualityOk > 0))
    return { economy: false, reason: 'qualidade humana não avaliada nos dois braços' };
  // LIC-266: mesma contagem em unidades diferentes não compara.
  if (Array.isArray(before.qualityUnits) || Array.isArray(after.qualityUnits)) {
    const bu = [...(before.qualityUnits || [])].map(String).sort();
    const au = [...(after.qualityUnits || [])].map(String).sort();
    if (bu.length !== au.length || bu.some((u, i) => u !== au[i]))
      return { economy: false, reason: 'unidades avaliadas sem paridade' };
  }
  if ((after.qualityBad || 0) > (before.qualityBad || 0) ||
      (after.qualityOk || 0) < (before.qualityOk || 0))
    return { economy: false, reason: 'qualidade caiu junto' };
  // LIC-266: com plano pago e preço declarado nos dois braços,
  // quem decide é o custo separado (cache/pensamento), não o
  // total bruto — cache maior pode custar menos com mesmo total.
  if (costMode) {
    const cb = tokenCostSummary(before, opts.priceBefore, { paidTier: true });
    const ca = tokenCostSummary(after, opts.priceAfter, { paidTier: true });
    if (cb.costUSD == null || ca.costUSD == null)
      return { economy: false, reason: 'custo sem preço conhecido nos dois braços' };
    if (ca.costUSD >= cb.costUSD)
      return { economy: false, reason: 'custo não caiu', costBeforeUSD: cb.costUSD, costAfterUSD: ca.costUSD };
    return { economy: true, reason: 'custo caiu com qualidade mantida',
      savedUSD: cb.costUSD - ca.costUSD, costBeforeUSD: cb.costUSD, costAfterUSD: ca.costUSD,
      usefulTokens: after.usefulTokens ?? null, retryTokens: after.retryTokens ?? null,
      totalTokens: after.totalTokens ?? null };
  }
  if (after.totalTokens >= before.totalTokens)
    return { economy: false, reason: 'gasto não caiu' };
  return { economy: true, reason: 'gasto caiu com qualidade mantida',
    savedTokens: before.totalTokens - after.totalTokens,
    usefulTokens: after.usefulTokens ?? null, retryTokens: after.retryTokens ?? null,
    totalTokens: after.totalTokens };
}

export function formatTokenBaseline(s = {}) {
  const skips = Object.entries(s.skipReasons || {})
    .map(([k, v]) => `${k}=${v}`).join(' ');
  const m = v => (s.usageKnown > 0 && v != null) ? v : 'nao-medido';
  return `token-base tentativas=${s.attempts || 0} falhas=${s.failedAttempts || 0} ` +
    `entrada=${m(s.inputTokens)} saida=${m(s.outputTokens)} ` +
    `cache=${m(s.cachedTokens)} pensamento=${m(s.thinkingTokens)} ` +
    `total=${m(s.totalTokens)} util=${m(s.usefulTokens)} retry=${m(s.retryTokens)} usageDesconhecido=${s.usageUnknown || 0} usageIncompleto=${s.usageIncomplete || 0} ` +
    `puladas=${s.skipped || 0}${skips ? ' (' + skips + ')' : ''} ` +
    `qualidadeOk=${s.qualityOk || 0} qualidadeRuim=${s.qualityBad || 0}`;
}

// LIC-265 (Google08 Q3): custo separado cached/thinking. Vetores
// de tokens sempre (null onde não medido); dólar só com plano
// pago declarado E preço conhecido E usage completo — Free Tier
// ou sem preço nunca vira economia em dinheiro inventada.
export function tokenCostSummary(usage, price = null, { paidTier = false } = {}) {
  const u = usage && typeof usage === 'object' ? usage : null;
  const vectors = {
    inputNormalTokens: u?.inputTokens != null
      ? Math.max(0, u.inputTokens - (u.cachedTokens || 0)) : null,
    cachedTokens: u?.cachedTokens ?? null,
    outputTokens: u?.outputTokens ?? null,
    thinkingTokens: u?.thinkingTokens ?? null,
    thinkingBillableTokens: u?.thinkingBillableTokens ?? null,
  };
  // LIC-267: token negativo/NaN ou cache maior que a entrada é
  // usage inválido — não vira dólar.
  const validTokens = [u?.inputTokens, u?.outputTokens, u?.cachedTokens, u?.thinkingTokens,
    u?.thinkingBillableTokens]
    .every(v => v == null || (typeof v === 'number' && Number.isFinite(v) && v >= 0));
  if (!validTokens || (u?.cachedTokens || 0) > (u?.inputTokens ?? Infinity))
    return { costUSD: null, reason: 'usage-invalido', vectors };
  if (!u || u.usageIncomplete || u.inputTokens == null || u.outputTokens == null)
    return { costUSD: null, reason: 'usage-incompleto-ou-ausente', vectors };
  if (!paidTier) return { costUSD: null, reason: 'nao-pago-ou-nao-declarado', vectors };
  // LIC-266: preço negativo/NaN não é preço; cache medido sem
  // preço de cache não cobra tarifa cheia inventada.
  const validRate = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (!price || !validRate(price.inputPer1M) || !validRate(price.outputPer1M))
    return { costUSD: null, reason: 'sem-preco-conhecido', vectors };
  if ((u.cachedTokens || 0) > 0 && !validRate(price.cachePer1M))
    return { costUSD: null, reason: 'sem-preco-cache', vectors };
  if (price.thinkingPer1M != null && !validRate(price.thinkingPer1M))
    return { costUSD: null, reason: 'sem-preco-pensamento', vectors };
  const cacheRate = validRate(price.cachePer1M) ? price.cachePer1M : 0;
  const thinkRate = validRate(price.thinkingPer1M) ? price.thinkingPer1M : price.outputPer1M;
  // LIC-270: resumo misto sem separação cobrável não vira dólar
  // chutado; com separação, só o pensamento fora da saída cobra.
  if (u.thinkingInOutput === 'mixed' && u.thinkingBillableTokens == null)
    return { costUSD: null, reason: 'pensamento-misto-sem-separacao', vectors };
  const thinkingBillable = u.thinkingBillableTokens != null
    ? u.thinkingBillableTokens
    : (u.thinkingInOutput ? 0 : (u.thinkingTokens || 0));
  const costUSD = (vectors.inputNormalTokens * price.inputPer1M
    + (u.cachedTokens || 0) * cacheRate
    + u.outputTokens * price.outputPer1M
    + thinkingBillable * thinkRate) / 1_000_000;
  return { costUSD, reason: 'ok', vectors };
}
