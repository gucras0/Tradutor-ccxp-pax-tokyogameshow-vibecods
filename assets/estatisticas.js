// Estatísticas agregadas e anônimas. Só contadores: nenhum IP, nome,
// fingerprint, conteúdo, chave ou localização precisa é aceito ou guardado.
import { pruneCounters } from './privacidade.js?v=1.2.149';
export const STAT_EVENTS = ['visita', 'tipo', 'comecou', 'terminou', 'exportou', 'erro', 'audiolivro', 'mp3', 'api', 'benchmark-pagina'];
// Benchmark agregado da Sala (opt-in no cliente): só ação fechada,
// faixa de tempo e versão. Sem nome/chave/conversa/IP/fingerprint.
export const BENCH_ACOES = ['abriu-pagina','clicou-abrir-sala','clicou-copiar-log','clicou-ticket','clicou-demo','clicou-benchmark','clicou-tutorial','travou-erro','travou-longo','tempo-sessao'];
export const BENCH_TEMPOS = ['ate-10s','10s-1min','1-5min','5min-mais'];
// Envelope versionado: agregado sem as três versões certas é recusado.
export const BENCH_PROTOCOL_ID='campo-v1';
export const BENCH_SCHEMA_VERSION=1;
export const BENCH_CONSENT_VERSION=1;
const TIPOS = ['livro', 'manga', 'comic', 'legenda', 'aprender'];
const FORMATOS = ['pdf', 'docx', 'epub', 'mobi', 'html', 'markdown', 'txt', 'cbz', 'srt', 'vtt', 'ass', 'mp3'];
const ETAPAS = ['inicio', 'leitura', 'glossario', 'traducao', 'ocr', 'diagramacao', 'exportacao', 'audiolivro', 'outra'];
const ROTAS = ['info','glossary-parse','projects','prompts','qa','export-markdown','export-report','glossary-audit','glossary-resolve','uniformize','diagnose','audit','provenance','alignment','automate'];
const APARELHOS = ['celular', 'tablet', 'computador'];
// Contador de visitas por site (mesmo Worker, contadores separados).
export const STAT_SITES = ['tradutor', 'sala', 'carrodogolpe', 'fix-my-code'];
// Observadora 9 auditada (externa Nemotron 24/12 18:37): metrica
// so existe com instrumento nomeado e valor finito. Sem instrumento
// medido e null honesto (padrao do projeto), nunca undefined, zero
// fingido nem excecao por ausencia de sensor no Moto G15.
export function metricaHonesta({ valor = null, instrumento = null } = {}) {
  const fonte = typeof instrumento === 'string' && instrumento.trim()
    ? instrumento.trim() : null;
  if (!fonte) return Object.freeze({ medido: null, fonte: 'nao-medido',
    valido: null, motivo: 'sem-instrumento' });
  if (!Number.isFinite(valor)) return Object.freeze({ medido: null,
    fonte, valido: null, motivo: 'valor-invalido' });
  return Object.freeze({ medido: valor, fonte, valido: true, motivo: null });
}
const clean = (v, list) => list.includes(v) ? v : null;
// Língua livre vira slug curto e limitado; nunca texto arbitrário longo.
// Língua é nome de língua, não texto livre: sem dígito, sem @, curto.
// Quem digitar outra coisa no campo não vira contador com nome próprio.
const lang = v => typeof v === 'string' && !/[0-9@]/.test(v) ? v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || null : null;

