// Service worker do Tradutor.
// A versão vem do registro (sw.js?v=<versão> em assets/basico.js): trocar
// a versão num lugar só renova cache e pré-cache. Antes era preciso
// lembrar de trocar V aqui e o ?v= em cada import à mão.
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = `tradutor-livros-rpg-${VERSION}`;
const RUNTIME = 'tradutor-runtime-estavel'; // 1.1.227: tessdata/CDN versionado no caminho, cache vale entre versões
const v = path => `${path}?v=${VERSION}`;
// Todos os módulos do site: offline de verdade não pode depender de a
// pessoa já ter visitado cada oficina. São ~640 KB no total.
const MODULES = ['boot', 'acessibilidade', 'avaliacao', 'api', 'app', 'basico', 'aprender', 'audiolivro', 'biblioteca', 'busca', 'capas', 'casos-falante', 'cdn', 'concordancia', 'cpu-worker', 'diagrama', 'diagramas', 'diagramacao-ml', 'estatisticas', 'exportar', 'latex-export', 'latex-gates', 'latex-pr1-pr2', 'latex-ir', 'gates-g31-g33', 'config-decisoes', 'latex-engine-guard', 'latex-texlyre', 'fase6', 'fila', 'filme', 'guia', 'ia-labs-documentos', 'idioma', 'interop', 'juridico', 'layout', 'legendas', 'leitor', 'leitura', 'local-ia', 'modelo-local', 'modelo-local-worker', 'modelo-local-wasm-worker', 'hy-mt3-worker', 'qwen-gguf-worker', 'sha256-incremental', 'hash-rapido-seguro', 'estacao', 'manga', 'memoria', 'multilingue', 'linguas-indigenas-brasil', 'linguas-fronteira-brasil', 'catalogo-7000', 'musica', 'musica-plugin-teste', 'p2p', 'qrcode', 'obsidian', 'packs', 'pares', 'privacidade', 'qualidade', 'providers', 'relatorio', 'srd', 'terminal', 'gpu-estado', 'ganho-gpu', 'ticket-relay', 'sensores-ticket', 'medicoes-ticket', 'tipos', 'vlm-layout', 'comparador-ias', 'motor-ia', 'worker-pool', 'live-glossary', 'perfis-pdf', 'ocr-rota', 'ledger-local', 'token-base', 'hash', 'zip', 'gate', 'document-ir', 'neurotranslation', 'neuro-ui', 'botao-unico', 'nllb-qwen-cascata', 'rota-linguas', 'trace-regiao', 'fanout', 'parallel-executor', 'translation-bus', 'scheduler', 'swarm', 'evidence', 'evidence-record', 'magic-gate', 'renderer-contract', 'golden-diagnostic', 'closure-ledger', 'quantum-experimento', 'triagem-ml', 'boot-triagem-ml', 'ml-local', 'llm-feedback', 'feedback', 'ml-orquestrador', 'api-orquestrador', 'translation-quality-gate', 'campo-frio', 'arquivos', 'editorial-g123', 'editorial-ui', 'manga-hibrido', 'manga-page-pipeline', 'manga-invariante', 'manga-reconstrucao-arte', 'manga-reconstrucao-textura', 'manga-reconstrucao-geometrica', 'manga-fontes', 'manga-balao-rede', 'manga-fila-leve', 'escritas-unicode', 'benchmark-local', 'benchmark-qwen-g15', 'mesa-persistencia', 'mesa-trystero', 'motor-sequencia', 'hy-prompt', 'download-retomavel', 'checkpoint-desenho', 'idb-checkpoint', 'opfs-sync', 'opfs-sync-core', 'opfs-sync-worker', 'web-locks', 'revisao-local', 'cluster-local', 'aleatorio-random-org', 'patch-394', 'saidas', 'instantaneo', 'link-manga', 'sanitizar', 'ocr-catalogo', 'ocr-ia-leve', 'upscale-ia', 'fechamento', 'integridade-local', 'midia-tv-br', 'blocos-pequenos', 'saida-imagem', 'esteganografia', 'qwen-candidato', 'tux-math', 'vtt-dados', 'gravewright-hand', 'gravewright-drawing', 'swade-initiative-tracker-cartas', 'lipefl-ampliacao-calc'];
const LANGUAGES = ['keys', 'en', 'es', 'gn', 'fr', 'ar', 'da', 'de', 'zh-CN', 'ja', 'ru', 'sl', 'uk', 'az', 'it', 'rm', 'fa', 'af', 'zu', 'xh', 'id', 'eo', 'sv', 'ga', 'jv', 'zh-TW', 'hi', 'ko', 'tr', 'vi', 'th', 'pl', 'nl', 'he', 'tup', 'sux', 'ms'];
// Instalação LEVE (campo: abertura demorava): só a tela principal e
// seus imports estáticos. O completo (todos os módulos, 37 línguas,
// capas) entra sob pedido ou em segundo plano tardio — antes eram
// ~1 MB de JS + 2,4 MB de dicionários competindo com a abertura.
// v1 congelada (12/12/2026, Gustavo): install só com o caminho de
// 1 botão — abrir PDF selecionável, língua, chave, traduzir/Retomar,
// baixar PDF pronto, ticket. Extras (audiolivro, srd, zip, exportar,
// diagrama, concordância, qualidade, interop, guia, multilíngue,
// documentos) NÃO baixam no install: carregam sob clique/uso e o
// pré-cache completo (SHELL, botão offline) continua com tudo.
const CORE_ESSENTIAL = ['.', 'index.html', 'manifest.webmanifest',
  // 1.1.221: fecho dos imports estáticos do boot (basico+api) —
  // sem eles o install leve quebrava offline antes do runtime.
  v('assets/boot.js'), v('assets/basico.js'), v('assets/ocr-rota.js'), v('assets/providers.js'),
  v('assets/terminal.js'), v('assets/sanitizar.js'), v('assets/sensores-ticket.js'), v('assets/api.js'),
  v('assets/layout.js'), v('assets/cdn.js'), v('assets/zip.js'),
  v('assets/vendor/jszip-3.10.1.min.js'), // CBZ entra sem jsDelivr (evolução 02/01/2027)
  v('assets/exportar.js'), v('assets/latex-export.js'), v('assets/latex-gates.js'), v('assets/latex-pr1-pr2.js'), v('assets/latex-ir.js'), v('assets/gates-g31-g33.js'), v('assets/config-decisoes.js'), v('assets/latex-engine-guard.js'), v('assets/latex-texlyre.js'), v('assets/audiolivro.js'), v('assets/concordancia.js'),
  v('assets/diagrama.js'), v('assets/srd.js'), v('assets/qualidade.js'),
  v('assets/token-base.js'), v('assets/hash.js'), v('assets/gate.js'),
  v('assets/document-ir.js'), v('assets/evidence.js'), v('assets/evidence-record.js'), v('assets/magic-gate.js'), v('assets/quantum-experimento.js'),
  v('assets/campo-frio.js'), v('assets/llm-feedback.js'),
  v('assets/translation-quality-gate.js'), v('assets/patch-394.js'), v('assets/api-orquestrador.js'),
  v('assets/editorial-g123.js'), v('assets/aleatorio-random-org.js'),
  // 1.1.406 campo: fecho de abertura inteiro junto no install
  // (no-store), para não misturar módulo novo com velho na propagação.
  v('assets/saidas.js'), v('assets/instantaneo.js'), v('assets/app.js'), v('assets/acessibilidade.js'),
  v('assets/biblioteca.js'), v('assets/idioma.js'), v('assets/privacidade.js'),
  v('assets/tipos.js'),
  'assets/icon-192.svg', 'assets/icon-512.svg'];
