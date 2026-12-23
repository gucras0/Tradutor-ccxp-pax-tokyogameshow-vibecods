// TuxMath JS — implementacao no Tradutor a partir da versao
// JavaScript/HTML5 do Projet Afrikalan (AGPL v3), fonte:
// https://gitlab.com/Afrikalan/tuxmath-js — credito ao Projet
// Afrikalan e ao TuxMath original Tux4Kids (GPL-3.0,
// https://github.com/tux4kids/tuxmath). Codigo desta pagina
// sob AGPL-3.0-only; fonte correspondente no repositorio do
// Tradutor. Recursos da versao Afrikalan: soma, subtracao,
// multiplicacao, divisao, relativos, nivel automatico, contas
// de tres numeros, penalidade por erros seguidos, tres temas.
export const MODOS_TUX = ['soma','subtracao','multiplicacao','divisao','relativos','misturado'];
export const TEMAS_TUX = ['classico','original','afrikalan'];
export function nivelAutomatico(nivel, acertosSeguidos, errosSeguidos) {
  if (acertosSeguidos >= 5) return Math.min(10, nivel + 1);
  if (errosSeguidos >= 5) return Math.max(1, nivel - 1);
  return nivel;
}
export function penalidadeErros(errosSeguidos) { return errosSeguidos >= 3; }
export function novaConta(rng = Math.random, nivel = 1, modo = 'misturado') {
  const max = 5 + nivel * 7;
  const inteiro = (n) => 1 + Math.floor(rng() * n);
  let a = inteiro(max), b = inteiro(max), op, resposta;
  const modos = { soma:'+', subtracao:'-', multiplicacao:'×', divisao:'÷', relativos:'+' };
  op = modos[modo] || ['+','-','×'][Math.floor(rng()*3)%3];
  if (modo === 'relativos') { a = inteiro(max) - Math.floor(max/2); b = inteiro(max) - Math.floor(max/2); op = rng() < .5 ? '+' : '-'; }
  if (op === '÷') { resposta = inteiro(12); b = inteiro(12); a = resposta * b; }
  else if (nivel >= 5 && (op === '+' || op === '×')) {
    const c = inteiro(10);
    resposta = op === '+' ? a + b + c : a * b * c;
    return { a, b, c, op, resposta, texto: `${a} ${op} ${b} ${op} ${c} = ?` };
  } else resposta = op === '+' ? a + b : op === '-' ? a - b : a * b;
  return { a, b, op, resposta, texto: `${a} ${op} ${b} = ?` };
}
export function conferir(conta, entrada) {
  const n = Number(String(entrada).trim());
  return Number.isInteger(n) && n === conta.resposta;
}
export function iniciarJogo(doc = document) {
  const contaEl = doc.getElementById('conta'), respEl = doc.getElementById('resposta');
  const placarEl = doc.getElementById('placar'), cometaEl = doc.getElementById('cometa');
  const modoEl = doc.getElementById('modo'), temaEl = doc.getElementById('tema');
  const autoEl = doc.getElementById('nivel-auto');
  let conta, pontos = 0, vidas = 3, y = 0, nivel = 1, acertos = 0, erros = 0, pausado = false, botoesAntes = [];
  const mostra = () => { placarEl.textContent = `Pontos: ${pontos} · Vidas: ${vidas} · Nível: ${nivel}`; };
  const nova = () => { conta = novaConta(Math.random, nivel, modoEl?.value || 'misturado'); y = 0; contaEl.textContent = conta.texto; respEl.value = ''; mostra(); };
  const ajustarNivel = () => { if (autoEl?.checked) nivel = nivelAutomatico(nivel, acertos, erros); };
  doc.getElementById('atirar').addEventListener('click', () => {
    if (conferir(conta, respEl.value)) { pontos += 10; acertos++; erros = 0; ajustarNivel(); nova(); }
    else { erros++; acertos = 0; ajustarNivel();
      if (penalidadeErros(erros)) { vidas--; erros = 0; placarEl.textContent = `Erros seguidos: iglu destruído. Vidas: ${vidas}`; if (vidas <= 0) { vidas = 3; pontos = 0; nivel = 1; } nova(); }
      else placarEl.textContent = `Errou, tenta de novo. Pontos: ${pontos} · Vidas: ${vidas}`; }
  });
  respEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') doc.getElementById('atirar').click(); });
  modoEl?.addEventListener('change', nova);
  temaEl?.addEventListener('change', () => { doc.body.dataset.tema = temaEl.value; });
  const lerControle = () => {
    const pad = [...(globalThis.navigator?.getGamepads?.() || [])].find(Boolean);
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
  // Leve no celular: intervalo calmo, sem canvas pesado.
  setInterval(() => {
    lerControle(); if (pausado) return;
    y += 1 + nivel * 0.4; cometaEl.style.top = y + 'px';
    if (y > 150) { vidas--; mostra();
      if (vidas <= 0) { contaEl.textContent = `Fim de jogo. Pontos: ${pontos}. Recarrega para jogar de novo.`; vidas = 3; pontos = 0; nivel = 1; }
      nova(); }
  }, 120);
  nova();
}