export function sanitizeStatEvent(body = {}, country = null, now = new Date()) {
  const event = clean(body.event, STAT_EVENTS);
  if (!event) return null;
  const out = { event };
  // Dia em que o evento aconteceu (o cliente manda em lote atrasado
  // para economizar KV): válido só dentro da retenção, sem futuro.
  if (/^\d{4}-\d{2}-\d{2}$/.test(body.dia || '')) {
    const limite = new Date(now); limite.setUTCDate(limite.getUTCDate() - 400);
    const amanha = new Date(now); amanha.setUTCDate(amanha.getUTCDate() + 1);
    if (body.dia >= limite.toISOString().slice(0, 10) && body.dia <= amanha.toISOString().slice(0, 10)) out.dia = body.dia;
  }
  const tipo = clean(body.tipo, TIPOS); if (tipo) out.tipo = tipo;
  const formato = clean(String(body.formato || '').toLowerCase(), FORMATOS); if (formato) out.formato = formato;
  const etapa = clean(body.etapa, ETAPAS); if (etapa) out.etapa = etapa;
  const aparelho = event === 'visita' ? clean(body.aparelho, APARELHOS) : null; if (aparelho) out.aparelho = aparelho; // aparelho só conta na visita; nos outros eventos nem viaja
  const rota = clean(body.rota, ROTAS); if (rota) out.rota = rota;
  const site = clean(body.site, STAT_SITES); if (site) out.site = site;
  if (event === 'benchmark-pagina') {
    if (site !== 'sala') return null; // benchmark da página é só da Sala
    if (body.protocol_id !== BENCH_PROTOCOL_ID || body.schema_version !== BENCH_SCHEMA_VERSION || body.consent_version !== BENCH_CONSENT_VERSION) return null;
    out.protocol_id = BENCH_PROTOCOL_ID; out.schema_version = BENCH_SCHEMA_VERSION; out.consent_version = BENCH_CONSENT_VERSION;
    const acao = clean(body.acao, BENCH_ACOES); if (!acao) return null; out.acao = acao;
    const faixaTempo = clean(body.faixaTempo, BENCH_TEMPOS); if (faixaTempo) out.faixaTempo = faixaTempo;
    if (/^labs\d+$/.test(body.versao || '')) out.versao = body.versao;
  }
  const origem = lang(body.origem); if (origem) out.origem = origem;
  const destino = lang(body.destino); if (destino) out.destino = destino;
  if (/^[A-Z]{2}$/.test(country || '') && country !== 'XX' && country !== 'T1') out.pais = country;
  return out;
}

// Chaves de contador derivadas do evento já saneado.
export function statCounterKeys(ev, date = new Date()) {
  const dia = ev.dia || date.toISOString().slice(0, 10); // dia do evento, não do envio em lote
  // Visita de outro site conta só no contador dele: não polui o funil do Tradutor.
  if (ev.site && ev.site !== 'tradutor') {
    if (ev.event === 'visita') return [`site:${ev.site}:visita`, `site:${ev.site}:dia:${dia}`];
    if (ev.site === 'sala' && ev.event === 'benchmark-pagina' && ev.acao) {
      const keys = [`site:sala:bench:acao:${ev.acao}`, `site:sala:bench:dia:${dia}:${ev.acao}`];
      if (ev.faixaTempo) keys.push(`site:sala:bench:tempo:${ev.faixaTempo}`);
      if (ev.versao) keys.push(`site:sala:bench:versao:${ev.versao}`);
      return keys;
    }
    return [];
  }
  const keys = [`ev:${ev.event}`, `dia:${dia}:${ev.event}`];
  if (ev.site === 'tradutor' && ev.event === 'visita') keys.push('site:tradutor:visita', `site:tradutor:dia:${dia}`);
  if (ev.tipo) keys.push(`tipo:${ev.tipo}:${ev.event}`);
  if (ev.event === 'comecou' && ev.origem && ev.destino) keys.push(`par:${ev.origem}>${ev.destino}`);
  if (ev.formato) keys.push(`formato:${ev.formato}`);
  if (ev.event === 'erro' && ev.etapa) keys.push(`erro:${ev.etapa}`);
  if (ev.aparelho && ev.event === 'visita') keys.push(`aparelho:${ev.aparelho}`);
  if (ev.pais && ev.event === 'visita') keys.push(`pais:${ev.pais}`);
  if (ev.event === 'api' && ev.rota) keys.push(`api:${ev.rota}`);
  return keys;
}