const CORE = CORE_ESSENTIAL;
// Pré-cache completo (botão "Guardar para usar offline"): dicionários
// das 37 línguas, cenas e motores de CDN versionados. Vídeo e música
// ficam de fora — pesados e de rede, dito na tela.
const SHELL = [...CORE, 'docs/termos-e-privacidade.md', 'docs/termos-e-privacidade.en.md',
  'docs/suporte-sla.md', 'docs/suporte-sla.en.md', 'funcionalidades.html', 'formulario-falante.html', 'validar.html', 'swarm.html', 'forja.html', 'mesa-livre.html', 'agpl.html', 'licenca.html', 'conformidade-agpl.html', 'THIRD-PARTY-LICENSES.md', 'LICENSE', 'contrato-ticket.html', v('assets/app.css'),
  ...MODULES.map(name => v(`assets/${name}.js`)),
  ...LANGUAGES.map(code => v(`assets/i18n/${code}.json`)),
  v('assets/data/iso639-3-mundo.tsv'), 'assets/icon-maskable-512.svg', v('assets/logo-rubiks-cube-human-rights.svg'),
  'assets/moema-1-chegada.svg', 'assets/moema-2-sala.svg', 'assets/moema-3-cozinha.svg',
  'assets/moema-4-quarto.svg', 'assets/moema-5-saida.svg', 'assets/moema-estatisticas.svg'];
