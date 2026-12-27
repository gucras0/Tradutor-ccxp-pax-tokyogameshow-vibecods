// SPDX-License-Identifier: AGPL-3.0-only
// nllb-qwen-cascata.js — função NLLB + Qwen3 0.6B instalada
// (pedido do Gustavo, 23/12/2026). Auditoria honesta:
// - A pesquisa "One Pair Suffices" (ACL 2026) funde encoder NLLB
//   congelado + decoder Qwen com adaptadores treinados (~5,25B,
//   treino fora do aparelho). Isso NÃO cabe no Moto G15 4 GB nem
//   no navegador sem pesos treinados publicados — não fingimos.
// - O que instala aqui é a cascata sequencial provada em desenho:
//   NLLB-200 distilled 600M rascunha (200 línguas, frase curta),
//   DESCARREGA, e só então a Qwen3 0.6B GGUF revisa o rascunho
//   contra a fonte. Um motor residente por vez, nunca os dois.
// - Licenças: NLLB CC-BY-NC-4.0 (não comercial; o site é AGPL
//   sem venda, decisão do Gustavo) e Qwen Apache-2.0, wllama MIT.
//   Pesos baixam só com confirmação explícita de tamanho, como
//   já era nas rotas separadas. Campo no G15: NÃO PROVADO.
// - Fallback sempre nomeado: revisão inválida/falha mantém o
//   rascunho NLLB; NLLB falhando, Qwen traduz sozinha. Quem
//   trabalhou vai no resultado, nunca troca calada.

export const CASCATA_META = Object.freeze({
  nllb: Object.freeze({ modelo: 'Xenova/nllb-200-distilled-600M',
    licenca: 'CC-BY-NC-4.0', bytesAprox: 600 * 1024 * 1024,
    papel: 'rascunho' }),
  qwen: Object.freeze({ modelo: 'qwen3-0.6b-gguf',
    licenca: 'Apache-2.0', bytesAprox: 378 * 1024 * 1024,
    papel: 'revisao' }),
  residentesSimultaneos: 1,
  campo: 'nao-provado',
});

// Integradora 2: papel nomeado, residente nao fingido. Quem
// confirma residencia/descarregar e a sequencia real aguardada.
export function planoAlternanciaCascata({ motor = '', modo = '' } = {}) {
  const papel = { nllb: 'rascunho', qwen: 'revisa' }[motor];
  if (!papel || papel !== modo)
    throw Object.assign(new Error('motor-incompativel: NLLB rascunha, Qwen revisa'),
      { code: 'motor-incompativel' });
  return Object.freeze({ motorAtivo: motor, modo, unicoMotor: true,
    residente: null,
    proximo: motor === 'nllb' ? 'descarregar-aguardado' : 'revisar-e-descarregar' });
}
// Integradora 3: token nao e caractere. Estimativa conservadora
// (CJK ~1/caractere, resto 0.28) so decide chamar/repartir/revisao;
// tokensMedidos null. Fonte+rascunho+glossario+saida no orcamento.
const estimarTokens = t => { let n = 0;
  for (const c of String(t || ''))
    n += /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(c) ? 1 : 0.28;
  return Math.ceil(n); };
export function planoContextoRevisaoQwen({ fonte = '', rascunho = '',
    glossario = '', contextoTokens = 512 } = {}) {
  const promptTokensEstimados = 64 + estimarTokens(fonte) +
    estimarTokens(rascunho) + estimarTokens(glossario);
  const saidaTokensReservados = Math.max(32, Math.min(256,
    16 + estimarTokens(rascunho || fonte)));
  const cabe = promptTokensEstimados + saidaTokensReservados <= contextoTokens;
  return Object.freeze({ contextoTokens, promptTokensEstimados,
    saidaTokensReservados, cabe, tokensMedidos: null,
    estimativa: 'conservadora-nao-tokenizer-real',
    motivo: cabe ? null : 'contexto-estourado-sem-corte' });
}

