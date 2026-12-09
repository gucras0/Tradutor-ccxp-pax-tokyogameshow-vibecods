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
// UI mínima, preguiçosa: só monta quando a pessoa abre o bloco.
// Egress: P2P sai do aparelho (outro aparelho). Modo Missão/restrito
// barra o envio — glossário pode vir de livro restrito (Qwen lote 1).
export const p2pShareAllowed = ({ missionOn = false, restricted = false, localOnly = false } = {}) =>
  !(missionOn || restricted || localOnly);
export function initP2pUi(root, { getShareText = () => '', canShare = () => true } = {}) {
  if (!root || root.dataset.pronto) return; root.dataset.pronto = '1';
  root.innerHTML = `<p class="nota">Dois aparelhos na mesma rede, sem servidor: um gera o código, o outro cola e devolve o código-resposta. Internet aberta pode não fechar (sem servidor de travessia).</p>
<textarea id="p2p-codigo" rows="3" style="width:100%" aria-label="Código P2P"></textarea>
<div class="linha-chave"><button type="button" class="mini" id="p2p-oferta">1 · Gerar código</button>
<button type="button" class="mini" id="p2p-responder">2 · Responder código colado</button>
<button type="button" class="mini" id="p2p-aceitar">3 · Aceitar resposta</button>
<button type="button" class="mini" id="p2p-enviar">Enviar glossário/TMX</button></div>
<p class="nota" id="p2p-estado">desconectado</p><pre id="p2p-recebido" style="white-space:pre-wrap"></pre>`;
  const $ = id => root.querySelector('#' + id);
  let peer = null;
  const make = () => peer ??= createP2p({
    onState: s => { $('p2p-estado').textContent = s; },
    onMessage: t => { $('p2p-recebido').textContent = t.slice(0, 4000); } });
  const run = fn => async () => { try { await fn(); }
    catch (e) { $('p2p-estado').textContent = 'Não deu: ' + e.message; } };
  $('p2p-oferta').onclick = run(async () => { $('p2p-codigo').value = await make().offer(); });
  $('p2p-responder').onclick = run(async () => { $('p2p-codigo').value = await make().answer($('p2p-codigo').value); });
  $('p2p-aceitar').onclick = run(async () => { await make().accept($('p2p-codigo').value); });
  $('p2p-enviar').onclick = run(async () => { if (!canShare()) throw new Error('Modo Missão/restrito: glossário não sai deste aparelho.'); make().send(getShareText() || '(sem glossário nesta rodada)'); });
}
