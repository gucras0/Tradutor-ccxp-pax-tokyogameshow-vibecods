import { fieldRunRecord } from './campo-frio.js?v=1.2.168';
import { coletarMedicoes, medicoesTexto, medicoesLinha } from './medicoes-ticket.js?v=1.2.168';
// Diagnóstico por sensores do aparelho (Gustavo, 12/12/2026):
// pergunta técnica quem responde é o celular, no ticket — a pessoa
// só decide/manual. Whitelist fechada em faixas/enums/contagens:
// sem nome, arquivo, livro, trecho, chave, IP, fingerprint ou
// user-agent. Temperatura: JavaScript não lê a do Android; sem
// fingir — só PressureObserver onde existir + sinais medidos.
// 114 tickets: 30x "Parado." mudo. Titulo preserva ultima etapa.
export function tituloTicketParado(ultimaEtapa = '') {
  const limpa = String(ultimaEtapa || '').trim();
  if (!limpa || /^parado\.?$/i.test(limpa) || /^tradutor$/i.test(limpa))
    return 'Parado. (etapa anterior nao registrada)';
  return 'Parado em: ' + limpa.slice(0, 120);
}
// Dedupe: mesmo etapa/pagina/erro = mesmo ticket (12 pares <=10min).
export function chaveDedupeTicket({ etapa = '', pagina = '', erro = '' } = {}) {
  const base = [etapa, pagina, erro].map(v => String(v ?? '').trim().toLowerCase()).join('|');
  let h = 2166136261;
  for (let i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'dedupe-' + (h >>> 0).toString(16).padStart(8, '0');
}
export const TICKET_CATEGORIAS = [
  ['auto', 'Não sei / automático'], ['travou', 'Travou ou fechou'],
  ['ocr', 'Leitura da página escaneada (OCR)'], ['traducao', 'Tradução errada ou parada'],
  ['provedor', 'Chave/provedor/cota'], ['pdf', 'PDF/EPUB/MOBI saiu errado'],
  ['guardado', 'Progresso guardado/Retomar'], ['calor', 'Aparelho quente/lento'],
  ['sala', 'Sala/conversa'], ['outro', 'Outro problema'],
];
// Tickets #123/#124: "lotada" só com 429/rate-limit medido.
// 5xx é servidor instável, CORS/rede é rede/provedor mudo, e sem
// causa medida o rótulo é neutro — nunca inventa lotação.
export function classificarEsperaIa({ statusCode, status, code, errorCode, message, failures } = {}) {
  if (Array.isArray(failures) && failures.length) {
    const causas = [...new Set(failures.map(f =>
      classificarEsperaIa(f?.error || f).causa).filter(c => c !== 'desconhecida'))];
    if (causas.length > 1) return { causa: 'mista',
      frase: 'falhas mistas (' + causas.join(' + ') + ')',
      rotulo: 'A IA falhou de mais de um jeito — retomando sozinho…' };
    if (causas.length === 1)
      return classificarEsperaIa(failures.find(f =>
        classificarEsperaIa(f?.error || f).causa === causas[0])?.error
        || failures[0]);
  }
  const http = Number(statusCode) || (typeof status === 'number' ? status : 0);
  const cod = String(code || errorCode || '');
  const msg = String(message || '');
  if (cod === 'billing') return { causa: 'billing', frase: 'saldo/crédito da conta',
    rotulo: 'A conta da IA pediu saldo/crédito — o pronto está guardado' };
  // Externa v167: quota diaria nao e 429 transitorio (nao adianta
  // insistir hoje); auth/modelo nao sao lotacao.
  if (cod === 'quota-diaria' || cod === 'quota' ||
      /per\s?day|daily.*quota|quota.*(dia|daily|exceeded.*day)|RESOURCE_EXHAUSTED[^]*quota/i.test(msg))
    return { causa: 'quota-diaria', frase: 'quota do dia esgotada',
      rotulo: 'A quota do dia da IA acabou — o pronto está guardado; Retomar depois ou outra chave assume' };
  if (http === 401 || http === 403 || cod === 'auth' ||
      /invalid api key|unauthorized|permission denied/i.test(msg))
    return { causa: 'auth', frase: 'chave recusada (' + (http || 'auth') + ')',
      rotulo: 'A chave foi recusada — confere a chave; o pronto está guardado' };
  if (cod === 'model-not-found' || cod === 'modelo-fora-lista' ||
      /model[^]*not found|modelo[^]*n[aã]o (est[aá] na lista|encontrado)/i.test(msg))
    return { causa: 'modelo-fora-lista', frase: 'modelo fora da lista',
      rotulo: 'Esse modelo não está disponível — outro assume; o pronto está guardado' };
  if (!http && (cod === 'modelo-ocupado' || cod === 'overloaded' ||
      /overloaded|high demand|alta demanda|currently busy/i.test(msg)))
    return { causa: 'modelo-ocupado', frase: 'modelo em alta demanda',
      rotulo: 'O modelo está em alta demanda — retomando sozinho…' };
  if (http === 429 || cod === 'rate-limit') return { causa: 'lotada',
    frase: 'IA lotada (429)', rotulo: 'A IA está lotada — retomando sozinho…' };
  if (http >= 500 || cod === 'server') return { causa: 'servidor',
    frase: 'IA instável (erro do servidor' + (http ? ' ' + http : '') + ')',
    rotulo: 'A IA está instável (erro do servidor) — retomando sozinho…' };
  if (cod === 'network' || cod === 'timeout'
      || /cors|failed to fetch|não respondeu|sem resposta/i.test(String(message || '')))
    return { causa: 'rede', frase: 'rede/provedor não respondeu',
      rotulo: 'A rede ou o provedor não respondeu — retomando sozinho…' };
  return { causa: 'desconhecida', frase: 'esperando a IA responder',
    rotulo: 'Esperando a IA responder — retomando sozinho…' };
}
const CATS = new Set(TICKET_CATEGORIAS.map(([id]) => id));
export const categoriaTicket = c => CATS.has(c) ? c : 'auto';
const umDe = (v, lista, padrao) => lista.includes(v) ? v : padrao;
const conta = (v, teto = 9999) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(teto, n) : 0;
};
const faixaBytes = v => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 'desconhecida';
  if (n < 10e6) return 'ate-10mb'; if (n < 100e6) return '10-100mb';
  if (n < 1e9) return '100mb-1gb'; if (n < 10e9) return '1-10gb';
  return 'mais-10gb';
};
export function faixaTelaSensor(w, h) {
  const largura = Number(w), altura = Number(h);
  if (!Number.isFinite(largura) || largura <= 0) return 'desconhecida';
  const base = largura < 480 ? 'pequena' : largura < 1024 ? 'media' : 'grande';
  const orient = Number.isFinite(altura) && altura > 0
    ? (altura >= largura ? '-retrato' : '-paisagem') : '';
  return base + orient;
}
export function faixaMemoriaSensor(m) {
  const n = Number(m);
  if (!Number.isFinite(n) || n <= 0) return 'desconhecida';
  return n <= 2 ? 'ate-2gb' : n <= 4 ? '4gb' : n <= 8 ? '6-8gb' : 'mais-8gb';
}
export function faixaCoresSensor(c) {
  const n = conta(c, 256);
  return !n ? 'desconhecida' : n <= 2 ? '1-2' : n <= 4 ? '3-4' : n <= 8 ? '5-8' : '9-mais';
}
export function faixaBateriaSensor(nivel) {
  const n = Number(nivel);
  if (!Number.isFinite(n) || n < 0 || n > 1) return 'desconhecida';
  return n <= .15 ? '0-15' : n <= .4 ? '16-40' : n <= .75 ? '41-75' : '76-100';
}
function idiomaSensor(idioma) {
  const s = String(idioma || '').trim();
  return /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(s) ? s : 'desconhecido';
}
function progressoSensor(p = {}) {
  const out = {};
  for (const k of ['paginas', 'partesProntas', 'partesTotal', 'paginasGuardadas',
    'ocrPaginas', 'ocrFalhas', 'reparoChamadas', 'pendentes', 'chamadas', 'teto',
    'partesVoo', 'reparoAtual', 'reparoTotal', 'partesSuspeitas',
    'estimativaMin', 'estimativaMax', 'qaProblemas', 'qaCriticos', 'qaAvisos', 'reparoPendentes',
    'partesGuardadas', 'paginasGuardadas', 'partesSessao', 'paginasSessao',
    'guardadoAntesPartes', 'guardadoAntesPaginas', 'apagadoPartes', 'partesMax',
    'apagadoPaginas', 'reparoPendentesGuardado', 'suspeitasGuardadas',
    'partesPendentes', 'pendentesExplicitas', 'invarianteSoma', 'invarianteOk']) {
    if (p && p[k] !== undefined) out[k] = conta(p[k], k.startsWith('estimativa') ? 99999999 : 9999); // 1.1.221: estimativa em tokens não corta em 9999
  }
  return out;
}
function sinaisSensor(s = {}) {
  const out = {};
  for (const k of ['autoPausas', 'ocrTimeouts', 'longTasks', 'erros429', 'erros5xx', 'tentativasTotais',
    'errosCORS', 'errosAuth', 'quotaExcedida']) {
    if (s && s[k] !== undefined) out[k] = conta(s[k]);
  }
  out.ultimoSinal = umDe(s?.ultimoSinal,
    ['nenhum', 'auto-pausa', 'ocr-timeout', 'long-task', 'quota', 'rede', 'provedor'],
    'nenhum');
  return out;
}
// Google 16: campo-frio no ticket so em lista branca (valido,
// motivos fechados, versoes, temperatura nao-medida). Texto
// livre do registro nunca atravessa.
const MOTIVOS_CAMPO = ['versao-vista-divergente',
  'repouso-menor-10min', 'tela-nao-desligada-no-repouso',
  'carregando-ou-nao-declarado', 'abas-velhas-abertas',
  'relato-nao-frio'];