// Integradora 5-7 auditada: objeto congelado externo nao prova
// passagem. Ordem real: checkpoint confirmado -> unload aguardado
// e confirmado -> proximo motor. Sem confirmacao, nada sobe junto
// e memoria liberada nao e fingida (null, nao medido).
export async function passagemEntreMotores({ gravarCheckpoint = null,
    descarregarAnterior = null } = {}) {
  const base = { ok: false, unicoMotor: true,
    checkpointConfirmado: false, motorAnteriorDescarregado: false,
    memoriaLiberadaMB: null };
  if (typeof gravarCheckpoint !== 'function' ||
      typeof descarregarAnterior !== 'function')
    return Object.freeze({ ...base, motivo: 'passagem-sem-checkpoint-ou-unload' });
  let confirmado = false;
  try { confirmado = await gravarCheckpoint() === true; } catch { confirmado = false; }
  if (!confirmado)
    return Object.freeze({ ...base,
      motivo: 'checkpoint-entre-motores-nao-confirmado' });
  let descarga;
  try { descarga = await descarregarAnterior(); }
  catch (e) { descarga = { confirmado: false,
    erro: String(e?.message || e).slice(0, 160) }; }
  if (descarga?.confirmado === false)
    return Object.freeze({ ...base, checkpointConfirmado: true,
      motivo: 'descarregar-nllb-nao-confirmado',
      erro: descarga.erro || null });
  return Object.freeze({ ok: true, motivo: null, unicoMotor: true,
    checkpointConfirmado: true, motorAnteriorDescarregado: true,
    memoriaLiberadaMB: null });
}
export async function fecharFluxoCascata({ janela = null,
    gravarCheckpoint = null, descarregarMotor = null } = {}) {
  const passagem = await passagemEntreMotores({
    gravarCheckpoint, descarregarAnterior: descarregarMotor });
  if (!passagem.ok)
    return Object.freeze({ ...passagem, parado: false,
      janelaDescarregada: false, fluxoConcluido: false });
  let liberadas = 0;
  if (janela && Array.isArray(janela.imagens)) {
    for (const img of janela.imagens) {
      try { img?.close?.(); img?.release?.(); liberadas++; } catch {}
    }
    janela.imagens = []; janela.carregada = false;
  }
  return Object.freeze({ ok: true, motivo: null, parado: true,
    checkpointConfirmado: true, motorDescarregado: true,
    janelaDescarregada: true, referenciasLiberadas: liberadas,
    fluxoConcluido: true, memoriaLiberadaMB: null });
}

const normalizarDigitos = t => String(t || '').normalize('NFKC')
  .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
  .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0));
const numeros = t => normalizarDigitos(t).match(/\d+(?:[.,]\d+)*/g) || [];

// Fenda dupla classica (25/12/2026): duas hipoteses comparadas
// por deterministico; divergencia critica nao escolhe sozinha,
// vai para revisao humana. Nao e computacao quantica.
const datas = t => normalizarDigitos(t)
  .match(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g) || [];
const nomes = t => [...String(t || '')
  .matchAll(/\b[A-ZÀ-Þ][\p{L}'-]+(?:\s+[A-ZÀ-Þ][\p{L}'-]+)*/gu)]
  .filter(m => m.index > 0 || m[0].includes(' ')).map(m => m[0]);
const multiconjuntoIgual = (a, b) => a.length === b.length &&
  [...a].sort().every((v, i) => v === [...b].sort()[i]);
export function compararHipoteses({ fonte = '', nllb = '', qwen = '',
    glossario = '' } = {}) {
  const divergencias = [];
  const pares = [
    ['numero', numeros(fonte), numeros(nllb), numeros(qwen)],
    ['data', datas(fonte), datas(nllb), datas(qwen)],
  ];
  for (const [tipo, f, a, b] of pares)
    if (!multiconjuntoIgual(a, b) || (f.length && !multiconjuntoIgual(f, a)) ||
        (f.length && !multiconjuntoIgual(f, b)))
      divergencias.push(Object.freeze({ tipo, fonte: f, nllb: a, qwen: b }));
  for (const nome of nomes(fonte))
    if (!String(nllb).includes(nome) || !String(qwen).includes(nome))
      divergencias.push(Object.freeze({ tipo: 'nome', nome,
        nllb: String(nllb).includes(nome), qwen: String(qwen).includes(nome) }));
  for (const e of entradasGlossario(glossario))
    if (String(fonte).toLowerCase().includes(e.original.toLowerCase()) &&
        (!String(nllb).toLowerCase().includes(e.traducao.toLowerCase()) ||
         !String(qwen).toLowerCase().includes(e.traducao.toLowerCase())))
      divergencias.push(Object.freeze({ tipo: 'glossario', termo: e.traducao }));
  const concorda = divergencias.length === 0;
  return Object.freeze({ concorda, divergencias: Object.freeze(divergencias),
    acao: concorda ? 'seguir' : 'revisao-humana',
    numeros: Object.freeze({ fonte: numeros(fonte), nllb: numeros(nllb), qwen: numeros(qwen) }),
    datas: Object.freeze({ fonte: datas(fonte), nllb: datas(nllb), qwen: datas(qwen) }) });
}

