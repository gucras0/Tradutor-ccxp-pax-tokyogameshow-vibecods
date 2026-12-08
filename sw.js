const CACHE='tradutor-livros-rpg-v69';
// Pré-cache enxuto: sem tutorial/enfeite pesado (1,5 MB de SVG fora).
const RUNTIME='tradutor-runtime-v50';
// Offline de verdade: instalação pré-cacheia abertura, motores e cenas
// (SVG). Vídeo das cenas e música ficam de fora — pesados e de rede.
// Motores de CDN entram no cache de execução na primeira vez que rodam.
const SHELL=[".", "index.html", "funcionalidades.html", "manifest.webmanifest", "assets/acessibilidade.js?v=linguas37", "assets/api.js?v=linguas37", "assets/app.css?v=linguas37", "assets/app.js?v=linguas37", "assets/aprender.js?v=linguas37", "assets/audiolivro.js?v=linguas37", "assets/biblioteca.js?v=linguas37", "assets/busca.js?v=linguas37", "assets/cdn.js?v=linguas37", "assets/concordancia.js?v=linguas37", "assets/diagramas.js?v=linguas37", "assets/estatisticas.js?v=linguas37", "assets/exportar.js?v=linguas37", "assets/filme.js?v=linguas37", "assets/idioma.js?v=linguas37", "assets/interop.js?v=linguas37", "assets/juridico.js?v=linguas37", "assets/layout.js?v=linguas37", "assets/legendas.js?v=linguas37", "assets/leitor.js?v=linguas37", "assets/leitura.js?v=linguas37", "assets/local-ia.js?v=linguas37", "assets/manga.js?v=linguas37", "assets/memoria.js?v=linguas37", "assets/musica.js?v=linguas37", "assets/obsidian.js?v=linguas37", "assets/pares.js?v=linguas37", "assets/fila.js?v=linguas37", "assets/relatorio.js?v=linguas37", "assets/srd.js?v=linguas37", "assets/logo-rubiks-cube-human-rights.svg?v=linguas37", "assets/privacidade.js?v=linguas37", "assets/providers.js?v=linguas37", "assets/tipos.js?v=linguas37", "assets/zip.js?v=linguas37", "assets/i18n/keys.json?v=linguas37", "assets/i18n/en.json?v=linguas37", "assets/i18n/es.json?v=linguas37", "assets/i18n/gn.json?v=linguas37", "assets/i18n/fr.json?v=linguas37", "assets/i18n/ar.json?v=linguas37", "assets/i18n/da.json?v=linguas37", "assets/i18n/de.json?v=linguas37", "assets/i18n/zh-CN.json?v=linguas37", "assets/i18n/ja.json?v=linguas37", "assets/i18n/ru.json?v=linguas37", "assets/i18n/sl.json?v=linguas37", "assets/i18n/uk.json?v=linguas37", "assets/i18n/az.json?v=linguas37", "assets/i18n/it.json?v=linguas37", "assets/i18n/rm.json?v=linguas37", "assets/i18n/fa.json?v=linguas37", "assets/i18n/af.json?v=linguas37", "assets/i18n/zu.json?v=linguas37", "assets/i18n/xh.json?v=linguas37", "assets/i18n/id.json?v=linguas37", "assets/i18n/eo.json?v=linguas37", "assets/i18n/sv.json?v=linguas37", "assets/i18n/ga.json?v=linguas37", "assets/i18n/jv.json?v=linguas37", "assets/i18n/zh-TW.json?v=linguas37", "assets/i18n/hi.json?v=linguas37", "assets/i18n/ko.json?v=linguas37", "assets/i18n/tr.json?v=linguas37", "assets/i18n/vi.json?v=linguas37", "assets/i18n/th.json?v=linguas37", "assets/i18n/pl.json?v=linguas37", "assets/i18n/nl.json?v=linguas37", "assets/i18n/he.json?v=linguas37", "assets/i18n/tup.json?v=linguas37", "assets/i18n/sux.json?v=linguas37", "assets/i18n/ms.json?v=linguas37", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/moema-1-chegada.svg", "assets/moema-2-sala.svg", "assets/moema-3-cozinha.svg", "assets/moema-4-quarto.svg", "assets/moema-5-saida.svg", "assets/moema-estatisticas.svg", ];
const CDN_CORE=["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js", "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"];
const CORE=[".","index.html","funcionalidades.html","manifest.webmanifest","assets/app.css?v=linguas37","assets/app.js?v=linguas37","assets/providers.js?v=linguas37","assets/tipos.js?v=linguas37","assets/musica.js?v=linguas37","assets/biblioteca.js?v=linguas37","assets/privacidade.js?v=linguas37","assets/acessibilidade.js?v=linguas37","assets/idioma.js?v=linguas37","assets/icon-192.png","assets/logo-rubiks-cube-human-rights.svg?v=linguas37"];
async function precache(full=false){
 const cache=await caches.open(CACHE);let cached=0;
 await Promise.allSettled([...(full?SHELL:CORE),...(full?CDN_CORE:[])].map(async url=>{
  const res=await fetch(url,{cache:'reload'});
  if(res.ok||res.type==='opaque'){await cache.put(url,res);cached++}
 }));
 return cached;
}
self.addEventListener('install',e=>e.waitUntil(precache().catch(()=>{}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==RUNTIME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{
 if(e.data?.type!=='precache')return;
 e.waitUntil(precache(true).then(cached=>e.ports[0]?.postMessage({ok:true,cached}))
  .catch(()=>e.ports[0]?.postMessage({ok:false,cached:0})));
});
// Rede primeiro para o site (cache-first servia módulo antigo misturado
// com app novo); cache é a reserva offline. CDN versionado: cache primeiro.
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET')return;
 if(u.hostname==='cdn.jsdelivr.net'){
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
   if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(RUNTIME).then(x=>x.put(e.request,c)).catch(()=>{})}
   return res;
  })));
  return;
 }
 if(u.origin!==location.origin)return;
 if(e.request.headers.has('range')||/\.(webm|mp4)(\?|$)/.test(u.pathname))return;
 if(!/\.(js|css|html|webmanifest|svg|png|json)$/.test(u.pathname)&&u.pathname!=='/'&&!u.pathname.endsWith('/'))return;
 e.respondWith(fetch(e.request).then(res=>{
  if(res.ok&&res.status===200){const c=res.clone();caches.open(CACHE).then(x=>x.put(e.request,c)).catch(()=>{})}
  return res;
 }).catch(()=>caches.match(e.request).then(hit=>hit||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
