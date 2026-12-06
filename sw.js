const CACHE='tradutor-livros-rpg-v5';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Rede primeiro para tudo (JS/CSS inclusive): cache-first servia módulo
// antigo misturado com app novo e quebrava a inicialização inteira.
// Cache só como reserva offline.
self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).then(n=>{const c=n.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return n;}).catch(()=>caches.match(e.request)));});