// Economia de KV (plano gratuito: writes são o gargalo): todos os
// contadores vivem num documento JSON único. Um lote de eventos =
// 1 get + 1 put, em vez de get+put por chave de contador.
export const COUNTERS_KEY = 'stats:counters:v1';
const LEGACY_PREFIXES = ['ev:', 'dia:', 'tipo:', 'par:', 'formato:', 'erro:', 'aparelho:', 'pais:', 'api:', 'site:'];

export function statDeltas(events, date = new Date()) {
  const deltas = {};
  for (const ev of events) for (const key of statCounterKeys(ev, date)) deltas[key] = (deltas[key] || 0) + 1;
  return deltas;
}

async function loadCounters(kv) {
  const doc = await kv.get(COUNTERS_KEY);
  if (doc) { try { return JSON.parse(doc) || {}; } catch { return {}; } }
  // Migração única do formato antigo (uma chave por contador): lê só
  // contadores — nunca vídeo/ícone, que moram no mesmo KV.
  const counters = {};
  let cursor;
  do {
    const page = await kv.list({ cursor, limit: 1000 });
    const names = page.keys.map(k => k.name).filter(n => LEGACY_PREFIXES.some(p => n.startsWith(p)));
    await Promise.all(names.map(async name => { counters[name] = Number(await kv.get(name)) || 0; }));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return counters;
}

export async function recordStatEvents(kv, events, date = new Date()) {
  if (!events.length) return {};
  const deltas = statDeltas(events, date);
  const counters = await loadCounters(kv);
  for (const [key, n] of Object.entries(deltas)) counters[key] = (counters[key] || 0) + n;
  pruneCounters(counters, date); // dia velho sai: retenção de 400 dias
  await kv.put(COUNTERS_KEY, JSON.stringify(counters));
  return deltas;
}

export async function recordStatEvent(kv, ev, date = new Date()) {
  return Object.keys(await recordStatEvents(kv, [ev], date));
}

export async function readStats(kv) {
  return summarizeStats(await loadCounters(kv));
}

const pick = (counters, prefix) => Object.fromEntries(
  Object.entries(counters).filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => [k.slice(prefix.length), v]).sort((a, b) => b[1] - a[1]));

