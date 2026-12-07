const CACHE='tradutor-livros-rpg-v67';
// Pré-cache enxuto: sem tutorial/enfeite pesado (1,5 MB de SVG fora).
const RUNTIME='tradutor-runtime-v50';
// Offline de verdade: instalação pré-cacheia abertura, motores e cenas
// (SVG). Vídeo das cenas e música ficam de fora — pesados e de rede.
// Motores de CDN entram no cache de execução na primeira vez que rodam.
const SHELL=[".", "index.html", "funcionalidades.html", "manifest.webmanifest", "assets/acessibilidade.js?v=rev2", "assets/api.js?v=rev2", "assets/app.css?v=rev2", "assets/app.js?v=rev2", "assets/aprender.js?v=rev2", "assets/audiolivro.js?v=rev2", "assets/biblioteca.js?v=rev2", "assets/busca.js?v=rev2", "assets/cdn.js?v=rev2", "assets/concordancia.js?v=rev2", "assets/diagramas.js?v=rev2", "assets/estatisticas.js?v=rev2", "assets/exportar.js?v=rev2", "assets/filme.js?v=rev2", "assets/idioma.js?v=rev2", "assets/interop.js?v=rev2", "assets/juridico.js?v=rev2", "assets/layout.js?v=rev2", "assets/legendas.js?v=rev2", "assets/leitor.js?v=rev2", "assets/leitura.js?v=rev2", "assets/local-ia.js?v=rev2", "assets/manga.js?v=rev2", "assets/memoria.js?v=rev2", "assets/musica.js?v=rev2", "assets/obsidian.js?v=rev2", "assets/pares.js?v=rev2", "assets/fila.js?v=rev2", "assets/relatorio.js?v=rev2", "assets/srd.js?v=rev2", "assets/logo-rubiks-cube-human-rights.svg?v=rev2", "assets/privacidade.js?v=rev2", "assets/providers.js?v=rev2", "assets/tipos.js?v=rev2", "assets/zip.js?v=rev2", "assets/i18n/keys.json?v=rev2", "assets/i18n/en.json?v=rev2", "assets/i18n/es.json?v=rev2", "assets/i18n/gn.json?v=rev2", "assets/i18n/fr.json?v=rev2", "assets/i18n/ar.json?v=rev2", "assets/i18n/da.json?v=rev2", "assets/i18n/de.json?v=rev2", "assets/i18n/zh-CN.json?v=rev2", "assets/i18n/ja.json?v=rev2", "assets/i18n/ru.json?v=rev2", "assets/i18n/sl.json?v=rev2", "assets/i18n/uk.json?v=rev2", "assets/i18n/az.json?v=rev2", "assets/i18n/it.json?v=rev2", "assets/i18n/rm.json?v=rev2", "assets/i18n/fa.json?v=rev2", "assets/i18n/af.json?v=rev2", "assets/i18n/zu.json?v=rev2", "assets/i18n/xh.json?v=rev2", "assets/i18n/id.json?v=rev2", "assets/i18n/eo.json?v=rev2", "assets/i18n/sv.json?v=rev2", "assets/i18n/ga.json?v=rev2", "assets/i18n/jv.json?v=rev2", "assets/i18n/zh-TW.json?v=rev2", "assets/i18n/hi.json?v=rev2", "assets/i18n/ko.json?v=rev2", "assets/i18n/tr.json?v=rev2", "assets/i18n/vi.json?v=rev2", "assets/i18n/th.json?v=rev2", "assets/i18n/pl.json?v=rev2", "assets/i18n/nl.json?v=rev2", "assets/i18n/he.json?v=rev2", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/moema-1-chegada.svg", "assets/moema-2-sala.svg", "assets/moema-3-cozinha.svg", "assets/moema-4-quarto.svg", "assets/moema-5-saida.svg", "assets/moema-estatisticas.svg", ];
const CDN_CORE=["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js", "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"];
const CORE=[".","index.html","funcionalidades.html","manifest.webmanifest","assets/app.css?v=rev2","assets/app.js?v=rev2","assets/providers.js?v=rev2","assets/tipos.js?v=rev2","assets/musica.js?v=rev2","assets/biblioteca.js?v=rev2","assets/privacidade.js?v=rev2","assets/acessibilidade.js?v=rev2","assets/idioma.js?v=rev2","assets/icon-192.png","assets/logo-rubiks-cube-human-rights.svg?v=rev2"];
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
