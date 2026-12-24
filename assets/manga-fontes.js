// SPDX-License-Identifier: AGPL-3.0-only
// Fontes livres reais do manga (v473): nome em COMIC_FONTS nao e
// fonte no aparelho. Comic Neue (fala), Patrick Hand (legenda/
// narracao) e Bangers (titulo/grito), todas SIL OFL-1.1, servidas
// pelo CDN ja permitido na CSP; bytes e SHA conferidos em
// 2026-12-22. Carrega sequencial (celular fraco), prova loaded/
// fallback nomeado; fallback nunca silencioso. Fonte oficial
// Shonen/JBC proprietaria nao entra; Anime Ace nao permite
// embutir em distribuicao AGPL.
export const FONTES_MANGA_LIVRES = Object.freeze([
  { id: 'fala', familia: 'Comic Neue', peso: 700, licenca: 'OFL-1.1',
    bytes: 55716,
    sha256: '3e7e5fccfd7e0788f317b43312151c1bd5cf058c9697a8d83eac3939050bd61e',
    url: 'https://cdn.jsdelivr.net/gh/google/fonts@ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/comicneue/ComicNeue-Bold.ttf' },
  { id: 'legenda', familia: 'Patrick Hand', peso: 400, licenca: 'OFL-1.1',
    bytes: 214772,
    sha256: '0f173b3e6cb6d1af25babf7f0057c5ac4ee11f9992b0469bb817e967ef4ad0fc',
    url: 'https://cdn.jsdelivr.net/gh/google/fonts@ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/patrickhand/PatrickHand-Regular.ttf' },
  { id: 'titulo', familia: 'Bangers', peso: 400, licenca: 'OFL-1.1',
    bytes: 93148,
    sha256: '4160a7311de9342674cce9160cde9fcbb30f48190397d86ff1b70b455af65824',
    url: 'https://cdn.jsdelivr.net/gh/google/fonts@ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/bangers/Bangers-Regular.ttf' },
]);
let estadoFontes = { estado: 'nao-carregadas', fontes: [] };
export function mangaFonteStatus() {
  return { estado: estadoFontes.estado,
    fontes: estadoFontes.fontes.map(f => ({ ...f })) };
}
async function sha256Hex(buffer) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)]
    .map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function carregarFontesManga({ fetchFn = globalThis.fetch,
    FontFaceCtor = globalThis.FontFace,
    fonts = globalThis.document?.fonts,
    verificarSha = true, timeoutMs = 8000, prazoMs = null } = {}) { if(prazoMs!=null)timeoutMs=prazoMs;
  const fontes = [];
  for (const f of FONTES_MANGA_LIVRES) {
    const t0 = Date.now();
    try {
      if (!FontFaceCtor || !fonts) throw new Error('FontFace-indisponivel');
      const ctl = typeof AbortController!=='undefined'?new AbortController():null;
      const timer = ctl?setTimeout(()=>ctl.abort(),Math.max(1,timeoutMs)):null;
      let buffer; try{ buffer = await Promise.race([(async()=>{ const r=await fetchFn(f.url,{credentials:'omit',signal:ctl?.signal});
        if(!r?.ok) throw new Error(`fonte-http-${r?.status ?? 'sem-resposta'}`); return r.arrayBuffer(); })(),
        new Promise((_,rej)=>setTimeout(()=>rej(new Error('fonte-prazo-esgotado')),Math.max(1,timeoutMs)))]); }
      catch(e){ if(e?.name==='AbortError') throw new Error('fonte-prazo-esgotado'); throw e; }
      finally{ if(timer) clearTimeout(timer); }
      if (buffer.byteLength !== f.bytes)
        throw new Error(`fonte-bytes-${buffer.byteLength}-esperado-${f.bytes}`);
      if (verificarSha && globalThis.crypto?.subtle &&
          await sha256Hex(buffer) !== f.sha256)
        throw new Error('fonte-sha-divergente');
      const face = new FontFaceCtor(f.familia, buffer,
        { weight: String(f.peso), style: 'normal' });
      await Promise.race([face.load(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('fonte-prazo-esgotado')),Math.max(1,timeoutMs)))]);
      fonts.add(face);
      if (fonts.check && !fonts.check(`${f.peso} 20px "${f.familia}"`))
        throw new Error('fonte-check-recusou');
      fontes.push({ id: f.id, familia: f.familia, loaded: true,
        fallback: false, bytes: buffer.byteLength,
        loadMs: Date.now() - t0, licenca: f.licenca, erro: null });
    } catch (e) {
      fontes.push({ id: f.id, familia: f.familia, loaded: false,
        fallback: true, bytes: 0, loadMs: Date.now() - t0,
        licenca: f.licenca, erro: String(e?.message || e) });
    }
  }
  estadoFontes = { estado: fontes.every(f => f.loaded)
    ? 'carregadas' : 'fallback-nomeado', fontes };
  return mangaFonteStatus();
}
