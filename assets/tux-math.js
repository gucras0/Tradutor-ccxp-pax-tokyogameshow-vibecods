// Tux, of Math Command — reimplementacao limpa para navegador.
// Original: TuxMath, projeto Tux4Kids, codigo GPL-3.0,
// https://github.com/tux4kids/tuxmath — ideia e credito, sem
// copiar codigo C nem arte/som do original. Este arquivo segue
// a licenca do site, AGPL-3.0-only.
export function novaConta(rng = Math.random, nivel = 1) {
  const max = 5 + nivel * 7;
  const a = 1 + Math.floor(rng() * max);
  const b = 1 + Math.floor(rng() * max);
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(rng() * ops.length) % ops.length];
  const resposta = op === '+' ? a + b : op === '-' ? a - b : a * b;
  return { a, b, op, resposta, texto: `${a} ${op} ${b} = ?` };
}
export function conferir(conta, entrada) {
  const n = Number(String(entrada).trim());
  return Number.isInteger(n) && n === conta.resposta;
}
export function iniciarJogo(doc = document) {
  const contaEl = doc.getElementById('conta');
  const respEl = doc.getElementById('resposta');
  const placarEl = doc.getElementById('placar');
  const cometaEl = doc.getElementById('cometa');
  let conta = novaConta(), pontos = 0, vidas = 3, y = 0, nivel = 1;
  const mostra = () => { placarEl.textContent = `Pontos: ${pontos} · Vidas: ${vidas} · Nível: ${nivel}`; };
  const nova = () => { conta = novaConta(Math.random, nivel); y = 0; contaEl.textContent = conta.texto; respEl.value = ''; mostra(); };
  doc.getElementById('atirar').addEventListener('click', () => {
    if (conferir(conta, respEl.value)) { pontos += 10; if (pontos % 50 === 0) nivel++; nova(); }
    else placarEl.textContent = `Errou, tenta de novo. Pontos: ${pontos} · Vidas: ${vidas}`;
  });
  respEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') doc.getElementById('atirar').click(); });
  let pausado = false, botoesAntes = [];
  const lerControle = () => {
    const pads = globalThis.navigator?.getGamepads?.() || [];
    const pad = [...pads].find(Boolean);
    if (!pad) return;
    const agora = pad.buttons.slice(0, 6).map((b) => !!b.pressed);
    agora.forEach((pressionado, i) => {
      if (!pressionado || botoesAntes[i]) return;
      if (i === 0 || i === 3) doc.getElementById('atirar').click();
      else if (i === 1) respEl.value = '';
      else if (i === 2) respEl.value = '-' + respEl.value.replace('-', '');
      else if (i === 4) pausado = true;
      else if (i === 5) pausado = false;
    });
    botoesAntes = agora;
  };
  setInterval(() => {
    lerControle();
    if (pausado) return;
    y += 1 + nivel * 0.4;
    cometaEl.style.top = y + 'px';
    if (y > 150) {
      vidas--; mostra();
      if (vidas <= 0) { contaEl.textContent = `Fim de jogo. Pontos: ${pontos}. Recarrega para jogar de novo.`; vidas = 3; pontos = 0; nivel = 1; }
      nova();
    }
  }, 120);
  nova();
}