const entradasGlossario = glossario => String(glossario || '')
  .split(';').map(e => e.trim()).filter(Boolean).map(e => {
    const i = e.indexOf('=');
    return i < 0 ? null : { original: e.slice(0, i).trim(),
      traducao: e.slice(i + 1).trim(), entrada: e };
  }).filter(e => e?.original && e?.traducao);
// Integradora 8-9: glossario inteiro em toda chamada gasta
// prefill/calor. So termo cujo original aparece na fonte entra;
// prefixo estavel ajuda se o runtime reusar KV, mas cache de
// prefixo do wllama aqui e NAO PROVADO (sem API conferida).
export function glossarioRelevanteCascata(fonte = '', glossario = '') {
  const f = String(fonte || '').toLowerCase();
  return entradasGlossario(glossario)
    .filter(e => f.includes(e.original.toLowerCase()))
    .map(e => e.entrada).join('; ');
}
export function promptRevisaoQwen({ fonte = '', rascunho = '',
    origem = 'Japanese', destino = 'Brazilian Portuguese',
    glossario = '', reforcoMotivo = '' } = {}) {
  return '/no_think\nRevise the draft translation from ' + origem +
    ' to ' + destino + '. Fix meaning, names, numbers and fluency' +
    ' using the source. Preserve names, numbers and line breaks.' +
    ' Return only the revised translation in ' + destino +
    ', no explanation, no source text, no leftover source-language characters.' +
    (reforcoMotivo ? ' Previous revision was invalid (' + reforcoMotivo +
      '): fix that defect now.' : '') +
    (glossario ? ' Glossary: ' + glossario : '') +
    '\nSource:\n' + String(fonte) +
    '\nDraft:\n' + String(rascunho) +
    '\nRevised translation:';
}
// Integradora 8: montar prompt nao corta fonte por caracteres.
// Token != caractere: plano estimado decide; estourado devolve
// prompt null para fallback/revisao, fonte intacta.
export function montarPromptRevisaoQwen({ fonte = '', rascunho = '',
    origem = 'Japanese', destino = 'Brazilian Portuguese',
    glossario = '', contextoTokens = 512, reforcoMotivo = '' } = {}) {
  const glossarioUtil = glossarioRelevanteCascata(fonte, glossario);
  const plano = planoContextoRevisaoQwen(
    { fonte, rascunho, glossario: glossarioUtil, contextoTokens });
  return Object.freeze({ ...plano, glossarioUtil,
    prompt: plano.cabe ? promptRevisaoQwen({ fonte, rascunho, origem,
      destino, glossario: glossarioUtil, reforcoMotivo }) : null,
    fonteIntacta: true,
    cachePrefixo: 'prefixo-estavel-sem-prova-kv' });
}
// Integradora 9: retry so para saida invalida, teto duro de
// duas tentativas no total; valida nunca repete (calor/bateria).
export function planoRetryRevisaoQwen(validacao = {}, tentativa = 1) {
  const t = Math.max(1, Number(tentativa) || 1);
  return Object.freeze({ retry: validacao?.ok === false && t < 2,
    tentativa: t, maxTentativas: 2,
    motivo: validacao?.ok === false ? (validacao.motivo || 'invalida')
      : null });
}

