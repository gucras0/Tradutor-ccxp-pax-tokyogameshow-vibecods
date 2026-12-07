const CACHE='tradutor-livros-rpg-v24';
// PWA instalável: shell + manifest + ícones pré-cacheados na instalação
// (instalado na tela inicial, o Chrome libera autoplay com som).
const SHELL=['.','index.html','manifest.webmanifest','https://tradutor-livros-rpg-api.guca0.workers.dev/icons/icon-192.png','https://tradutor-livros-rpg-api.guca0.workers.dev/icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Rede primeiro para tudo (JS/CSS inclusive): cache-first servia módulo
// antigo misturado com app novo e quebrava a inicialização inteira.
// Cache só como reserva offline.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET')return;if(e.request.headers.has('range')||/\.(webm|mp4)(\?|$)/.test(u.pathname))return;if(!/\.(js|css|html|webmanifest)$/.test(u.pathname)&&u.pathname!=='/'&&!u.pathname.endsWith('/'))return;e.respondWith(fetch(e.request).then(n=>{if(n.ok&&n.status===200){const c=n.clone();caches.open(CACHE).then(x=>x.put(e.request,c)).catch(()=>{})}return n;}).catch(()=>caches.match(e.request)));});
