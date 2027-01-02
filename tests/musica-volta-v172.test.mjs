// SPDX-License-Identifier: AGPL-3.0-only
// Gustavo 02/01/2027: "Quem pode volta minha musica." Auditoria:
// 1) sem preferencia guardada, o 1o toque no botao ligava o player
//    no pointerdown e o click seguinte DESLIGAVA (toggle cego);
// 2) no Tradutor, fundo/musica so entrava em idle de 15 s e o toque
//    anterior a criacao do player se perdia (__interacted nunca
//    era marcado), entao a musica da banda nao voltava;
// 3) preferencia 'on' guardada esperava os mesmos 15 s.
// Correcao: toque no botao liga (nunca desliga no mesmo gesto),
// 1o toque em qualquer lugar marca interacao e chama a musica,
// 'on' guardado entra em idle curto; 'off' guardado nunca carrega
// YouTube. Zero terceiro antes do toque segue (pergunta 16).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ligarBotaoMusicaPagina } from '../assets/musica.js';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

function fakePagina(prefInicial) {
  const listeners = {};
  const btn = { textContent: '', attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); } };
  const store = new Map(prefInicial ? [['tradutor-musica', prefInicial]] : []);
  const win = { localStorage: { getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v) } };
  const doc = { getElementById: () => btn, querySelector: () => null, body: {} };
  let music = null;
  const criarMusica = ({ enabled, consent }) => (music = {
    enabled, loaded: !!(enabled && consent),
    setEnabled(on) { this.enabled = !!on; if (on) this.loaded = true; },
  });
  const ctl = ligarBotaoMusicaPagina({ doc, win, criarMusica });
  const fire = async ev => { for (const f of listeners[ev] || []) await f(); };
  return { btn, store, ctl, fire, get music() { return music; } };
}

// Sem preferencia: pointerdown carrega (onInteract), click confirma
// ligada e guarda 'on' — nao desliga no mesmo gesto.
let p = fakePagina(null);
ok(p.music && p.music.loaded === false, 'sem preferencia: player espera o toque');
p.music.loaded = true; // onInteract do createMusic no pointerdown
await p.fire('pointerdown'); await p.fire('click');
ok(p.ctl.on === true && p.music.enabled === true, '1o toque no botao liga a musica da banda');
ok(p.store.get('tradutor-musica') === 'on', 'ligar guarda preferencia on');
// Segundo toque, ja tocando: desliga e guarda 'off'.
await p.fire('pointerdown'); await p.fire('click');
ok(p.ctl.on === false && p.music.enabled === false, '2o toque desliga');
ok(p.store.get('tradutor-musica') === 'off', 'desligar guarda preferencia off');
// Terceiro toque religa.
await p.fire('pointerdown'); await p.fire('click');
ok(p.ctl.on === true && p.music.enabled === true, '3o toque religa');

// Preferencia 'on' guardada: carrega ja na abertura da pagina.
p = fakePagina('on');
ok(p.music.loaded === true, "preferencia 'on' carrega a musica ja");
// Preferencia 'off': nao cria player carregado; toque no botao liga.
p = fakePagina('off');
ok(!p.music || p.music.loaded === false, "preferencia 'off' nao carrega YouTube");
await p.fire('pointerdown'); await p.fire('click');
ok(p.ctl.on === true && p.music.enabled === true && p.store.get('tradutor-musica') === 'on',
  "toque no botao religa mesmo com 'off' guardado");

// Tradutor (basico): 1o toque marca interacao e chama a musica;
// 'on' guardado idle curto, sem preferencia idle longo anti-crash;
// botao decide pelo estado anterior ao gesto, nao toggle cego.
ok(basico.includes('window.__interacted = true'), 'basico marca __interacted no 1o toque');
ok(/prefMusica === 'on' \? 4000 : 15000/.test(basico),
  "'on' guardado entra em idle de 4 s; sem preferencia, 15 s anti-crash");
ok(basico.includes('musicaAntesDoToque'), 'botao do Tradutor decide pelo estado anterior ao gesto');
ok(!/const on = !music\.enabled;/.test(basico), 'sem toggle cego no botao do Tradutor');

console.log(`musica-volta-v172: ${n}/${n} ok`);