const CDN_CORE = ['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js', 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/path.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/enums.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/errors.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/libarchive.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/pointer.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/bridge.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/archive.mjs', 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/libarchive.wasm', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs', 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js', 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.es.js', 'https://cdn.jsdelivr.net/npm/pako@1.0.11/dist/pako.min.js', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSans/NotoSans-Regular.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSans/NotoSans-Bold.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Regular.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Bold.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansEthiopic/NotoSansEthiopic-Regular.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansEthiopic/NotoSansEthiopic-Bold.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Bold.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansArabic/NotoSansArabic-Regular.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansArabic/NotoSansArabic-Bold.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansThai/NotoSansThai-Regular.ttf', 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansThai/NotoSansThai-Bold.ttf'];
let precacheFlight = null, precacheFull = false;
function precache(full = false) {
  if (precacheFlight) {
    if (!full || precacheFull) return precacheFlight; // single-flight: abas/mensagens não multiplicam
    // 1.1.229 (Nemotron parte 7): completo pedido durante o leve do
    // install enfileira depois — responder ok só com o leve fingia
    // offline completo pronto sem baixar SHELL/CDN.
    const chained = precacheFlight.catch(() => {}).then(() => {
      precacheFlight = null; precacheFull = false;
      return precache(true);
    });
    precacheFlight = chained; precacheFull = true;
    return chained;
  }
  precacheFull = full;
  const flight = (async () => {
    const cache = await caches.open(CACHE);
    let cached = 0;
    const urls = [...(full ? SHELL : CORE), ...(full ? CDN_CORE : [])];
    // Só baixa o que falta: pré-cache completo a cada abertura gastava
    // rede/bateria competindo com a tradução.
    const missing = [];
    for (const url of urls) { if (await cache.match(url)) cached++; else missing.push(url); }
    let failed = 0;
    for (let i = 0; i < missing.length; i += 6)
      await Promise.allSettled(missing.slice(i, i + 6).map(async url => {
        try { const res = await fetch(url, url.includes('://') ? undefined : { cache: 'no-store' }); // pré-cache do site fura HTTP cache velho: '.'/index sem ?v= já guardaram HTML da versão anterior no cache novo (rodapé 338 na 339)
          if (res.ok) { await cache.put(url, res); cached++; } else failed++;
        } catch { failed++; } // quota cheia/rede: conta, não finge
      }));
    return { cached, failed };
  })();
  precacheFlight = flight;
  flight.finally(() => { if (precacheFlight === flight) { precacheFlight = null; precacheFull = false; } });
  return flight;
}
// Frente B (regra Grok): SW novo NUNCA ativa durante livro ativo —
// install não chama skipWaiting; espera a página dizer que está
// parada e sem livro carregado, ou a próxima aba/sessão. Sem
// reload, sem misturar versão, sem apagar dados/progresso/pending/
// chave/modelo (activate só poda cache velho do próprio app).
self.addEventListener('install', e => e.waitUntil(precache(false).catch(() => {})));
// Activate só apaga cache com o prefixo deste app: Tradutor e Sala
// moram na mesma origem (gucras0.github.io) e dividem o CacheStorage
// — sem o filtro, um derrubava o offline do outro a cada versão.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => {
      // Campo 22:08: apagar o cache velho no activate deixava a
      // página velha aberta sem o módulo dela. Guarda a versão
      // anterior (última criada de cada prefixo) como reserva;
      // apaga só as mais antigas.
      const old = ks.filter(k => (k.startsWith('tradutor-livros-rpg-') || k.startsWith('tradutor-runtime-')) && k !== CACHE && k !== RUNTIME);
      const keep = new Set([
        old.filter(k => k.startsWith('tradutor-livros-rpg-')).at(-1),
        old.filter(k => k.startsWith('tradutor-runtime-')).at(-1),
      ]);
      return Promise.all(old.filter(k => !keep.has(k)).map(k => caches.delete(k)));
    })
    .then(() => self.clients.claim())));
