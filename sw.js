const CACHE='tradutor-livros-rpg-v47';
// Pré-cache enxuto: sem tutorial/enfeite pesado (1,5 MB de SVG fora).
const RUNTIME='tradutor-runtime-v47';
// Offline de verdade: instalação pré-cacheia abertura, motores e cenas
// (SVG). Vídeo das cenas e música ficam de fora — pesados e de rede.
// Motores de CDN entram no cache de execução na primeira vez que rodam.
const SHELL=[".", "index.html", "funcionalidades.html", "manifest.webmanifest", "assets/acessibilidade.js?v=srd1", "assets/api.js?v=srd1", "assets/app.css?v=srd1", "assets/app.js?v=srd1", "assets/aprender.js?v=srd1", "assets/audiolivro.js?v=srd1", "assets/biblioteca.js?v=srd1", "assets/busca.js?v=srd1", "assets/cdn.js?v=srd1", "assets/concordancia.js?v=srd1", "assets/diagramas.js?v=srd1", "assets/estatisticas.js?v=srd1", "assets/exportar.js?v=srd1", "assets/filme.js?v=srd1", "assets/idioma.js?v=srd1", "assets/interop.js?v=srd1", "assets/juridico.js?v=srd1", "assets/layout.js?v=srd1", "assets/legendas.js?v=srd1", "assets/leitor.js?v=srd1", "assets/leitura.js?v=srd1", "assets/local-ia.js?v=srd1", "assets/manga.js?v=srd1", "assets/memoria.js?v=srd1", "assets/musica.js?v=srd1", "assets/obsidian.js?v=srd1", "assets/relatorio.js?v=srd1", "assets/srd.js?v=srd1", "assets/logo-rubiks-cube-human-rights.svg?v=srd1", "assets/privacidade.js?v=srd1", "assets/providers.js?v=srd1", "assets/tipos.js?v=srd1", "assets/zip.js?v=srd1", "assets/i18n/en.json?v=srd1", "assets/i18n/es.json?v=srd1", "assets/i18n/gn.json?v=srd1", "assets/i18n/fr.json?v=srd1", "assets/i18n/ar.json?v=srd1", "assets/i18n/da.json?v=srd1", "assets/i18n/de.json?v=srd1", "assets/i18n/zh-CN.json?v=srd1", "assets/i18n/ja.json?v=srd1", "assets/i18n/ru.json?v=srd1", "assets/i18n/sl.json?v=srd1", "assets/i18n/uk.json?v=srd1", "assets/i18n/az.json?v=srd1", "assets/i18n/it.json?v=srd1", "assets/i18n/rm.json?v=srd1", "assets/i18n/fa.json?v=srd1", "assets/i18n/af.json?v=srd1", "assets/i18n/zu.json?v=srd1", "assets/i18n/xh.json?v=srd1", "assets/i18n/id.json?v=srd1", "assets/i18n/eo.json?v=srd1", "assets/i18n/sv.json?v=srd1", "assets/i18n/ga.json?v=srd1", "assets/i18n/jv.json?v=srd1", "assets/i18n/zh-TW.json?v=srd1", "assets/i18n/hi.json?v=srd1", "assets/i18n/ko.json?v=srd1", "assets/i18n/tr.json?v=srd1", "assets/i18n/vi.json?v=srd1", "assets/i18n/th.json?v=srd1", "assets/i18n/pl.json?v=srd1", "assets/i18n/nl.json?v=srd1", "assets/i18n/he.json?v=srd1", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/moema-1-chegada.svg", "assets/moema-2-sala.svg", "assets/moema-3-cozinha.svg", "assets/moema-4-quarto.svg", "assets/moema-5-saida.svg", "assets/moema-estatisticas.svg", ];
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
