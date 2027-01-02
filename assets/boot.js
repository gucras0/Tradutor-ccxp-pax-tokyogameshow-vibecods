// Boot externo do Tradutor: nenhum script inline no index.html,
// para a CSP não precisar de 'unsafe-inline' em script-src.
const version = new URL(import.meta.url).searchParams.get('v') || '';
const imp = n => import('./basico.js?v=' + version + (n ? '&retry=' + n : ''));
// Isolamento COOP/COEP vem do service worker: com controlador
// ativo e sem crossOriginIsolated, um reload unico (marcado em
// sessionStorage, sem loop) entra isolado e libera
// SharedArrayBuffer/multithreading WASM. Sem controlador ou ja
// isolado, nada recarrega. Medido no log gpu/threads do campo.
let recarregandoCoi = false;
try {
  if (!globalThis.crossOriginIsolated && navigator.serviceWorker?.controller
      && !sessionStorage.getItem('tradutor-coi-reload')) {
    sessionStorage.setItem('tradutor-coi-reload', '1');
    recarregandoCoi = true; location.reload();
  } else if (globalThis.crossOriginIsolated)
    sessionStorage.removeItem('tradutor-coi-reload');
} catch {}
if (!recarregandoCoi) imp(0).catch(() => imp(1)).catch(async () => {
  try {
    const r = await navigator.serviceWorker.register('sw.js?v=' + version, { updateViaCache: 'none' });
    const w = r.installing;
    if (w) await Promise.race([
      new Promise(s => { w.onstatechange = () => w.state !== 'installing' && s(); }),
      new Promise(s => setTimeout(s, 9000)),
    ]);
  } catch {}
  return imp(2);
}).then(mod => {
  // Startup integrity (retro #127/#132/#154): módulo carregou mas
  // export essencial sumiu = falha nomeada, não operação no escuro.
  if (!mod?.APP_VERSION || typeof mod?.progressPctSafe !== 'function')
    throw new Error('integridade de startup: basico.js sem APP_VERSION/progressPctSafe');
  if (version && mod.APP_VERSION !== version)
    throw new Error('integridade de startup: versão ' + mod.APP_VERSION + ' ≠ link ' + version);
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