// Revisão só entra se provar no determinístico: não vazia, não
// eco da fonte, sem resíduo CJK, números da fonte preservados e
// tamanho plausível contra o rascunho. Fora disso, rascunho fica.
export function validarRevisao(revisao, fonte, rascunho, destino='', glossario='',
    { politicaSfx = '', caben = null, maxCharsPorLinha = null } = {}) {
  const s = String(revisao || '').trim();
  if (!s) return { ok: false, motivo: 'vazia' };
  // 7 niveis Qwen (25/12/2026): pensamento e metadado interno
  // nunca sao traducao; linhas do rascunho se preservam. Falhou,
  // cascata mantem rascunho NLLB com motivo nomeado.
  if (/<\/?think>|(?:^|\s)\/?no_think\b/i.test(s))
    return { ok: false, motivo: 'think-vazado' };
  if (/\b(?:continuity|weak|kind|formatoRecebido|caixaBruta)\s*=/i.test(s))
    return { ok: false, motivo: 'metadado-vazado' };
  const linhasDe = t => String(t || '').trim().split(/\n+/).filter(Boolean);
  const linhasRev = linhasDe(s), linhasRasc = linhasDe(rascunho);
  if (linhasRev.length !== linhasRasc.length)
    return { ok: false, motivo: 'linhas-mudaram' };
  // Rascunho numerado (grupo de regioes): numeracao e contrato,
  // revisao sem numero ou com numero trocado nao entra.
  const numeroLinha = l => (String(l).match(/^\s*(\d+)\s*[.)\-:]/) || [])[1] || null;
  if (linhasRasc.some(l => numeroLinha(l)) &&
      linhasRev.some((l, i) => numeroLinha(l) !== numeroLinha(linhasRasc[i])))
    return { ok: false, motivo: 'numeracao-mudou' };
  if (s === String(fonte || '').trim())
    return { ok: false, motivo: 'eco-da-fonte' };
  const kana = (s.match(/[぀-ヿ]/g) || []).length;
  const han = (s.match(/[㐀-鿿]/g) || []).length;
  const lat = (s.match(/[A-Za-zÀ-ÿ]/g) || []).length;
  // Onomatopeia manter/desenhada com legenda no rodape (padrao de
  // Gustavo) fica fora do teste de japones: desenho intacto.
  const sfxMantida = /^(manter|desenhada)/i.test(String(politicaSfx || ''));
  if (!sfxMantida && !/japon|japanese/i.test(destino) && kana > 0)
    return { ok: false, motivo: 'residuo-japones' };
  if (!sfxMantida && !/japon|japanese|chin|chinese|corean|korean/i.test(destino) && lat > 0 && han > Math.max(2, lat / 4))
    return { ok: false, motivo: 'residuo-cjk' };
  // Cabe no destino medido: plano manda via callback ou teto por
  // linha; sem medida declarada, nao inventa limite.
  if (typeof caben === 'function' && !caben(linhasRev))
    return { ok: false, motivo: 'nao-cabe' };
  if (Number(maxCharsPorLinha) > 0 &&
      linhasRev.some(l => l.length > Number(maxCharsPorLinha)))
    return { ok: false, motivo: 'nao-cabe' };
  // Número inteiro, nunca pedaço. A fonte manda: número que só o
  // rascunho inventou pode ser corrigido pela revisão.
  const naRevisao = new Set(numeros(s)), naFonte = numeros(fonte);
  for (const n of naFonte.length ? naFonte : numeros(rascunho))
    if (!naRevisao.has(n)) return { ok: false, motivo: 'numero-perdido:' + n };
  for (const e of entradasGlossario(glossario))
    if (String(fonte || '').toLowerCase().includes(e.original.toLowerCase()) &&
        !s.toLowerCase().includes(e.traducao.toLowerCase()))
      return { ok: false, motivo: 'glossario-perdido:' + e.traducao };
  const base = Math.max(1, String(rascunho || '').length);
  if (s.length > base * 3 + 120)
    return { ok: false, motivo: 'tamanho-implausivel' };
  return { ok: true, motivo: 'ok' };
}