export function summarizeStats(counters = {}) {
  const eventos = pick(counters, 'ev:');
  const dias = {};
  for (const [k, v] of Object.entries(counters)) {
    const m = k.match(/^dia:(\d{4}-\d{2}-\d{2}):(.+)$/);
    if (m) (dias[m[1]] ??= {})[m[2]] = v;
  }
  const tipos = {};
  for (const [k, v] of Object.entries(counters)) {
    const m = k.match(/^tipo:([^:]+):(.+)$/);
    if (m) (tipos[m[1]] ??= {})[m[2]] = v;
  }
  const porSite = {};
  for (const site of STAT_SITES) {
    const total = counters[`site:${site}:visita`] || 0;
    const porDiaSite = {};
    for (const [k, v] of Object.entries(counters)) {
      const m = k.match(new RegExp(`^site:${site}:dia:(\\d{4}-\\d{2}-\\d{2})$`));
      if (m) porDiaSite[m[1]] = v;
    }
    porSite[site] = { visitas: site === 'tradutor' ? Math.max(total, eventos.visita || 0) : total, porDia: porDiaSite };
    if (site === 'sala') {
      const benchDia = {};
      for (const [k, v] of Object.entries(counters)) {
        const m = k.match(/^site:sala:bench:dia:(\d{4}-\d{2}-\d{2}):(.+)$/);
        if (m) (benchDia[m[1]] ??= {})[m[2]] = v;
      }
      porSite[site].benchmark = {
        acoes: pick(counters, 'site:sala:bench:acao:'),
        tempos: pick(counters, 'site:sala:bench:tempo:'),
        versoes: pick(counters, 'site:sala:bench:versao:'),
        porDia: Object.fromEntries(Object.entries(benchDia).sort())
      };
    }
  }
  const comecou = eventos.comecou || 0, terminou = eventos.terminou || 0;
  const semanas = {};
  for (const [dia, evs] of Object.entries(dias)) {
    const d = new Date(dia + 'T12:00:00Z');
    const seg = new Date(d); seg.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const chave = seg.toISOString().slice(0, 10);
    for (const [e, v] of Object.entries(evs)) (semanas[chave] ??= {})[e] = (semanas[chave][e] || 0) + v;
  }
  const funil = ['visita', 'tipo', 'comecou', 'terminou', 'exportou'].map(e => ({ etapa: e, total: eventos[e] || 0 }));
  const diasOrdenados = Object.keys(dias).sort();
  const periodo = diasOrdenados.length ? { inicio: diasOrdenados[0], fim: diasOrdenados[diasOrdenados.length - 1] } : null;
  for (const t of TIPOS) tipos[t] ??= {};
  return {
    periodo,
    funil,
    porSemana: Object.fromEntries(Object.entries(semanas).sort()),
    api: pick(counters, 'api:'),
    eventos,
    taxaConclusao: comecou ? terminou / comecou * 100 : null,
    conclusaoNumerador: terminou, conclusaoDenominador: comecou,
    porDia: Object.fromEntries(Object.entries(dias).sort()),
    porTipo: tipos,
    paresDeLinguas: pick(counters, 'par:'),
    formatos: { ...Object.fromEntries(FORMATOS.map(f => [f, 0])), ...pick(counters, 'formato:') },
    errosPorEtapa: { ...Object.fromEntries(ETAPAS.map(f => [f, 0])), ...pick(counters, 'erro:') },
    aparelhos: { ...Object.fromEntries(APARELHOS.map(f => [f, 0])), ...pick(counters, 'aparelho:') },
    paises: pick(counters, 'pais:'),
    porSite
  };
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const table = (title, obj) => {
  const rows = Object.entries(obj || {});
  const max = Math.max(1, ...rows.map(([, v]) => typeof v === 'number' ? v : Object.values(v).reduce((a, b) => a + b, 0)));
  return `<h2>${esc(title)}</h2>` + (rows.length
    ? rows.map(([k, v]) => {
        const total = typeof v === 'number' ? v : Object.values(v).reduce((a, b) => a + b, 0);
        const detalhe = typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a}: ${b}`).join(' · ') : v;
        return `<div class="row"><span>${esc(k)}</span><span class="bar"><i style="width:${Math.round(total / max * 100)}%"></i></span><b>${esc(detalhe)}</b></div>`;
      }).join('')
    : '<p>Ainda nada.</p>');
};
const funnelHtml = funil => {
  const max = Math.max(1, ...(funil || []).map(f => f.total));
  const visitas = (funil || [])[0]?.total || 0;
  return '<h2>Funil: visita → tipo → começou → terminou → exportou</h2>' +
    (funil || []).map(f => `<div class="row"><span>${esc(f.etapa)}</span><span class="bar"><i style="width:${Math.round(f.total / max * 100)}%"></i></span><b>${f.total}${f.etapa !== 'visita' ? ` (${f.total}/${visitas}${visitas ? ` = ${(f.total / visitas * 100).toFixed(2)}% das visitas` : ''})` : ''}</b></div>`).join('');
};

export function statsPanelHtml(stats, lang = 'pt') {
  const titulo = String(lang).toLowerCase().startsWith('en') ? 'Statistics' : 'Estatísticas';
  const e = stats.eventos || {};
  return `<!doctype html><html lang="${titulo === 'Statistics' ? 'en' : 'pt-BR'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo} — Tradutor de Livros RPG</title>
<style>body{font-family:Georgia,serif;background:#17243d;color:#fff;max-width:760px;margin:auto;padding:20px}h1{color:#f4c542}table{width:100%;border-collapse:collapse;background:rgba(255,255,255,.08)}td{padding:8px;border-bottom:1px solid rgba(255,255,255,.2)}td:last-child{text-align:right}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.card{background:rgba(255,255,255,.1);border-radius:14px;padding:14px}.card b{font-size:2em;display:block;color:#f4c542}.row{display:grid;grid-template-columns:170px 1fr auto;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.15)}.bar{background:rgba(255,255,255,.12);border-radius:99px;height:16px;overflow:hidden}.bar i{display:block;height:100%;background:#f4c542;border-radius:99px}a{color:#f4c542}</style></head>
<body><div id="film" style="position:relative;width:min(560px,92vw);aspect-ratio:3/2;margin:auto;border-radius:18px;overflow:hidden;background:#000" role="img" aria-label="Cena ficcional gerada por IA: a turma no hall do elevador em Moema, em filme de vídeo em loop pelas 6 cenas do tour, 30 segundos por cena">
<img id="film-img" src="https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/moema-estatisticas.svg" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
<video id="film-video" muted autoplay loop playsinline preload="auto" poster="https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/moema-estatisticas.svg" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>
<div id="film-icon" aria-hidden="true" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.7rem;color:#fff;background:rgba(10,16,32,.55);opacity:0;transition:opacity .25s ease;pointer-events:none"></div></div>
<script type="module">(async function(){var base='https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/',imgs=['moema-estatisticas','moema-1-chegada','moema-2-sala','moema-3-cozinha','moema-4-quarto','moema-5-saida'],v=document.getElementById('film-video'),img=document.getElementById('film-img'),btn=document.getElementById('film-icon'),i=0,manual=matchMedia('(prefers-reduced-motion: reduce)').matches,failed=false,timer=null,started=0,remaining=30000;
function paused(){return manual||document.hidden||failed}
var blocked=false;function tryPlay(){if(paused())return;var pr=v.play();if(pr&&pr.catch)pr.catch(function(){blocked=true;paint()})}
function paint(){var show=!failed;v.style.opacity=show?'1':'0';img.style.opacity=show?'0':'1';v.setAttribute('aria-pressed',String(manual));if(blocked&&!manual){btn.textContent='▶';btn.style.opacity='1'}if(paused())v.pause()}
function load(){failed=false;blocked=false;v.poster=base+imgs[i]+'.svg';img.src=base+imgs[i]+'.svg';var vb='https://tradutor-livros-rpg-api.guca0.workers.dev/videos/';v.replaceChildren(...[['webm','video/webm; codecs=vp9'],['mp4','video/mp4']].map(([ext,type])=>{const so=document.createElement('source');so.src=vb+imgs[i]+'.'+ext+'?v=1.2.149';so.type=type;return so}));v.load();tryPlay();paint()}
function schedule(){clearTimeout(timer);paint();tryPlay();if(paused())return;started=Date.now();timer=setTimeout(function(){i=(i+1)%imgs.length;remaining=30000;load();schedule()},remaining)}
function freeze(){if(timer&&started)remaining=Math.max(500,remaining-(Date.now()-started));clearTimeout(timer);timer=null;paint()}
v.addEventListener('error',function(e){if(e.target===v||e.target===v.lastElementChild){failed=true;paint()}},true);v.addEventListener('playing',function(){blocked=false;failed=false;paint()});v.addEventListener('canplay',tryPlay);document.addEventListener('pointerdown',function(e){if(e.target===btn||e.target===v)return;if(blocked&&!manual){blocked=false;tryPlay()}});v.style.cursor='pointer';v.title='Toque para pausar ou retomar o filme';var iconTimer=null;function flash(s){btn.textContent=s;btn.style.opacity='1';clearTimeout(iconTimer);iconTimer=setTimeout(function(){if(!blocked)btn.style.opacity='0'},750)}v.setAttribute('role','button');v.setAttribute('tabindex','0');v.setAttribute('aria-label','Filme das cenas de Moema: toque para pausar ou retomar');v.addEventListener('click',function(){if(blocked&&!manual){blocked=false;flash('▶');schedule();return}manual=!manual;flash(manual?'⏸':'▶');manual?freeze():schedule()});
document.addEventListener('visibilitychange',function(){document.hidden?freeze():schedule()});load();schedule()})();</script>
<p style="text-align:center"><small>Luria confere os números crus no hall do elevador. Imagem própria desta página, gerada por IA: cena impossível e ficcional, não é foto real nem encontro histórico.</small></p>
<h1>📊 ${titulo}</h1>
<p>Período exato dos dados: <b>${stats.periodo ? `${stats.periodo.inicio} a ${stats.periodo.fim}` : 'sem dados ainda (0 eventos)'}</b>. Números crus, zeros incluídos, percentuais sempre com numerador/denominador.</p>
<p>Contadores agregados e anônimos. Sem IP, sem nome, sem fingerprint, sem conteúdo de livro, sem chave, sem localização precisa — só país agregado. Aviso honesto: acessos simultâneos podem subcontar um pouco e os eventos chegam em lote, então o número pode atrasar alguns minutos (o contador é soma simples, sem maquiagem).</p>
<div class="cards">
<div class="card"><b>${e.visita || 0}</b>visitas</div>
<div class="card"><b>${e.comecou || 0}</b>começaram</div>
<div class="card"><b>${e.terminou || 0}</b>terminaram</div>
<div class="card"><b>${stats.taxaConclusao == null ? `${stats.conclusaoNumerador || 0}/${stats.conclusaoDenominador || 0}` : `${stats.conclusaoNumerador}/${stats.conclusaoDenominador} = ${stats.taxaConclusao.toFixed(2)}%`}</b>taxa de conclusão (terminou/começou)</div>
<div class="card"><b>${e.erro || 0}</b>erros</div>
<div class="card"><b>${e.audiolivro || 0}</b>audiolivro ouvido</div>
<div class="card"><b>${e.mp3 || 0}</b>MP3 baixados</div>
<div class="card"><b>${e.api || 0}</b>chamadas de API</div>
</div>
<p>Exportar súmula: <a href="/statistics.md">Markdown</a> · <a href="/statistics.txt">texto</a> · <a href="/v1/stats">JSON</a></p>
${funnelHtml(stats.funil)}
${table('Por dia', stats.porDia)}
${table('Por semana (segunda-feira)', stats.porSemana)}
${table('Por tipo (livro/mangá/comic/legenda)', stats.porTipo)}
${table('Pares de línguas', stats.paresDeLinguas)}
${table('Formatos exportados', stats.formatos)}
${table('Erros por etapa', stats.errosPorEtapa)}
${table('Aparelhos', stats.aparelhos)}
${worldMapHtml(stats.paises)}
${table('Países (agregado)', stats.paises)}
${table('Visitas por site', Object.fromEntries(Object.entries(stats.porSite || {}).map(([k, v]) => [k, v.visitas])))}
${table('Benchmark da página da Sala — ações (opt-in, agregado)', stats.porSite?.sala?.benchmark?.acoes)}
${table('Benchmark da página da Sala — tempo na página', stats.porSite?.sala?.benchmark?.tempos)}
${table('Benchmark da página da Sala — versões', stats.porSite?.sala?.benchmark?.versoes)}
${table('API por rota', stats.api)}
<p><a href="https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/">Tradutor de Livros RPG</a> · dados em JSON: <a href="/v1/stats">/v1/stats</a></p>
</body></html>`;
}

export function statsSummaryText(stats, markdown = true) {
  const h = markdown ? '## ' : '';
  const lines = [`${markdown ? '# ' : ''}Súmula de estatísticas — Tradutor de Livros RPG`, '', `Período exato: ${stats.periodo ? stats.periodo.inicio + ' a ' + stats.periodo.fim : 'sem dados ainda (0 eventos)'}`, 'Números crus, zeros incluídos, percentuais com numerador/denominador.', '',
    'Contadores agregados e anônimos: sem IP, nome, fingerprint, conteúdo, chave ou localização precisa.', ''];
  const e = stats.eventos || {};
  lines.push(`${h}Totais`, `visitas: ${e.visita || 0} · tipos escolhidos: ${e.tipo || 0} · começaram: ${e.comecou || 0} · terminaram: ${e.terminou || 0} · exportaram: ${e.exportou || 0} · erros: ${e.erro || 0} · audiolivro: ${e.audiolivro || 0} · MP3: ${e.mp3 || 0} · API: ${e.api || 0} · taxa de conclusão: ${stats.conclusaoNumerador || 0}/${stats.conclusaoDenominador || 0}${stats.taxaConclusao == null ? '' : ' = ' + stats.taxaConclusao.toFixed(2) + '%'}`, '');
  lines.push(`${h}Funil`, ...(stats.funil || []).map(f => `- ${f.etapa}: ${f.total}${f.etapa !== 'visita' && stats.funil[0]?.total ? ` (${f.total}/${stats.funil[0].total} = ${(f.total / stats.funil[0].total * 100).toFixed(2)}% das visitas)` : ''}`), '');
  const sec = (title, obj) => {
    lines.push(`${h}${title}`);
    const rows = Object.entries(obj || {});
    lines.push(...(rows.length ? rows.map(([k, v]) => `- ${k}: ${typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a}: ${b}`).join(', ') : v}`) : ['- ainda nada']), '');
  };
  sec('Por dia', stats.porDia); sec('Por semana', stats.porSemana); sec('Por tipo', stats.porTipo);
  sec('Pares de línguas', stats.paresDeLinguas); sec('Formatos', stats.formatos);
  sec('Erros por etapa', stats.errosPorEtapa); sec('Aparelhos', stats.aparelhos);
  sec('Países (agregado)', stats.paises); sec('Visitas por site', Object.fromEntries(Object.entries(stats.porSite || {}).map(([k, v]) => [k, v.visitas]))); sec('Benchmark da página da Sala — ações (opt-in, agregado)', stats.porSite?.sala?.benchmark?.acoes); sec('Benchmark da página da Sala — tempo na página', stats.porSite?.sala?.benchmark?.tempos); sec('Benchmark da página da Sala — versões', stats.porSite?.sala?.benchmark?.versoes); sec('API por rota', stats.api);
  return lines.join('\n');
}

