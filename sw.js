const CACHE='tradutor-livros-rpg-v62';
// Pré-cache enxuto: sem tutorial/enfeite pesado (1,5 MB de SVG fora).
const RUNTIME='tradutor-runtime-v50';
// Offline de verdade: instalação pré-cacheia abertura, motores e cenas
// (SVG). Vídeo das cenas e música ficam de fora — pesados e de rede.
// Motores de CDN entram no cache de execução na primeira vez que rodam.
const SHELL=[".", "index.html", "funcionalidades.html", "manifest.webmanifest", "assets/acessibilidade.js?v=i18n2", "assets/api.js?v=i18n2", "assets/app.css?v=i18n2", "assets/app.js?v=i18n2", "assets/aprender.js?v=i18n2", "assets/audiolivro.js?v=i18n2", "assets/biblioteca.js?v=i18n2", "assets/busca.js?v=i18n2", "assets/cdn.js?v=i18n2", "assets/concordancia.js?v=i18n2", "assets/diagramas.js?v=i18n2", "assets/estatisticas.js?v=i18n2", "assets/exportar.js?v=i18n2", "assets/filme.js?v=i18n2", "assets/idioma.js?v=i18n2", "assets/interop.js?v=i18n2", "assets/juridico.js?v=i18n2", "assets/layout.js?v=i18n2", "assets/legendas.js?v=i18n2", "assets/leitor.js?v=i18n2", "assets/leitura.js?v=i18n2", "assets/local-ia.js?v=i18n2", "assets/manga.js?v=i18n2", "assets/memoria.js?v=i18n2", "assets/musica.js?v=i18n2", "assets/obsidian.js?v=i18n2", "assets/relatorio.js?v=i18n2", "assets/srd.js?v=i18n2", "assets/logo-rubiks-cube-human-rights.svg?v=i18n2", "assets/privacidade.js?v=i18n2", "assets/providers.js?v=i18n2", "assets/tipos.js?v=i18n2", "assets/zip.js?v=i18n2", "assets/i18n/keys.json?v=i18n2", "assets/i18n/en.json?v=i18n2", "assets/i18n/es.json?v=i18n2", "assets/i18n/gn.json?v=i18n2", "assets/i18n/fr.json?v=i18n2", "assets/i18n/ar.json?v=i18n2", "assets/i18n/da.json?v=i18n2", "assets/i18n/de.json?v=i18n2", "assets/i18n/zh-CN.json?v=i18n2", "assets/i18n/ja.json?v=i18n2", "assets/i18n/ru.json?v=i18n2", "assets/i18n/sl.json?v=i18n2", "assets/i18n/uk.json?v=i18n2", "assets/i18n/az.json?v=i18n2", "assets/i18n/it.json?v=i18n2", "assets/i18n/rm.json?v=i18n2", "assets/i18n/fa.json?v=i18n2", "assets/i18n/af.json?v=i18n2", "assets/i18n/zu.json?v=i18n2", "assets/i18n/xh.json?v=i18n2", "assets/i18n/id.json?v=i18n2", "assets/i18n/eo.json?v=i18n2", "assets/i18n/sv.json?v=i18n2", "assets/i18n/ga.json?v=i18n2", "assets/i18n/jv.json?v=i18n2", "assets/i18n/zh-TW.json?v=i18n2", "assets/i18n/hi.json?v=i18n2", "assets/i18n/ko.json?v=i18n2", "assets/i18n/tr.json?v=i18n2", "assets/i18n/vi.json?v=i18n2", "assets/i18n/th.json?v=i18n2", "assets/i18n/pl.json?v=i18n2", "assets/i18n/nl.json?v=i18n2", "assets/i18n/he.json?v=i18n2", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/moema-1-chegada.svg", "assets/moema-2-sala.svg", "assets/moema-3-cozinha.svg", "assets/moema-4-quarto.svg", "assets/moema-5-saida.svg", "assets/moema-estatisticas.svg", ];
const CDN_CORE=["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js", "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"];
const CORE=[".","index.html","funcionalidades.html","manifest.webmanifest","assets/app.css?v=i18n2","assets/app.js?v=i18n2","assets/providers.js?v=i18n2","assets/tipos.js?v=i18n2","assets/musica.js?v=i18n2","assets/biblioteca.js?v=i18n2","assets/privacidade.js?v=i18n2","assets/acessibilidade.js?v=i18n2","assets/idioma.js?v=i18n2","assets/icon-192.png","assets/logo-rubiks-cube-human-rights.svg?v=i18n2"];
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
