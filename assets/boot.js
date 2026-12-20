// Boot externo do Tradutor: nenhum script inline no index.html,
// para a CSP não precisar de 'unsafe-inline' em script-src.
const version = new URL(import.meta.url).searchParams.get('v') || '1.1.436';
const imp = n => import('./basico.js?v=' + version + (n ? '&retry=' + n : ''));
imp(0).catch(() => imp(1)).catch(async () => {
  try {
    const r = await navigator.serviceWorker.register('sw.js?v=' + version, { updateViaCache: 'none' });
    const w = r.installing;
    if (w) await Promise.race([
      new Promise(s => { w.onstatechange = () => w.state !== 'installing' && s(); }),
      new Promise(s => setTimeout(s, 9000)),
    ]);
  } catch {}
  return imp(2);
}).then(() => {
  try { sessionStorage.removeItem('tradutor-reload-once'); } catch {}
}).catch(e => {
  try {
    if (!sessionStorage.getItem('tradutor-reload-once')) { sessionStorage.setItem('tradutor-reload-once', '1'); location.reload(); return; }
  } catch {}
  const x = document.getElementById('erro');
  if (x) {
    x.className = 'on';
    x.textContent = 'Não carregou o tradutor: ' + (e?.message || e) + '. Confira a internet e recarregue.';
  }
});