export async function cascataNllbQwen({ fonte = '', origem = 'Japanese',
    destino = 'Brazilian Portuguese', glossario = '',
    rascunhar, revisar, descarregarRascunho = async () => {},
    signal, onStage = () => {} } = {}) {
  if (typeof rascunhar !== 'function' || typeof revisar !== 'function')
    throw new Error('cascata NLLB+Qwen: rascunhar e revisar são obrigatórios; nada traduzido.');
  if (signal?.aborted) throw new Error('cascata NLLB+Qwen cancelada.');
  let rascunho = '';
  try {
    onStage('NLLB rascunhando neste aparelho…');
    rascunho = String(await rascunhar(fonte) || '').trim();
    if (!rascunho) throw new Error('rascunho vazio');
  } catch (e) {
    if (signal?.aborted) throw e;
    onStage('NLLB falhou (' + String(e?.message || e).slice(0, 120) +
      ') — fallback nomeado: Qwen3 0.6B sozinha.');
    const montado = montarPromptRevisaoQwen(
      { fonte, rascunho: '', origem, destino, glossario });
    if (!montado.cabe) throw e;
    const texto = String(await revisar(montado.prompt) || '').trim();
    if (!texto) throw e;
    return { texto, rascunho: '', quemTrabalhou: 'qwen06-sozinha-fallback-nllb-falhou' };
  }
  // Um residente por vez: unload aguardado E confirmado antes
  // da Qwen; falha nao sobe os dois juntos nem finge liberado.
  let descarga;
  try { descarga = await descarregarRascunho(); }
  catch (e) { descarga = { confirmado: false,
    erro: String(e?.message || e).slice(0, 160) }; }
  if (descarga?.confirmado === false)
    return { texto: rascunho, rascunho,
      quemTrabalhou: 'nllb-rascunho-fallback-descarregar-nllb-nao-confirmado',
      motivo: descarga.erro || 'descarregar-nao-confirmado' };
  if (signal?.aborted) throw new Error('cascata NLLB+Qwen cancelada.');
  const montado = montarPromptRevisaoQwen(
    { fonte, rascunho, origem, destino, glossario });
  if (!montado.cabe)
    return { texto: rascunho, rascunho,
      quemTrabalhou: 'nllb-rascunho-fallback-contexto-estourado-sem-corte',
      motivo: montado.motivo, planoContexto: montado };
  let revisao = '', v = null, tentativasQwen = 0;
  try {
    onStage('Qwen3 0.6B revisando o rascunho NLLB…');
    let prompt = montado.prompt;
    while (tentativasQwen < 2) {
      tentativasQwen++;
      revisao = String(await revisar(prompt) || '').trim();
      v = validarRevisao(revisao, fonte, rascunho, destino,
        montado.glossarioUtil);
      const planoRetry = planoRetryRevisaoQwen(v, tentativasQwen);
      if (!planoRetry.retry) break;
      onStage('Qwen3 0.6B revisao invalida (' + planoRetry.motivo +
        ') — um retry reforcado, teto de duas tentativas.');
      prompt = montarPromptRevisaoQwen({ fonte, rascunho, origem,
        destino, glossario, reforcoMotivo: planoRetry.motivo }).prompt;
      if (!prompt) break;
    }
  } catch (e) {
    if (signal?.aborted) throw e;
    return { texto: rascunho, rascunho, tentativasQwen,
      retryQwen: Math.max(0, tentativasQwen - 1),
      quemTrabalhou: 'nllb-rascunho-fallback-qwen-falhou',
      motivo: String(e?.message || e).slice(0, 160) };
  }
  if (!v?.ok) return { texto: rascunho, rascunho, tentativasQwen,
    retryQwen: Math.max(0, tentativasQwen - 1),
    quemTrabalhou: 'nllb-rascunho-fallback-revisao-invalida',
    motivo: v?.motivo || 'invalida' };
  return { texto: revisao, rascunho, tentativasQwen,
    retryQwen: Math.max(0, tentativasQwen - 1),
    quemTrabalhou: 'nllb-rascunho+qwen06-revisao' };
}