self.addEventListener('message', e => {
  if (e.data?.type === 'skip-waiting') { e.waitUntil(self.skipWaiting()); return; }
  if (e.data?.type !== 'precache') return;
  e.waitUntil(precache(true).then(r => e.ports[0]?.postMessage(
      { ok: r.failed === 0, cached: r.cached, failed: r.failed }))
    .catch(() => e.ports[0]?.postMessage({ ok: false, cached: 0, failed: 1 })));
});
// Rede primeiro para o site (cache-first servia módulo antigo misturado
// com app novo); cache é a reserva offline. CDN versionado: cache primeiro.
// Offline, a busca ignora o ?v= — módulo guardado de versão anterior
// ainda abre em vez de tela morta.
// Isolamento COOP/COEP pelo proprio service worker: o GitHub
// Pages nao serve esses cabecalhos e sem cross-origin isolation
// nao ha SharedArrayBuffer nem multithreading WASM (wllama cai
// para 1 fio honesto). Tecnica reimplementada aqui, sem copiar
// coi-serviceworker (MIT, Guido Zuidhof) nem virar dependencia.
// COEP credentialless (nao require-corp): CDN e imagem
// cross-origin sem CORP seguem carregando sem credenciais.
// Isolamento so e fato medido no campo (crossOriginIsolated=1);
// ate la, benchmark e threads seguem nao provados no aparelho.
function comIsolamento(res) {
  if (!res || !res.status || res.type === 'opa' + 'que' || typeof Headers === 'undefined') return res;
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(res.body, { status: res.status,
    statusText: res.statusText, headers });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'tessdata.projectnaptha.com') {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { // opaco/erro não entra no runtime
        const c = res.clone();
        // waitUntil: sem ele o SW pode ser suspenso após responder e
        // o put nunca acontecer.
        e.waitUntil?.(caches.open(RUNTIME).then(x => x.put(e.request, c)).catch(() => {}));
      }
      return res;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  if (e.request.headers.has('range') || /\.(webm|mp4)(\?|$)/.test(u.pathname)) return;
  if (e.request.mode !== 'navigate' && !/\.(js|css|html|webmanifest|svg|png|webp|json|md|tsv)$/.test(u.pathname) && u.pathname !== '/' && !u.pathname.endsWith('/')) return; // navegação sem barra final (…/Tradutor-…) também é a entrada
  // Rede primeiro, mas com teto: rede ruim não pode segurar a tela
  // esperando a rede morrer se já há cópia no cache. Passou de 3,5s
  // com cache na mão, serve o cache e atualiza por trás (waitUntil).
  e.respondWith((async () => {
    // URL exata primeiro (?v= atual); ignoreSearch só como reserva
    // offline — senão, com duas versões no cache, a busca devolve a
    // primeira que achar, que pode ser a velha.
    const versioned = u.searchParams.has('v');
    // Navegação é a porta da versão: rodapé/boot vêm do index.
    // Campo 20:37: 339 publicada e a tela seguiu 338 — a corrida
    // de 3,5s entregava o index guardado e o fetch sem ?v= podia
    // ser respondido pelo cache HTTP velho. Navegação busca fresca
    // (no-store) e espera a rede; cache só se a rede falhar.
    const fresh = versioned || e.request.mode === 'navigate';
    // Pedido versionado (?v=N) NUNCA casa cache de outra versão
    // via ignoreSearch — ticket #31: misturar versões já fez PDF
    // sair em inglês. Campo 22:08 (tela morta) se resolve guardando
    // o cache da versão anterior no activate (match exato da página
    // velha continua existindo) + retry/reload no loader do index.
    // 1.1.200 #68: cache da versão atual primeiro; global pode achar
    // o anterior (ordem de criação) e servir versão velha.
    const currentCache = await caches.open(CACHE);
    const cached = (await currentCache.match(e.request)) ||
      (versioned ? null : await currentCache.match(e.request, { ignoreSearch: true })) ||
      (await caches.match(e.request)) ||
      (versioned ? null : await caches.match(e.request, { ignoreSearch: true }));
    const network = (async () => { try { return await fetch(e.request, fresh ? { cache: 'no-store' } : undefined); } catch (err) { if (!fresh) throw err; return fetch(e.request, { cache: 'reload' }); } })().then(res => { // fresco: 1 retry de rede antes de cair no cache/erro (campo 13/12 19:44 módulo não carregou)
      if (res.ok && res.status === 200) {
        const c = res.clone();
        e.waitUntil?.(caches.open(CACHE).then(x => x.put(e.request, c)).catch(() => {}));
        return res;
      }
      // 404/502/503 rápido não rejeita o fetch: sem isto, a página
      // de erro ganhava do cache no Promise.race. Com cópia na mão,
      // erro HTTP vira falha e quem responde é o cache; sem cópia,
      // a resposta de erro segue pra tela (não fingir sucesso).
      if (cached) throw new Error('http-' + res.status);
      return res;
    });
    if (!cached) {
      try { return await network; }
      catch { return e.request.mode === 'navigate' ? (await currentCache.match('index.html').then(x=>x||caches.match('index.html'))) || Response.error() : Response.error(); }
    }
    // Ticket #26 + campo rodapé 338/339: navegação (com ou sem
    // ?v=) e módulo versionado nunca servem o cache velho pela
    // corrida dos 3,5s; rede manda, cache só se ela falhar.
    if (fresh) {
      try { return await network; } catch { return cached || Response.error(); }
    }
    e.waitUntil?.(network.catch(() => {}));
    return Promise.race([network.catch(() => cached),
      new Promise(resolve => setTimeout(() => resolve(cached), 3500))]);
  })().then(comIsolamento).catch(() => Response.error()));
});