// Mapa-múndi simples embutido: grade de pontos dos continentes + um ponto
// no CENTRO de cada país, tamanho pela contagem agregada. Sem CDN, sem
// localização precisa, sem IP — só o país agregado do header da Cloudflare.
export const COUNTRY_CENTROIDS = {
  BR:[-10,-52],US:[39,-98],CA:[57,-102],MX:[23,-102],AR:[-35,-65],CL:[-33,-71],CO:[4,-74],PE:[-9,-75],VE:[8,-66],EC:[-1,-78],BO:[-17,-65],PY:[-23,-58],UY:[-33,-56],GT:[15,-90],CU:[21,-78],DO:[19,-70],PR:[18,-66],ES:[40,-4],PT:[39,-8],FR:[47,2],DE:[51,10],IT:[43,12],GB:[54,-2],IE:[53,-8],NL:[52,5],BE:[50,4],CH:[47,8],AT:[48,14],PL:[52,19],CZ:[50,15],SK:[49,20],HU:[47,20],RO:[46,25],BG:[43,25],GR:[39,22],HR:[45,16],RS:[44,21],BA:[44,18],SI:[46,15],UA:[49,32],RU:[60,90],SE:[62,15],NO:[65,13],DK:[56,10],FI:[64,26],EE:[59,25],LV:[57,25],LT:[56,24],TR:[39,35],IL:[31,35],PS:[32,35],LB:[34,36],SY:[35,38],IQ:[33,44],IR:[32,53],SA:[24,45],AE:[24,54],EG:[27,30],DZ:[28,2],MA:[32,-6],TN:[34,9],NG:[10,8],KE:[1,38],ZA:[-29,25],AO:[-13,18],MZ:[-18,35],ET:[9,40],GH:[8,-1],CI:[8,-5],SN:[14,-14],CM:[6,12],TZ:[-6,35],UG:[1,32],IN:[21,78],PK:[30,70],BD:[24,90],LK:[8,81],NP:[28,84],CN:[35,105],TW:[24,121],HK:[22,114],JP:[37,138],KR:[37,128],MN:[47,105],KZ:[48,67],UZ:[41,64],TH:[16,101],VN:[16,107],MY:[4,102],ID:[-3,120],PH:[13,122],MM:[22,96],KH:[13,105],SG:[1,104],AU:[-25,134],NZ:[-42,173],PG:[-6,147],FJ:[-18,178],IS:[65,-19],GL:[72,-40],AL:[41,20],MK:[42,22],ME:[43,19],GE:[42,44],AM:[40,45],AZ:[40,48],BY:[53,28],MD:[47,29],LT2:[56,24],ZW:[-19,30],ZM:[-14,28],MG:[-19,47],SD:[15,30],LY:[27,17],AF:[34,67],YE:[15,48],OM:[21,57],QA:[25,51],KW:[29,48],JO:[31,37],CY:[35,33],MT:[36,14],LU:[50,6],IS2:[65,-19]
};
// Grade grosseira dos continentes (96x42), 1 = terra. Só referência visual.
const LAND = [
'                                                                                                ',
'          #######        ##                                                                     ',
'       ############   #######        ####  #################################################   ',
'     ################  #####      ############################################################# ',
'    ##################           #############################################################  ',
'     ################             ############################################################   ',
'      ##############               ##########################################################    ',
'       ############                 ####  ##################################################     ',
'        ##########                       ################################################       ',
'         ########                         #############################################         ',
'          ######                           ##########################################           ',
'           #####                            ########################################            ',
'            ####                             #####################################              ',
'             ###                              ##################################                ',
'              ##        ##                     ################################                 ',
'               #      ######                    ##############################                  ',
'                     ########                    ############################                   ',
'                    ##########                    ##########################                    ',
'                   ############                   ########################                     ',
'                   #############                   ######################                      ',
'                    ############                    ####################                       ',
'                     ##########                      ##################                        ',
'                      ########                        ################                         ',
'                       ######                          ##############                          ',
'                       #####                            ############                           ',
'                        ####                             ##########                            ',
'                         ###                              ########                             ',
'                         ##                                ######      ###                       ',
'                          #                                 ####      #####                      ',
'                                                             ##        ###                       ',
'                                                                                                ',
];
export function worldMapHtml(paises = {}) {
  const W = 960, H = 480;
  const x = lon => (lon + 180) / 360 * W, y = lat => (90 - lat) / 180 * H;
  const gw = W / 96, gh = H / LAND.length;
  let dots = '';
  LAND.forEach((row, r) => { [...row.padEnd(96)].forEach((c, col) => { if (c === '#') dots += `<circle cx="${(col * gw + gw / 2).toFixed(1)}" cy="${(r * gh + gh / 2).toFixed(1)}" r="3" fill="rgba(255,255,255,.28)"/>`; }); });
  const entries = Object.entries(paises).filter(([cc]) => COUNTRY_CENTROIDS[cc]);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  const bubbles = entries.map(([cc, v]) => {
    const [lat, lon] = COUNTRY_CENTROIDS[cc];
    const r = 6 + Math.sqrt(v / max) * 22;
    return `<g><circle cx="${x(lon).toFixed(1)}" cy="${y(lat).toFixed(1)}" r="${r.toFixed(1)}" fill="rgba(244,197,66,.75)" stroke="#f4c542"/><text x="${x(lon).toFixed(1)}" y="${(y(lat) + 4).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="bold" fill="#17243d">${esc(cc)} ${v}</text></g>`;
  }).join('');
  const unknown = Object.entries(paises).filter(([cc]) => !COUNTRY_CENTROIDS[cc]);
  return `<h2>Mapa-múndi dos usuários (por país, agregado)</h2>
<p>Ponto no centro de cada país, tamanho pela quantidade. Sem localização precisa e sem IP.</p>
<svg viewBox="0 0 ${W} ${H}" style="width:100%;background:rgba(255,255,255,.06);border-radius:14px" role="img" aria-label="Mapa-múndi com usuários por país">${dots}${bubbles}</svg>
${entries.length ? '' : '<p>Ainda nenhum país registrado.</p>'}${unknown.length ? `<p>Outros países: ${unknown.map(([cc, v]) => `${esc(cc)}: ${v}`).join(' · ')}</p>` : ''}`;
}