// Cascata NLLB+Qwen3 0.6B (23/12/2026): fase 1 NLLB rascunha
// todas as partes faltantes em trechos curtos; descarrega o NLLB
// (dispose real); fase 2 Qwen revisa parte a parte contra a fonte.
// Um residente por vez. Fallback nomeado por parte em quemTrabalhou.
export async function fillHybridLocally(project,{language,sourceLanguage='',onStage=()=>{},signal,glossary=[],onPartDone,progressBase=18,carregarModeloLocal,buildEvidence}={}){
 const missing=project.parts.filter(x=>!String(x.translation||'').trim());
 if(!missing.length)return 0;
 const nllb=await import('./local-ia.js?v=1.2.141');
 const src=nllb.nllbCode(sourceLanguage), tgt=nllb.nllbCode(language);
 if(!src||!tgt)throw new Error('Cascata NLLB+Qwen: língua fora do NLLB ('+(sourceLanguage||'?')+' → '+language+') — nada inventado, nenhum modelo carregado, pronto guardado.');
 const confirmDownload=typeof confirm==='function'
  ? confirm('Baixar os dois modelos locais da cascata? NLLB-200 (~600 MB, CC-BY-NC-4.0) rascunha e descarrega; depois Qwen3 0.6B (~378 MB, Apache-2.0) revisa. Um por vez neste aparelho; pode demorar/esquentar. Cancelar não baixa nada e o pronto segue guardado.')
  : false;
 if(!confirmDownload)throw new Error('Cascata NLLB+Qwen cancelada antes de baixar — nada baixado, pronto guardado.');
 const base=Math.min(89,Math.max(0,Number(progressBase)||0));
 const pipe=await nllb.loadNllb({signal,checkStorage:true,confirmDownload,
  onProgress:t=>onStage('Cascata NLLB+Qwen: NLLB',base,t)});
 const rascunhos=new Map(); let erroRascunho=null;
 try{
 for(let i=0;i<missing.length;i++){
  if(signal?.aborted)throw new Error('Cascata NLLB+Qwen cancelada — pronto guardado.');
  const part=missing[i], out=[];
  const maxCharsNllb=nllb.maxCharsNllbArm(nllb.planoNllbArm({userAgent:globalThis.navigator?.userAgent,deviceMemoryGB:globalThis.navigator?.deviceMemory,cores:globalThis.navigator?.hardwareConcurrency}));
  for(const chunk of nllb.splitNeuralChunks(part.source,maxCharsNllb)){
   if(!chunk.translate){out.push(chunk.text+chunk.sep);continue;}
   out.push(String(await pipe(chunk.text,{src,tgt})||'').trim()+chunk.sep); }
  rascunhos.set(part,out.join(''));
  onStage('Cascata NLLB+Qwen: NLLB rascunhando',Math.round(base+(i+1)/missing.length*30),
   'parte '+(i+1)+' de '+missing.length+' rascunhada e guardada na memória da rodada'); }
 }catch(e){ erroRascunho=e; }
 // Checkpoint entre motores: rascunho entra na parte com quem
 // trabalhou nomeado e onPartDone persiste antes da troca; se
 // Qwen falhar/cancelar, rascunho guardado nao se perde.
 for(const part of missing){ const draft=rascunhos.get(part);
  if(draft){ part.translation=draft; part.origin='local-hibrido';
   part.translationEngine='hybrid';
   part.translationModel='nllb-rascunho-checkpoint-entre-motores';
   part.quemTrabalhou='nllb-rascunho-checkpoint-entre-motores';
   part.sourceLanguage=sourceLanguage; part.targetLanguage=language;
   part.evidence=buildEvidence(part);
   onPartDone?.(project,{part:project.parts.indexOf(part)+1,
    status:'rascunho-checkpoint'}); } }
 const descargaNllb=await nllb.unloadNllb();
 if(erroRascunho)throw erroRascunho;
 if(descargaNllb?.confirmado===false){
  onStage('Cascata NLLB+Qwen: descarregar NLLB nao confirmado',base+32,
   'fallback nomeado nllb-rascunho-fallback-descarregar-nllb-nao-confirmado — Qwen nao sobe junto, rascunho guardado fica');
  return missing.length; }
 onStage('Cascata NLLB+Qwen: NLLB descarregado',base+32,'um motor por vez — Qwen3 0.6B entra agora');
 let ml=null, erroQwen='';
 try{ml=await carregarModeloLocal();}catch(e){erroQwen=String(e?.message||e).slice(0,160);
  onStage('Cascata NLLB+Qwen: Qwen nao carregou',base+35,
   'fallback nomeado nllb-rascunho-fallback-qwen-falhou ('+erroQwen+') — rascunho NLLB fica, guardado intacto');}
 const destino=language;
 const glossario=(glossary||[]).map(g=>g.original+' = '+g.translation).join('; ');
 let done=0;
 for(let i=0;i<missing.length;i++){
  if(signal?.aborted)throw new Error('Cascata NLLB+Qwen cancelada — pronto guardado.');
  const part=missing[i];
  const r=await cascataNllbQwen({fonte:part.source,origem:sourceLanguage,
   destino,glossario,signal,
   rascunhar:async()=>rascunhos.get(part),
   descarregarRascunho:async()=>descargaNllb,
   revisar:prompt=>{if(!ml)throw new Error(erroQwen||'Qwen nao carregou');return ml.traduzirQwenGguf(part.source,{promptPronto:prompt,
     onEstado:t=>onStage('Cascata NLLB+Qwen: Qwen revisando',base+35,t)});},
   onStage:t=>onStage('Cascata NLLB+Qwen: Qwen revisando',
     Math.round(base+35+(i)/missing.length*50),t+' parte '+(i+1)+' de '+missing.length)});
  part.translation=r.texto; part.origin='local-hibrido';
  part.translationEngine='hybrid'; part.translationModel=r.quemTrabalhou;
  part.quemTrabalhou=r.quemTrabalhou;
  part.sourceLanguage=sourceLanguage; part.targetLanguage=language;
  part.evidence=buildEvidence(part); done++;
  onPartDone?.(project,{part:project.parts.indexOf(part)+1,status:'conferida'});
  onStage('Cascata NLLB+Qwen: Qwen revisando',Math.round(base+35+done/missing.length*50),
   'parte '+done+' de '+missing.length+' pronta ('+r.quemTrabalhou+') e guardada'); }
 return done;}
