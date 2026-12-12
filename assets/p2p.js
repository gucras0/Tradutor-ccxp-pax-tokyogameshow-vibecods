// P2P local sem servidor: sinalização manual copiar/colar (SDP em
// base64url). Sem STUN/TURN de terceiro por padrão — mesma rede
// (Wi-Fi local) funciona com candidatos host; internet aberta pode
// não fechar, e a tela diz isso. Troca glossário/TMX em pedaços,
// nada sai pra servidor nosso (não existe).
export const encodeSignal = obj => btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function decodeSignal(text) {
  const s = String(text || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  if (!s) throw new Error('Código vazio.');
  const obj = JSON.parse(decodeURIComponent(escape(atob(s + '='.repeat((4 - s.length % 4) % 4)))));
  if (!obj || !['offer', 'answer'].includes(obj.type) || !obj.sdp)
    throw new Error('Código não é oferta/resposta P2P deste site.');
  return obj;
}
export function chunkMessage(text, size = 12000) {
  const s = String(text || ''); const out = [];
  for (let i = 0; i < s.length; i += size)
    out.push(JSON.stringify({ tipo: 'pedaco', i: out.length, total: Math.ceil(s.length / size), dados: s.slice(i, i + size) }));
  return out.length ? out : [JSON.stringify({ tipo: 'pedaco', i: 0, total: 1, dados: '' })];
}
export function joinChunks(messages = []) {
  const parts = messages.map(m => JSON.parse(m)).sort((a, b) => a.i - b.i);
  if (!parts.length || parts.some((p, i) => p.i !== i || p.total !== parts.length))
    throw new Error('Pedaços P2P incompletos.');
  return parts.map(p => p.dados).join('');
}
const waitIce = pc => new Promise(resolve => {
  if (pc.iceGatheringState === 'complete') return resolve();
  const done = () => { pc.removeEventListener('icegatheringstatechange', check); resolve(); };
  const check = () => { if (pc.iceGatheringState === 'complete') done(); };
  pc.addEventListener('icegatheringstatechange', check);
  setTimeout(done, 4000); // candidatos host já bastam na rede local
});
export function createP2p({ onMessage = () => {}, onState = () => {}, RTC = globalThis.RTCPeerConnection } = {}) {
  if (!RTC) throw new Error('Este navegador não tem WebRTC.');
  const pc = new RTC({ iceServers: [] });
  let channel = null; const incoming = [];
  const wire = ch => { channel = ch;
    ch.onopen = () => onState('conectado');
    ch.onclose = () => onState('fechado');
    ch.onmessage = e => { const m = JSON.parse(e.data);
      if (m.tipo === 'pedaco') { incoming[m.i] = e.data;
        if (incoming.filter(Boolean).length === m.total) { onMessage(joinChunks(incoming.splice(0))); } }
      else onMessage(e.data); }; };
  pc.ondatachannel = e => wire(e.channel);
  pc.onconnectionstatechange = () => onState(pc.connectionState);
  return {
    async offer() { wire(pc.createDataChannel('tradutor'));
      await pc.setLocalDescription(await pc.createOffer()); await waitIce(pc);
      return encodeSignal(pc.localDescription); },
    async answer(code) { await pc.setRemoteDescription(decodeSignal(code));
      await pc.setLocalDescription(await pc.createAnswer()); await waitIce(pc);
      return encodeSignal(pc.localDescription); },
    async accept(code) { await pc.setRemoteDescription(decodeSignal(code)); },
    send(text) { if (!channel || channel.readyState !== 'open')
        throw new Error('P2P ainda não conectou.');
      chunkMessage(text).forEach(m => channel.send(m)); },
    close() { try { channel?.close(); } catch {} pc.close(); }
  };
}
// UI preguiçosa: só monta quando a pessoa abre o bloco.
// Egress: P2P sai do aparelho (outro aparelho). Modo Missão/restrito
// barra o envio — glossário pode vir de livro restrito (Qwen lote 1).
export const p2pShareAllowed = ({ missionOn = false, restricted = false, localOnly = false } = {}) =>
  !(missionOn || restricted || localOnly);
// Link compartilhável: código vai no fragmento (#p2p=...), que não é
// enviado ao servidor — só abre no aparelho de quem recebe. QR idem:
// gerado local pelo qrcode.js próprio, sem serviço externo.
export const p2pShareLink = (code, base = '') =>
  String(base).split('#')[0] + '#p2p=' + encodeURIComponent(String(code || '').trim());
export function parseP2pHash(hash) {
  const m = String(hash || '').match(/[#&]p2p=([^&]+)/);
  if (!m) return '';
  try { return decodeURIComponent(m[1]).trim(); } catch { return ''; }
}
const T = {
  pt: { intro: 'Dois aparelhos, sem servidor nosso. O código gigante é o endereço de conexão — você não digita: copia, manda o link ou mostra o QR.',
    steps: ['Aparelho A: toque “1 · Gerar código”.', 'Mande o link/QR/código pro aparelho B (WhatsApp, câmera, copiar).', 'Aparelho B: abra o link (o código já vem preenchido) e toque “2 · Responder”.', 'B manda o código-resposta de volta pra A pelo mesmo caminho.', 'Aparelho A: cole/abra a resposta e toque “3 · Aceitar resposta”.', 'Quando disser “conectado”, toque “Enviar glossário/TMX”.'],
    warn: 'Mesma rede Wi-Fi funciona melhor; internet aberta pode não fechar (sem servidor de travessia). O código revela endereços de rede do aparelho: mande só pra quem você conhece.',
    copy: 'Copiar código', copyLink: 'Copiar link', share: 'Compartilhar…', qr: 'Mostrar QR',
    copied: 'copiado', qrBig: 'Código grande demais pro QR — use o link ou copiar.',
    gotOffer: 'Código recebido pelo link. Toque “2 · Responder”, depois mande a resposta de volta.',
    gotAnswer: 'Resposta recebida pelo link. Toque “3 · Aceitar resposta”.',
    ready: 'Código pronto: mande o link, o QR ou copie.' },
  en: { intro: 'Two devices, no server of ours. The giant code is the connection address — you never type it: copy it, send the link, or show the QR.',
    steps: ['Device A: tap “1 · Generate code”.', 'Send the link/QR/code to device B (messaging app, camera, copy).', 'Device B: open the link (code arrives filled in) and tap “2 · Answer”.', 'B sends the answer code back to A the same way.', 'Device A: paste/open the answer and tap “3 · Accept answer”.', 'When it says “connected”, tap “Send glossary/TMX”.'],
    warn: 'Same Wi-Fi works best; open internet may not connect (no traversal server). The code reveals device network addresses: send it only to people you know.',
    copy: 'Copy code', copyLink: 'Copy link', share: 'Share…', qr: 'Show QR',
    copied: 'copied', qrBig: 'Code too large for QR — use the link or copy.',
    gotOffer: 'Code received from link. Tap “2 · Answer”, then send the answer back.',
    gotAnswer: 'Answer received from link. Tap “3 · Accept answer”.',
    ready: 'Code ready: send the link, the QR, or copy it.' }
};
export function initP2pUi(root, { getShareText = () => '', canShare = () => true, lang = '' } = {}) {
  if (!root || root.dataset.pronto) return; root.dataset.pronto = '1';
  const t = String(lang || globalThis.navigator?.language || 'pt').toLowerCase().startsWith('en') ? T.en : T.pt;
  root.innerHTML = `<p class="nota">${t.intro}</p><ol class="nota" style="margin:4px 0;padding-left:20px">${t.steps.map(s => `<li>${s}</li>`).join('')}</ol>
<p class="nota">${t.warn}</p>
<textarea id="p2p-codigo" rows="3" style="width:100%" aria-label="Código P2P"></textarea>
<div class="linha-chave"><button type="button" class="mini" id="p2p-oferta">1 · Gerar código</button>
<button type="button" class="mini" id="p2p-responder">2 · Responder código colado</button>
<button type="button" class="mini" id="p2p-aceitar">3 · Aceitar resposta</button>
<button type="button" class="mini" id="p2p-enviar">Enviar glossário/TMX</button></div>
<div class="linha-chave"><button type="button" class="mini" id="p2p-copiar">${t.copy}</button>
<button type="button" class="mini" id="p2p-link">${t.copyLink}</button>
<button type="button" class="mini" id="p2p-compartilhar">${t.share}</button>
<button type="button" class="mini" id="p2p-qr">${t.qr}</button></div>
<div id="p2p-qrbox" role="img" aria-label="QR do código P2P / P2P code QR" style="max-width:280px;margin:8px 0"></div>
<p class="nota" id="p2p-estado" role="status" aria-live="polite">desconectado</p><pre id="p2p-recebido" aria-label="Glossário recebido / Received glossary" style="white-space:pre-wrap"></pre>`;
  const $ = id => root.querySelector('#' + id);
  const estado = msg => { $('p2p-estado').textContent = msg; };
  let peer = null;
  const make = () => peer ??= createP2p({
    onState: s => estado(s),
    onMessage: x => { $('p2p-recebido').textContent = x.slice(0, 4000); } });
  const run = fn => async () => { try { await fn(); }
    catch (e) { estado('Não deu: ' + e.message); } };
  const code = () => $('p2p-codigo').value.trim();
  const link = () => p2pShareLink(code(), globalThis.location?.href || '');
  const showQr = async () => {
    if (!code()) throw new Error('Gere ou cole um código primeiro.');
    try {
      const m = await import('./qrcode.js?v=1.1.206');
      $('p2p-qrbox').innerHTML = m.qrSvg(link(), { scale: 4 });
      $('p2p-qrbox').firstElementChild?.setAttribute('style', 'width:100%;height:auto');
    } catch { $('p2p-qrbox').textContent = t.qrBig; }
  };
  const copyText = async text => {
    if (!text) throw new Error('Nada pra copiar ainda.');
    try { await navigator.clipboard.writeText(text); }
    catch { $('p2p-codigo').select(); document.execCommand?.('copy'); }
    estado(t.copied);
  };
  const ready = async () => { estado(t.ready); await showQr(); };
  $('p2p-oferta').onclick = run(async () => { $('p2p-codigo').value = await make().offer(); await ready(); });
  $('p2p-responder').onclick = run(async () => { $('p2p-codigo').value = await make().answer(code()); await ready(); });
  $('p2p-aceitar').onclick = run(async () => { await make().accept(code()); });
  $('p2p-enviar').onclick = run(async () => { if (!canShare()) throw new Error('Modo Missão/restrito: glossário não sai deste aparelho.'); make().send(getShareText() || '(sem glossário nesta rodada)'); });
  $('p2p-copiar').onclick = run(() => copyText(code()));
  $('p2p-link').onclick = run(() => copyText(code() ? link() : ''));
  $('p2p-qr').onclick = run(showQr);
  $('p2p-compartilhar').onclick = run(async () => {
    if (!code()) throw new Error('Gere ou cole um código primeiro.');
    if (navigator.share) await navigator.share({ title: 'Tradutor P2P', url: link() });
    else await copyText(link());
  });
  const incoming = parseP2pHash(globalThis.location?.hash || '');
  if (incoming) {
    $('p2p-codigo').value = incoming;
    try { estado(decodeSignal(incoming).type === 'answer' ? t.gotAnswer : t.gotOffer); }
    catch { estado('Código do link não é oferta/resposta P2P deste site.'); }
  }
}
