const CACHE='tradutor-livros-rpg-v37';
// Pré-cache enxuto: sem tutorial/enfeite pesado (1,5 MB de SVG fora).
const RUNTIME='tradutor-runtime-v37';
// Offline de verdade: instalação pré-cacheia abertura, motores e cenas
// (SVG). Vídeo das cenas e música ficam de fora — pesados e de rede.
// Motores de CDN entram no cache de execução na primeira vez que rodam.
const SHELL=[".", "index.html", "funcionalidades.html", "manifest.webmanifest", "assets/acessibilidade.js?v=uniao1", "assets/api.js?v=uniao1", "assets/app.css?v=uniao1", "assets/app.js?v=uniao1", "assets/aprender.js?v=uniao1", "assets/audiolivro.js?v=uniao1", "assets/biblioteca.js?v=uniao1", "assets/busca.js?v=uniao1", "assets/cdn.js?v=uniao1", "assets/concordancia.js?v=uniao1", "assets/estatisticas.js?v=uniao1", "assets/exportar.js?v=uniao1", "assets/filme.js?v=uniao1", "assets/interop.js?v=uniao1", "assets/juridico.js?v=uniao1", "assets/layout.js?v=uniao1", "assets/legendas.js?v=uniao1", "assets/leitor.js?v=uniao1", "assets/leitura.js?v=uniao1", "assets/local-ia.js?v=uniao1", "assets/manga.js?v=uniao1", "assets/memoria.js?v=uniao1", "assets/musica.js?v=uniao1", "assets/privacidade.js?v=uniao1", "assets/providers.js?v=uniao1", "assets/tipos.js?v=uniao1", "assets/zip.js?v=uniao1", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/moema-1-chegada.svg", "assets/moema-2-sala.svg", "assets/moema-3-cozinha.svg", "assets/moema-4-quarto.svg", "assets/moema-5-saida.svg", "assets/moema-estatisticas.svg", ];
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
