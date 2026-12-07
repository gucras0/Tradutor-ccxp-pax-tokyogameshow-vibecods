const CACHE='tradutor-livros-rpg-v46';
// Pré-cache enxuto: sem tutorial/enfeite pesado (1,5 MB de SVG fora).
const RUNTIME='tradutor-runtime-v46';
// Offline de verdade: instalação pré-cacheia abertura, motores e cenas
// (SVG). Vídeo das cenas e música ficam de fora — pesados e de rede.
// Motores de CDN entram no cache de execução na primeira vez que rodam.
const SHELL=[".", "index.html", "funcionalidades.html", "manifest.webmanifest", "assets/acessibilidade.js?v=util1", "assets/api.js?v=util1", "assets/app.css?v=util1", "assets/app.js?v=util1", "assets/aprender.js?v=util1", "assets/audiolivro.js?v=util1", "assets/biblioteca.js?v=util1", "assets/busca.js?v=util1", "assets/cdn.js?v=util1", "assets/concordancia.js?v=util1", "assets/diagramas.js?v=util1", "assets/estatisticas.js?v=util1", "assets/exportar.js?v=util1", "assets/filme.js?v=util1", "assets/idioma.js?v=util1", "assets/interop.js?v=util1", "assets/juridico.js?v=util1", "assets/layout.js?v=util1", "assets/legendas.js?v=util1", "assets/leitor.js?v=util1", "assets/leitura.js?v=util1", "assets/local-ia.js?v=util1", "assets/manga.js?v=util1", "assets/memoria.js?v=util1", "assets/musica.js?v=util1", "assets/obsidian.js?v=util1", "assets/relatorio.js?v=util1", "assets/privacidade.js?v=util1", "assets/providers.js?v=util1", "assets/tipos.js?v=util1", "assets/zip.js?v=util1", "assets/i18n/en.json?v=util1", "assets/i18n/es.json?v=util1", "assets/i18n/gn.json?v=util1", "assets/i18n/fr.json?v=util1", "assets/i18n/ar.json?v=util1", "assets/i18n/da.json?v=util1", "assets/i18n/de.json?v=util1", "assets/i18n/zh-CN.json?v=util1", "assets/i18n/ja.json?v=util1", "assets/i18n/ru.json?v=util1", "assets/i18n/sl.json?v=util1", "assets/i18n/uk.json?v=util1", "assets/i18n/az.json?v=util1", "assets/i18n/it.json?v=util1", "assets/i18n/rm.json?v=util1", "assets/i18n/fa.json?v=util1", "assets/i18n/af.json?v=util1", "assets/i18n/zu.json?v=util1", "assets/i18n/xh.json?v=util1", "assets/i18n/id.json?v=util1", "assets/i18n/eo.json?v=util1", "assets/i18n/sv.json?v=util1", "assets/i18n/ga.json?v=util1", "assets/i18n/jv.json?v=util1", "assets/i18n/zh-TW.json?v=util1", "assets/i18n/hi.json?v=util1", "assets/i18n/ko.json?v=util1", "assets/i18n/tr.json?v=util1", "assets/i18n/vi.json?v=util1", "assets/i18n/th.json?v=util1", "assets/i18n/pl.json?v=util1", "assets/i18n/nl.json?v=util1", "assets/i18n/he.json?v=util1", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/moema-1-chegada.svg", "assets/moema-2-sala.svg", "assets/moema-3-cozinha.svg", "assets/moema-4-quarto.svg", "assets/moema-5-saida.svg", "assets/moema-estatisticas.svg", ];
const CDN_CORE=["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js", "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"];
async function precache(){
 const cache=await caches.open(CACHE);let cached=0;
 await Promise.allSettled([...SHELL,...CDN_CORE].map(async url=>{
  const res=await fetch(url,{cache:'reload'});
  if(res.ok||res.type==='opaque'){await cache.put(url,res);cached++}
 }));
 return cached;
}
self.addEventListener('install',e=>e.waitUntil(precache().catch(()=>{}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==RUNTIME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{
 if(e.data?.type!=='precache')return;
 e.waitUntil(precache().then(cached=>e.ports[0]?.postMessage({ok:true,cached}))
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
 if(!/\.(js|css|html|webmanifest|svg|png)$/.test(u.pathname)&&u.pathname!=='/'&&!u.pathname.endsWith('/'))return;
 e.respondWith(fetch(e.request).then(res=>{
  if(res.ok&&res.status===200){const c=res.clone();caches.open(CACHE).then(x=>x.put(e.request,c)).catch(()=>{})}
  return res;
 }).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('index.html'))));
});