export function campoFrioSensor(c = null) {
  if (!c || typeof c !== 'object') return { estado: 'nao-informado',
    valido: false, motivos: [], temperatura: 'nao-medida' };
  const motivos = [...new Set((Array.isArray(c.reasons) ? c.reasons : [])
    .filter(m => MOTIVOS_CAMPO.includes(m)))];
  const ver = v => /^[\w.-]{1,20}$/.test(String(v || ''))
    ? String(v) : 'nao-informada';
  return { estado: c.valid === true && !motivos.length
      ? 'valido' : 'invalido',
    valido: c.valid === true && !motivos.length, motivos,
    versaoEsperada: ver(c.versionExpected),
    versaoVista: ver(c.versionSeen),
    relatoTermico: umDe(c.thermalReport,
      ['frio', 'morno', 'quente'], 'nao-relatado'),
    temperatura: 'nao-medida' };
}
// Coleta assíncrona (bateria/storage/pressão podem demorar): cada
// API é opcional e falha vira 'desconhecida', nunca erro no ticket.
// nav/win/doc injetáveis p/ mock sem rede e sem aparelho.
export async function coletarSensores({
  versao = '', site = 'tradutor', categoria = 'auto', gravarLog = true,
  progresso = {}, sinais = {}, contexto = {}, nav = globalThis.navigator,
  win = globalThis.window, doc = globalThis.document,
  pressaoEstado = null, agora = null, campoFrio = null, medicoes = null, preFase = null,
} = {}) {
  if(preFase==null){ try{ preFase=JSON.parse(globalThis.localStorage?.getItem('tradutor-manga-pre-fase')||'null'); }catch{} }
  const preFaseLimpa = preFase && typeof preFase==='object' ? {
    fase:/^[a-z-]{1,40}$/.test(String(preFase.fase||''))?String(preFase.fase):'fase-nao-nomeada',
    pagina:Math.max(0,Math.round(Number(preFase.pagina)||0)),
    total:Math.max(0,Math.round(Number(preFase.total)||0)),
    sequencia:Math.max(0,Math.round(Number(preFase.sequencia)||0)) } : null;
  const mm = q => { try { return !!win?.matchMedia?.(q)?.matches; } catch { return false; } };
  const display = mm('(display-mode: standalone)') ? 'pwa'
    : mm('(display-mode: fullscreen)') ? 'tela-cheia'
    : mm('(display-mode: minimal-ui)') ? 'pwa-minimo' : 'aba';
  const conexao = nav?.connection || {};
  let bateria = { faixa: 'desconhecida', carregando: 'desconhecido' };
  try {
    const b = await nav?.getBattery?.();
    if (b) bateria = { faixa: faixaBateriaSensor(b.level),
      carregando: b.charging === true ? 'sim' : b.charging === false ? 'nao' : 'desconhecido' };
  } catch { /* sem API/sem permissão: desconhecida, sem fingir */ }
  let storage = { uso: 'desconhecida', quota: 'desconhecida',
    usoPct: 'desconhecida', persistido: 'desconhecido' };
  try {
    const est = await nav?.storage?.estimate?.();
    if (est) {
      const pct = Number(est.quota) > 0 ? Number(est.usage || 0) / Number(est.quota) : NaN;
      storage = { uso: faixaBytes(est.usage), quota: faixaBytes(est.quota),
        usoPct: !Number.isFinite(pct) ? 'desconhecida'
          : pct < .5 ? 'ate-50' : pct < .8 ? '50-80' : pct < .95 ? '80-95' : '95-100',
        persistido: storage.persistido };
    }
    const p = await nav?.storage?.persisted?.();
    if (typeof p === 'boolean') storage.persistido = p ? 'sim' : 'nao';
  } catch { /* idem */ }
  // Pressão: estado já observado pela auto-pausa, ou API presente
  // sem leitura ainda. Android sem PressureObserver = nao-suportado
  // (temperatura continua desconhecida, dito no ticket).
  const temPressao = typeof win?.PressureObserver === 'function'
    || typeof globalThis.PressureObserver === 'function';
  const pressao = umDe(pressaoEstado,
    ['nominal', 'fair', 'serious', 'critical'],
    temPressao ? 'sem-leitura' : 'nao-suportado');
  return Object.freeze({
    versao: String(versao || '').replace(/[^\w.-]/g, '').slice(0, 20) || 'desconhecida',
    site: umDe(site, ['tradutor', 'sala'], 'tradutor'),
    categoria: categoriaTicket(categoria),
    gravarLog: gravarLog === true,
    display,
    idioma: idiomaSensor(doc?.documentElement?.lang || nav?.language),
    tela: faixaTelaSensor(win?.innerWidth, win?.innerHeight),
    memoria: faixaMemoriaSensor(nav?.deviceMemory),
    cores: faixaCoresSensor(nav?.hardwareConcurrency),
    online: nav?.onLine === false ? 'nao' : nav?.onLine === true ? 'sim' : 'desconhecido',
    rede: umDe(conexao.effectiveType, ['slow-2g', '2g', '3g', '4g'], 'desconhecida'),
    economiaDados: conexao.saveData === true ? 'sim'
      : conexao.saveData === false ? 'nao' : 'desconhecido',
    bateria, storage, pressao,
    progresso: progressoSensor(progresso),
    contexto: {
      etapa: umDe(contexto?.etapa, ['preparo','ocr','visao','traducao','desenhando','modelo-local','reparo','pdf','sala','desconhecida'], 'desconhecida'),
      provedor: umDe(contexto?.provedor, ['gemini','openrouter','sambanova','nvidia','claude','chatgpt','openai','deepseek','groq','cerebras','mistral','qwen','xai','together','github','huggingface','cloudflare','watson','azure','bedrock','vertex','oracle','kimi','local','local-webllm','wllama-gguf','wllama-gguf-cpu','wllama-qwen06','wllama-qwen08','tencent-hy-mt3','outro','desconhecido'], 'desconhecido'),
      modelo: /^[a-z0-9][a-z0-9._/-]{1,60}$/.test(String(contexto?.modelo||'').toLowerCase())
        && !/^(aiza|nvapi|sk-|gsk_|xai-|hf_)/.test(String(contexto.modelo).toLowerCase())
        ? String(contexto.modelo).toLowerCase() : 'desconhecido',
      estimativaUnidade: 'tokens',
      estadoGuardado: umDe(contexto?.estadoGuardado,
        ['completo','reparo-pendente','incompleto','apagado-nesta-sessao','sem-guardado','desconhecido'],
        'desconhecido'),
    },
    preFase: preFaseLimpa,
    sinais: sinaisSensor(sinais), medicoes: coletarMedicoes({ nav, pressao: pressaoEstado,
      tempos: medicoes?.tempos || {}, perf: medicoes?.perf, motor: medicoes?.motor || {} }), campoFrio: campoFrioSensor(campoFrio?.reasons || campoFrio?.valid !== undefined
      ? campoFrio : fieldRunRecord(campoFrio || {
        versionExpected: versao, versionSeen: doc?.querySelector?.('footer')
          ?.textContent?.match(/v[\d.]+/)?.[0] || '' })),
    // Só a data (dia), sem hora fina: ajuda a datar sem rastrear.
    dia: /^\d{4}-\d{2}-\d{2}$/.test(String(agora || '')) ? String(agora)
      : new Date().toISOString().slice(0, 10),
  });
}
export function sensoresLinha(s) {
  if (!s) return '';
  s = { bateria: {}, storage: {}, contexto: {}, ...s,
    bateria: { faixa: 'desconhecida', carregando: 'desconhecido', ...(s.bateria || {}) },
    storage: { uso: 'nao-medido', quota: 'nao-medido', usoPct: 'nao-medido', persistido: 'desconhecido', ...(s.storage || {}) },
    contexto: { etapa: 'nao-informada', provedor: 'nao-informado', modelo: 'nao-informado', estimativaUnidade: 'nao-informada', ...(s.contexto || {}) } };
  const p = Object.entries(s.progresso || {}).map(([k, v]) => k + '=' + v).join(',');
  const sin = Object.entries(s.sinais || {}).map(([k, v]) => k + '=' + v).join(',');
  return 'SENSORES: v=' + s.versao + '|site=' + s.site + '|cat=' + s.categoria
    + '|gravar=' + (s.gravarLog ? 1 : 0) + '|display=' + s.display
    + '|idioma=' + s.idioma + '|tela=' + s.tela + '|mem=' + s.memoria
    + '|cores=' + s.cores + '|online=' + s.online + '|rede=' + s.rede
    + '|ecoDados=' + s.economiaDados
    + '|bateria=' + s.bateria.faixa + '|carregando=' + s.bateria.carregando
    + '|storageUso=' + s.storage.uso + '|storageQuota=' + s.storage.quota
    + '|storagePct=' + s.storage.usoPct + '|persistido=' + s.storage.persistido
    + '|pressao=' + s.pressao + '|dia=' + s.dia
    + '|etapa=' + s.contexto.etapa + '|provedor=' + s.contexto.provedor
    + '|modelo=' + s.contexto.modelo + '|unidade=' + s.contexto.estimativaUnidade
    + '|campoFrio=' + (s.campoFrio?.estado || 'nao-informado')
    + (s.campoFrio?.motivos?.length
      ? '|campoMotivos=' + s.campoFrio.motivos.join(',') : '')
    + '|temperatura=nao-medida'
    + (s.preFase ? '|preFase='+s.preFase.fase+'|prePagina='+s.preFase.pagina+'/'+s.preFase.total+'|preSeq='+s.preFase.sequencia : '')
    + (p ? '|progresso=' + p : '') + (sin ? '|sinais=' + sin : '') + (s.medicoes ? medicoesLinha(s.medicoes) : '');
}
export function sensoresHumano(s, { links = [] } = {}) {
  if (!s) return '';
  if (!s.preFase) { try { const r=JSON.parse(globalThis.localStorage?.getItem('tradutor-manga-pre-fase')||'null');
    if (r?.fase) s={...s,preFase:{fase:String(r.fase),pagina:Number(r.pagina)||0,total:Number(r.total)||0,sequencia:Number(r.sequencia)||0}}; } catch {} }
  s = { bateria: {}, storage: {}, contexto: {}, ...s,
    bateria: { faixa: 'desconhecida', carregando: 'desconhecido', ...(s.bateria || {}) },
    storage: { uso: 'nao-medido', quota: 'nao-medido', usoPct: 'nao-medido', persistido: 'desconhecido', ...(s.storage || {}) },
    contexto: { etapa: 'nao-informada', provedor: 'nao-informado', modelo: 'nao-informado', estimativaUnidade: 'nao-informada', ...(s.contexto || {}) } };
  const cat = TICKET_CATEGORIAS.find(([id]) => id === s.categoria)?.[1] || s.categoria;
  return [
    '## Respostas dos sensores do aparelho (sem nome/arquivo/livro/chave/IP)',
    '- Categoria escolhida: ' + cat + ' · gravar log da sessão: ' + (s.gravarLog ? 'sim' : 'não'),
    '- Versão: ' + s.versao + ' · site: ' + s.site + ' · aberto como: '
      + (s.display === 'aba' ? 'aba do navegador' : s.display + ' (atalho/app)')
      + ' · idioma: ' + s.idioma + ' · dia: ' + s.dia,
    ...(links.length ? ['- Links: ' + links.join(' · ')] : []),
    '- Aparelho em faixas: tela ' + s.tela + ' · memória ' + s.memoria
      + ' · núcleos ' + s.cores,
    '- Rede: online ' + s.online + ' · tipo ' + s.rede
      + ' · economia de dados ' + s.economiaDados,
    '- Bateria: faixa ' + s.bateria.faixa + '% · carregando ' + s.bateria.carregando
      + ' (desconhecida = navegador não informou)',
    '- Armazenamento do site: uso ' + s.storage.uso + ' de quota ' + s.storage.quota
      + ' (' + s.storage.usoPct + '%) · persistido ' + s.storage.persistido,
    '- Pressão do aparelho (PressureObserver): ' + s.pressao
      + (s.pressao === 'nao-suportado'
        ? ' — este navegador não expõe; temperatura NÃO é lida nem fingida' : ''),
    '- Campo frio: ' + (s.campoFrio?.estado === 'valido' ? 'válido'
      : s.campoFrio?.estado === 'invalido'
        ? 'inválido (' + (s.campoFrio.motivos || []).join(', ') + ')'
        : 'não informado')
      + ' · temperatura nao-medida (relato não é medição)',
    ...(Object.keys(s.progresso || {}).length
      ? ['- Progresso só em contagens: '
        + Object.entries(s.progresso).map(([k, v]) => k + ' ' + v).join(' · ')] : []),
    medicoesTexto(s.medicoes || {}),
    ...(s.preFase ? ['- Última fase de desenho salva: '+s.preFase.fase+' · página '+s.preFase.pagina+'/'+s.preFase.total+' · sequência '+s.preFase.sequencia] : []),
    '- Estado guardado ' + (s.contexto.estadoGuardado || 'desconhecido')
      + ' (guardado × sessão nas contagens acima; apagado nesta sessão não é Retomar que falhou)',
    '- Contexto: etapa ' + s.contexto.etapa + ' · provedor ' + s.contexto.provedor
      + ' · modelo ' + s.contexto.modelo + ' · estimativa unidade ' + s.contexto.estimativaUnidade,
    ...(Object.keys(s.sinais || {}).length
      ? ['- Sinais medidos (OCR/auto-pausa/reparo/provedor, sem chave): '
        + Object.entries(s.sinais).map(([k, v]) => k + ' ' + v).join(' · ')] : []),
    '## Só humano decide/faz (sensor não responde)',
    '- O que a pessoa queria fazer e se o resultado serviu; decisão de produto; '
      + 'criar repositório/secret, revogar chave e testar em aparelho físico.',
    sensoresLinha(s),
  ].join('\n');
}
// Sinais contados do log unificado já sanitizado: só contagem por
// classe fechada, nenhum trecho sai daqui.
export function sliceLogFromProjectBoundary(logText = '', jobTag = '') {
  const text = String(logText || ''); if (!text) return '';
  // LIC-264: terminal.js emite "HH:MM:SS ▶ rodada" sem colchetes;
  // exigir [...] deixava a fronteira muda no aparelho real. E o
  // bloco do jobTag termina na próxima rodada de outro job.
  const boundaryRe = /^(?:\[[^\]]+\]\s*|\d{2}:\d{2}:\d{2}\s+)?▶\s*(?:rodada|run)\b.*$/gm;
  if (jobTag) {
    const i = text.lastIndexOf(`job=${jobTag}`);
    if (i >= 0) {
      const s = text.lastIndexOf('\n', i);
      const rest = text.slice(s >= 0 ? s + 1 : 0);
      const next = [...rest.slice(1).matchAll(boundaryRe)]
        .find(x => !x[0].includes(`job=${jobTag}`));
      return next ? rest.slice(0, next.index + 1) : rest;
    }
  }
  const m = [...text.matchAll(boundaryRe)];
  return m.length ? text.slice(m[m.length - 1].index) : text; // truncado: mantém positivo
}
export function sinaisDoLog(log = '', { jobTag = '' } = {}) {
  const t = sliceLogFromProjectBoundary(log, jobTag); // LIC-263 fronteira do job
  const n = re => (t.match(re) || []).length;
  const despachosCanonicos = n(/⇢ (?:despacho|dispatch)\b/gi);
  const sinais = {
    autoPausas: n(/auto-pausa|pausou.*descansar|aparelho.*descansar/gi),
    ocrTimeouts: n(/ocr-timeout|ocr timeout/gi),
    // Log renderizado diz "tarefas longas >50ms: 520" — a contagem
    // é o número da linha, não quantas linhas existem (#74).
    longTasks: Math.max(0, ...[...t.matchAll(/tarefas longas[^:\n]*:\s*(\d+)|long ?tasks?[^:\n]*:\s*(\d+)/gi)]
      .map(m => Number(m[1] || m[2]) || 0), n(/longtask|long-task/gi)),
    // #76: "(429/503)" genérico da etapa lotada não é HTTP medido;
    // contava 8/8 iguais. Só HTTP/status real conta.
    erros429: n(/HTTP 429\b|status(?:Code)?[:= ]429\b/gi),
    erros5xx: n(/HTTP 5\d\d\b|status(?:Code)?[:= ]5\d\d\b/gi),
    // Sensor vivo (Perplexity): tentativa total >0 prova que o
    // contador está ligado ao caminho real, mesmo com 429 zerado.
    // LIC-263: 1 despacho canônico por tentativa; sem ele (log
    // truncado), fallback mantém positivo sem somar padrões.
    tentativasTotais: despachosCanonicos > 0 ? despachosCanonicos
      : n(/despachada pra|dispatched to|⇢ fetch\b/gi),
    errosCORS: n(/cors|failed to fetch/gi), errosAuth: n(/\b401\b|\b403\b/g),
    quotaExcedida: n(/quotaexceeded|quota excedida|armazenamento.*esgotado/gi),
  };
  sinais.ultimoSinal = sinais.quotaExcedida ? 'quota'
    : sinais.autoPausas ? 'auto-pausa' : sinais.ocrTimeouts ? 'ocr-timeout'
    : sinais.errosCORS ? 'rede' : (sinais.erros429 || sinais.erros5xx || sinais.errosAuth)
      ? 'provedor' : sinais.longTasks ? 'long-task' : 'nenhum';
  return sinais;
}
// #76: log do ticket é cauda truncada (2600 chars); despacho sai e
// tentativas zerava com 429/503 vivos. Contador de sessão, fora do
// log, é a autoridade p/ tentativas/erros HTTP quando presente.
export function mergeSinaisContadores(sinais = {}, contadores = {}) {
  const out = { ...sinais };
  // tentativas: max (contador 0 não apaga log); erros HTTP:
  // contador positivo é autoridade (log duplica wait-limit), 0 não apaga.
  // 1.1.221: contador positivo manda; log casa vários padrões por
  // tentativa e inflava. Contador 0 não apaga log (cauda truncada).
  if (Number(contadores.tentativasTotais) > 0)
    out.tentativasTotais = Math.round(Number(contadores.tentativasTotais));
  for (const k of ['erros429', 'erros5xx'])
    if (Number(contadores[k]) > 0) out[k] = Math.round(Number(contadores[k]));
  if ((out.erros429 || out.erros5xx) && (!out.ultimoSinal || out.ultimoSinal === 'nenhum' || out.ultimoSinal === 'long-task'))
    out.ultimoSinal = 'provedor';
  return out;
}

// Painel simples do ticket completo: categoria + gravar/não gravar
// + texto opcional + prévia opcional + um botão enviar. Fora do
// basico.js pra não engordar o boot; deps injetadas p/ mock.
export function montarPainelTicket({ doc, categorias = TICKET_CATEGORIAS,
  gravarInicial = true, montar, enviar, hash, podeEnviar = () => true,
  clickAllowed = () => true } = {}) {
  if (!doc?.createElement || !montar || !enviar) return null;
  const box = doc.createElement('details'); box.id = 'ticket-opcoes';
  const sum = doc.createElement('summary');
  sum.textContent = 'Ticket completo: categoria, sensores e prévia (opcional)';
  const cat = doc.createElement('select'); cat.id = 'ticket-categoria';
  cat.setAttribute('aria-label', 'Categoria do problema');
  for (const [id, rotulo] of categorias) {
    const o = doc.createElement('option'); o.value = id; o.textContent = rotulo; cat.append(o); }
  const gravarLabel = doc.createElement('label'); gravarLabel.className = 'check';
  const gravar = doc.createElement('input'); gravar.type = 'checkbox';
  gravar.id = 'ticket-gravar-log'; gravar.checked = !!gravarInicial;
  gravarLabel.append(gravar, doc.createTextNode(
    ' Gravar log da sessão neste ticket (desmarcar = só sensores e contagens)'));
  const texto = doc.createElement('input'); texto.id = 'ticket-texto-opcional';
  texto.placeholder = 'O que aconteceu? (opcional, pode deixar vazio)';
  texto.setAttribute('aria-label', texto.placeholder);
  const previaBox = doc.createElement('details');
  const previaSum = doc.createElement('summary');
  previaSum.textContent = 'Ver prévia do ticket (opcional)';
  const previa = doc.createElement('pre'); previa.id = 'ticket-previa';
  previa.style.whiteSpace = 'pre-wrap'; previa.textContent = 'Abrindo…';
  previaBox.append(previaSum, previa);
  const botao = doc.createElement('button'); botao.type = 'button';
  botao.id = 'ticket-enviar'; botao.className = 'mini';
  botao.textContent = 'Enviar ticket';
  box.append(sum, cat, gravarLabel, texto, previaBox, botao);
  doc.querySelector('footer')?.append(box);
  const opcoes = () => ({ categoria: cat.value, gravar: gravar.checked,
    texto: texto.value.trim() });
  const atualizarPrevia = async () => {
    try { previa.textContent = (await montar(opcoes())).body.slice(0, 4000); }
    catch { previa.textContent = 'Prévia indisponível; enviar continua funcionando.'; } };
  box.addEventListener('toggle', () => { if (box.open) atualizarPrevia(); });
  for (const el of [cat, gravar, texto])
    el.addEventListener('change', () => { if (box.open) atualizarPrevia(); });
  let ultimoEnvio = 0, ultimoHash = '';
  botao.addEventListener('click', async () => {
    const agora = Date.now();
    if (!clickAllowed(ultimoEnvio, agora) || !podeEnviar()) return;
    botao.disabled = true;
    try {
      const ticket = await montar(opcoes());
      const h = hash ? hash(ticket) : '';
      if (h && h === ultimoHash && agora - ultimoEnvio < 60000) return; // dedupe 60s mesmo hash
      ultimoHash = h; ultimoEnvio = agora;
      enviar(ticket);
    } finally { setTimeout(() => { botao.disabled = false; }, 60000); }
  });
  return box;
}
// Guardado × sessão em contagens fechadas (ticket #72): apagar
// nesta sessão aparece como apagado, não como Retomar falhando.
export function qaContagensTicket(issues=[]){
  const crit=(issues||[]).filter(i=>/resíduo|idêntic|sem traduzir|falta marcador|termo proibido|termo obrigatório|correção parcial|vazia ou curta|estrutura:|células da tabela|inversão\b|sentido oposto|polaridade invertida|oposto ao original|cor trocada|antônimo|negação do original|negação pode|\[sic\]|n\. do t\.|marca do documento|juramentada|latex|carimbo\/selo/i.test(String(i))).length;
  return {qa:(issues||[]).length,qaCriticos:crit,qaAvisos:(issues||[]).length-crit};
}
export function progressoTicketGuardado({guardadas={},info={},sessaoParts=0,sessaoPages=0,
  antes={},apagado={},voo=0,suspeitas=0,suspeitasGuardadas=0,qa=0,qaCriticos=0,qaAvisos=0,reparo=0,reparoGuardado=0,total=0,totalPages=0}={}){
  // Invariante (Perplexity, conferida no código): total =
  // guardadas + em voo + pendentes + pendentes explícitas
  // (reparo/suspeita guardados). Soma fora = aviso no ticket.
  // Ticket #109: total vindo 0 com parte da sessão/guardada presente
  // gerava pts=0/0 e maxPts=1/0. Denominador nunca menor que o
  // numerador já contado nesta sessão/guardado.
  const totalEfetivo = Math.max(total||0, sessaoParts||0,
    guardadas.parts||0, info.parts||0);
  // LIC-297 #125: pronta da sessao maior que guardada nao vira
  // pendente fantasma (2/2 prontas com partesPendentes=1).
  const prontas = Math.min(totalEfetivo, Math.max(guardadas.parts||0,
    info.parts||0, sessaoParts||0));
  const explicitas = Math.max(0, Math.min(totalEfetivo - prontas - voo,
    (reparoGuardado||0) + (suspeitasGuardadas||0)));
  const pendentes = Math.max(0, totalEfetivo - prontas - voo - explicitas);
  const soma = prontas + voo + pendentes + explicitas;
  return {paginas:totalPages||0,paginasGuardadas:guardadas.pages||0,partesGuardadas:guardadas.parts||0,
    partesPendentes:pendentes,pendentesExplicitas:explicitas,
    invarianteSoma:soma,invarianteOk:totalEfetivo>0&&soma===totalEfetivo&&prontas+voo<=totalEfetivo?1:0,
    partesProntas:Math.max(info.parts||0,sessaoParts||0),partesTotal:totalEfetivo,partesSessao:sessaoParts,paginasSessao:sessaoPages,
    partesMax:Math.max(info.parts||0,sessaoParts||0,guardadas.parts||0,antes.parts||0),
    guardadoAntesPartes:antes.parts||0,guardadoAntesPaginas:antes.pages||0,
    apagadoPartes:apagado.parts||0,apagadoPaginas:apagado.pages||0,partesVoo:voo,
    partesSuspeitas:suspeitas,suspeitasGuardadas,qaProblemas:qa,qaCriticos,qaAvisos,
    reparoPendentes:reparo,reparoPendentesGuardado:reparoGuardado};
}
export function estadoTicketGuardado({apagadoParts=0,incompleto=false,reparoGuardado=0,temGuardado=false}={}){
  return apagadoParts?'apagado-nesta-sessao':incompleto?'incompleto'
    :reparoGuardado?'reparo-pendente':temGuardado?'completo':'sem-guardado';
}
// LIC-209 ticket #115: etapa transitória restaurada é registro da
// sessão anterior, não trabalho rodando. Gerar/traduzir vira instrução
// de Retomar/Baixar; etapa final conferida se mantém. Varredura
// 17/12 (#139): Visão/Lendo balões/Neuro/Detectando e qualquer etapa
// não final também orientam Retomar — guardado nunca volta cru.
const ETAPA_FINAL_OK=/pronto|conferid|gerado|baixe|baixar/i;
const ETAPA_PROBLEMA=/parcial|incomplet|falh|erro|não terminaram|terminei os que deram|sem tradução|não traduziu|idêntic/i;
// Campo 18/12: restaurar pintava "última etapa registrada foi …" e
// salvar lia a tela de volta; no ciclo seguinte embrulhava de novo.
// Desembrulhar até o miolo torna restaurar→salvar idempotente e limpa
// mensagem já recursiva guardada, sem tocar checkpoint/contadores.
export function normalizeSavedStage(stage=''){
  let s=String(stage||'').trim();
  for(let i=0;i<64;i++){
    const antes=s;
    s=s.replace(/^(?:Guardado \(não está rodando\):\s*)+/,'').trim();
    if(/^última etapa registrada foi gerar arquivo;\s*aperte Retomar ou Baixar\.?$/i.test(s)) s='Gerando arquivo';
    else if(/^última etapa registrada foi\s+"/i.test(s))
      s=s.replace(/^última etapa registrada foi\s+"/i,'')
        .replace(/"\s*;\s*aperte Retomar\.?$/i,'').replace(/"+$/,'').trim();
    else s=s.replace(/;\s*aperte Retomar\.?$/i,'').trim();
    if(s===antes) break;
  }
  return s;
}
export function normalizeRestoredDetail(detail=''){
  const s=String(detail||'').trim();
  const m=s.match(/\b(\d+) de (\d+) páginas prontas\b/);
  // Relógio/página da sessão morta não continua "nesta etapa": só o
  // contador guardado segue, para Retomar sem fingir trabalho vivo.
  // Ticket #197: detalhe vivo sem contador ("carregando o motor OCR
  // · página 1 de 55 · 1s nesta etapa") restaurado cru parecia
  // recomeço do zero depois da interrupção na página 43.
  if(/nesta etapa|continuo/i.test(s))
    return m?`${m[1]} de ${m[2]} páginas prontas — guardado; aperte Retomar.`
      :'guardado; aperte Retomar.';
  return s;
}
export function restoredStageLabel(stage='',detail=''){
  const s=normalizeSavedStage(stage);
  const base='Guardado (não está rodando): ';
  // Página da interrupção vem do stage/detail guardados (#197:
  // OCR página 43 de 55); sem número conhecido, não inventa.
  const pg=String(s+' '+detail).match(/página (\d+) de (\d+)/i)
    ||String(s).match(/interrompida na página (\d+) de (\d+)/i);
  const onde=pg?` na página ${pg[1]} de ${pg[2]}`:'';
  if(!s||/^tradução interrompida( na página \d+ de \d+)?$/i.test(s))
    return base+'tradução interrompida'+onde+'; aperte Retomar.';
  if(/^Gerando\b/i.test(s)) return base+'última etapa registrada foi gerar arquivo; aperte Retomar ou Baixar.';
  if(ETAPA_FINAL_OK.test(s)&&!ETAPA_PROBLEMA.test(s)) return base+s;
  if(/^(Traduzindo|Extraindo|Corrigindo|Lendo|Visão|Neuro|Detectando|Diagramando|Conferindo|Preparando|Carregando|Continuando|Chave em espera|Livro escaneado|Arquivo \d|Pausei|Parado|A IA está|Esperando|Guardado)/i.test(s)
      ||/retomando sozinho|não respondeu/i.test(s))
    return base+'tradução interrompida'+onde+'; aperte Retomar.';
  return base+'última etapa registrada foi "'+s+'"; aperte Retomar.';
}
// Ticket #197: tried/happened/expected vazios viram fatos já
// guardados no sistema (etapa, página, estado, erro nomeado) —
// nunca placeholder, nunca causa inventada. Texto da pessoa vence
// (quem chama só usa isto no campo vazio).
export function fatosTicketAuto({stage='',ultimaEtapa='',error='',
  estadoGuardado='',paginas=0,en=false}={}){
  const s=String(stage||'').trim(), u=String(ultimaEtapa||'').trim().slice(0,80),
    e=String(error||'').trim();
  const guardado=/guardado|retomar/i.test(s)
    ||['completo','incompleto','reparo-pendente'].includes(estadoGuardado);
  const pg=s.match(/página (\d+)(?: de (\d+))?/i);
  const total=Number(pg?.[2])||Number(paginas)||0;
  const onde=pg?(en?` at page ${pg[1]}${total?' of '+total:''}`
    :` na página ${pg[1]}${total?' de '+total:''}`):'';
  const etapa=u||s;
  if(guardado)return en?{
    tried:'Resume the saved translation (automatic diagnosis from saved state).',
    happened:`Automatic diagnosis: saved/resumable state detected${onde}`
      +(etapa?`; last recorded stage: ${etapa}`:'')
      +(e?`; named error: ${e}`:'; the cause of the interruption was not measured.'),
    expected:'Resume from the checkpoint without redoing what is already saved.'}:{
    tried:'Retomar a tradução guardada (diagnóstico automático do estado guardado).',
    happened:`Diagnóstico automático: estado guardado/retomável detectado${onde}`
      +(etapa?`; última etapa registrada: ${etapa}`:'')
      +(e?`; erro nomeado: ${e}`:'; a causa da interrupção não foi medida.'),
    expected:'Retomar do checkpoint sem refazer o que já está salvo.'};
  if(e||s)return en?{
    tried:`Use the translator (automatic diagnosis; recorded stage: ${s||'not recorded'}).`,
    happened:e?`Automatic diagnosis: named error: ${e}`
      :`Automatic diagnosis: recorded stage: ${s}; no named error recorded.`,
    expected:'Finish the recorded stage without the named error.'}:{
    tried:`Usar o Tradutor (diagnóstico automático; etapa registrada: ${s||'não registrada'}).`,
    happened:e?`Diagnóstico automático: erro nomeado: ${e}`
      :`Diagnóstico automático: etapa registrada: ${s}; nenhum erro nomeado registrado.`,
    expected:'Terminar a etapa registrada sem o erro nomeado.'};
  return en?{
    tried:'Use the translator (automatic diagnosis).',
    happened:'Automatic diagnosis: no stage/error recorded; cause not measured.',
    expected:'Work without error.'}:{
    tried:'Usar o Tradutor (diagnóstico automático).',
    happened:'Diagnóstico automático: sem etapa/erro registrados; causa não medida.',
    expected:'Funcionar sem erro.'};
}
// Mega patch tickets (grupos repetidos #50-#197): classifica o
// código já medido em grupo/veredito/prova faltante. Não fecha
// ticket, não inventa causa, estado limpo/parada não vira defeito.
const GRUPOS_TICKET={
 STATE_CLEAN:['estado limpo','ESTADO LIMPO','defeito não provado neste evento; nenhum patch funcional exigido por ele','QC visual de campo, se a qualidade for a pergunta'],
 STATE_USER_STOPPED:['parada da pessoa','AÇÃO HUMANA','a pessoa parou; não é morte súbita nem defeito provado','retomar e observar, se a pessoa quiser continuar'],
 STATE_AUTO_PAUSED:['auto-pausa do aparelho','AÇÃO DO APARELHO','pausa de proteção registrada; defeito não provado','retomar com aparelho descansado e observar'],
 STATE_GUARDADO_RETOMAR:['retomada guardada','GUARDADO/RETOMÁVEL','estado guardado detectado; causa da interrupção não medida; retomada não testada neste evento','apertar Retomar e registrar se continua do checkpoint sem refazer o salvo'],
 STATE_IN_PROGRESS:['execução em curso','RELATO','foto de execução em andamento; defeito não provado','esperar terminar ou registrar o estado final'],
 STATE_SEM_ARQUIVO:['entrada sem arquivo','VALIDAÇÃO','nenhum arquivo escolhido ainda; defeito não provado','escolher o arquivo e reproduzir, se falhar'],
 ERR_PARTIAL_SESSION:['sessão parcial','PARCIAL','parte pronta e parte pendente; checkpoint preservado é o fato a conferir','retomar do checkpoint; causa só com sinal medido (429/quota/rede)'],
 ERR_SUDDEN_DEATH:['interrupção sem evento','NÃO PROVADO','sessão terminou sem evento de parada; causa não medida','reproduzir registrando última etapa/erro nomeado'],
 ERR_PROVIDER_NETWORK:['rede/provedor','ERRO NOMEADO','falha de rede/provedor registrada; não prova defeito do pipeline local','repetir com rede/provedor e registrar status'],
 ERR_UNTRANSLATED_COPY:['tradução idêntica ao original','DEFEITO NOMEADO','parte idêntica não é tradução pronta: rejeitar/retry e, persistindo, needs_review','contagem idênticas/total e resultado do retry'],
 ERR_STALE_CACHE:['cache velho','ERRO NOMEADO','página mais velha que o guardado; não usar saída velha silenciosamente, descartar e recalcular','recarregar forçado e conferir versão servida'],
 ERR_SCAN_NO_OCR:['OCR de escaneado','NÃO MEDIDO','página escaneada sem texto aproveitável registrado; OCR lento não é OCR quebrado sem medição','medição OCR por página (rota/ms/chars/cache) e reprodução'],
 ERR_CROPBOX_CLIP:['geometria PDF','ERRO NOMEADO','texto fora da caixa acima do limiar medido','página/região afetada e QC visual'],
 ERR_HYDRATION_GAP:['hidratação de cache','ERRO NOMEADO','cache sem hidratação com partes faltando','retomar e conferir partes hidratadas/faltantes'],
 NO_PROOF:['sem prova','NÃO PROVADO','evidência insuficiente para classificar defeito','reproduzir com etapa/erro/progresso registrados (needs field repro)']};
export function classificacaoTicket(diag='', {sinais=null,en=false}={}){
  const m=String(diag||'').match(/\bcode=([A-Z_]{3,40})\b/);
  const code=m&&GRUPOS_TICKET[m[1]]?m[1]:'';
  const num=k=>Math.min(1e6,Math.max(0,Math.floor(Number(sinais?.[k])||0)));
  const fatos=[['erros429','429'],['quotaExcedida','quota'],['erros5xx','5xx'],
    ['errosCORS','CORS'],['tentativasTotais','tentativas']]
    .filter(([k])=>num(k)>0).map(([k,r])=>r+'='+num(k));
  const [grupo,veredito,interp,prova]=code?GRUPOS_TICKET[code]
    :['não classificado','NÃO PROVADO','código ausente ou desconhecido; nenhum diagnóstico inventado','reproduzir com código/etapa registrados'];
  return ['## Classificação automática (fato ≠ interpretação)',
    '- Grupo: '+grupo+' · código: '+(code||'ausente')+' · veredito: '+veredito,
    '- Fato medido: '+(fatos.length?'sinais '+fatos.join(' · '):'nenhum sinal de provedor contado')
      +' · temperatura nao-medida',
    '- Interpretação: '+interp+'.',
    '- Prova faltante: '+prova+'. Ticket não fecha por esta classificação.'].join('\n');
}
// Varredura 17/12: título [problema] só com erro/falha/parcial
// nomeado. Etapa em curso, concluída ou parada da pessoa/auto-pausa
// é [relato] — um clique e a prova continuam, só a semântica muda.
export function ticketEhRelato({stage='',error='',inFlight=0}={}){
  const e=String(error||''), s=String(stage||'');
  if(/Você parou|You stopped|pausou.*descansar|Pausei para o aparelho descansar/i.test(e)
      &&!ETAPA_PROBLEMA.test(s)) return true;
  if(e) return false;
  if(ETAPA_PROBLEMA.test(s)&&!/retomando sozinho/i.test(s)) return false;
  return true;
}
// Varredura 17/12: cache velho é página MAIS VELHA que o guardado.
// Suspiro antigo com página nova é atualização normal, não stale.
// Comparação numérica por trecho; versão malformada não inventa.
const versaoPartes=v=>{
  const m=String(v||'').trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  return m?m.slice(1).map(Number):null;
};
export function paginaMaisVelhaQueGuardado(version='',guardado=''){
  const a=versaoPartes(version), b=versaoPartes(guardado);
  if(!a||!b) return false;
  for(let i=0;i<3;i++){ if(a[i]!==b[i]) return a[i]<b[i]; }
  return false;
}
// Aba antiga não vira versão nova sozinha: publicada maior espera
// trabalho ativo, avisa com livro/guardado carregado e só troca
// sozinha parada e sem livro. Nunca apaga guardado/chaves.
export function novaVersaoDecisao({atual='',publicada='',running=false,extracted=false}={}){
  if(!paginaMaisVelhaQueGuardado(atual,publicada)) return 'igual';
  if(running) return 'esperar';
  return extracted?'avisar':'atualizar';
}
// Varredura 17/12 (#137-#140): DIAG do mangá conta páginas/balões
// do log já existente — só números, sem texto do livro nem chave.
// Resumo da auditoria manda; sem resumo, linhas por página contam
// total/vistas/balões (última leitura de cada página, sem duplicar).
export function provaMangaDoLog(log=''){
  const linhas=String(log||'').split('\n');
  const resumos=linhas.filter(l=>/ocr-manga-resumo/.test(l));
  if(resumos.length){
    const q={paginas:0,baloes:0,traduzidos:0,semTraducao:0,rejeitados:0,completo:1};
    for(const l of resumos){
      const g=k=>Number(l.match(new RegExp('\\b'+k+'=(\\d+)'))?.[1])||0;
      q.paginas+=g('paginas'); q.baloes+=g('baloes');
      q.traduzidos+=g('traduzidos'); q.semTraducao+=g('semTraducao');
      q.rejeitados+=g('rejeitados');
      if(!/\bcompleto=1\b/.test(l)) q.completo=0;
    }
    q.paginasVistas=q.paginas;
    return q.paginas?{manga:q}:{};
  }
  const porPagina=new Map(); let total=0, guardadas=0, segundaChance=0;
  for(const l of linhas){
    const m=l.match(/ocr-manga-pagina p\.(\d+)\/(\d+) fase=(lida|guardado|falha|segunda-chance)(?:.*\bbaloes=(\d+))?/);
    if(!m) continue;
    total=Math.max(total,Number(m[2])||0);
    // #185: segunda chance e volta nomeada a pagina que falhou,
    // nao loop nem pagina vista; guardada e replay sem regastar.
    if(m[3]==='segunda-chance'){ segundaChance++; continue; }
    if(m[3]==='guardado') guardadas++;
    if(m[3]!=='falha') porPagina.set(Number(m[1]),Number(m[4])||0);
  }
  if(!total) return {};
  return {manga:{paginas:total,paginasVistas:porPagina.size,
    baloes:[...porPagina.values()].reduce((a,b)=>a+b,0),
    guardadas,segundaChance,
    traduzidos:0,semTraducao:0,rejeitados:0,completo:0}};
}
// #185: log de etapa do ticket so guardava o titulo (#etapa); o
// detalhe (#detalhe) nomeia guardada/segunda chance/falha. Sem ele
// replay rapido parecia leitura nova e volta parecia loop.
export function rotEtapa(etapa='',detalhe=''){
  const e=String(etapa||'').trim(), d=String(detalhe||'').trim();
  return (d&&d!==e?e+' — '+d:e).slice(0,240);
}
export function codigoManga(proof={},{error='',stage='',inFlight=0,waiting=false}={}){
  const m=proof?.manga||{}, n=k=>Number(m[k])||0;
  if(!n('paginas')) return '';
  if(n('completo')) return 'STATE_CLEAN';
  const emCurso=!error&&(inFlight>0||waiting
    ||/Visão|Lendo os balões|retomando sozinho|^Traduzindo…|Detectando|Neuro/i.test(stage||''));
  if(emCurso&&n('paginasVistas')<n('paginas')) return 'STATE_IN_PROGRESS';
  if(n('semTraducao')||n('rejeitados')||n('paginasVistas')<n('paginas'))
    return 'ERR_PARTIAL_SESSION';
  return 'STATE_CLEAN';
}
export function diagManga(proof={}){
  const m=proof?.manga||{}, n=k=>Number(m[k])||0;
  if(!n('paginas')) return '';
  return '|mg='+(n('paginasVistas')<n('paginas')?n('paginasVistas')+'/':'')+n('paginas')
    +'|bal='+(n('traduzidos')||n('semTraducao')||n('rejeitados')?n('traduzidos')+'/':'')+n('baloes')
    +'|sem='+n('semTraducao')+'|rej='+n('rejeitados');
}
export const resumoMangaLog=a=>({pages:a?.metricas?.paginas||0,
  baloes:a?.metricas?.baloes||0,traduzidos:a?.metricas?.baloesTraduzidos||0,
  semTraducao:a?.metricas?.baloesSemTraducao||0,
  rejeitados:a?.metricas?.baloesRejeitadosVisao||0,completo:a?.complete?1:0});
export function notaVersaoGuardado(version='',guardado='',en=false){
  const g=String(guardado||'').replace(/[^\w.-]/g,'').slice(0,30);
  if(!g||g===version) return '';
  return paginaMaisVelhaQueGuardado(version,g)
    ? (en?` (saved data from ${g} — page may be stale cache; hard-reload)`
      :` (dados guardados da ${g} — página pode ser cache velho; recarrega forçado)`)
    : (en?` (saved data from ${g} — normal page update)`
      :` (dados guardados da ${g} — atualização normal da página)`);
}
