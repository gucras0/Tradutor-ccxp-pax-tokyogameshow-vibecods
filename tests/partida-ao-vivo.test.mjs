import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createMatch, matchEvent, matchIdle, applyFeedback, pickCamera,
  matchSession, matchYoutubeText, drawMatch, agentAtPoint, runTutorial, loadTest, TUTORIAL_STEPS, MATCH_AGENTS, CAMERA_MODES }
  from '../assets/partida.js';

// 11 agentes da escola, cada uma com seu usuário na partida
assert.equal(MATCH_AGENTS.length, 11);
assert.ok(MATCH_AGENTS.some(a => a[1] === 'TAIDE'));

// Progresso real levanta a obra; conversa de espera não finge bloco
const m = createMatch();
matchEvent(m, { phase: 'planejar', part: 1, total: 4, progress: 10 });
const b1 = m.blocks.length; assert.ok(b1 > 0);
matchEvent(m, { phase: 'traduzir', part: 2, total: 4, progress: 50 });
assert.ok(m.blocks.length > b1);
assert.ok(m.chat.length >= 2 && m.chat[0].agent && m.chat[0].text);
matchIdle(m);
const bIdle = m.blocks.length;
matchIdle(m); assert.ok(m.blocks.length > bIdle, 'ON sem livro: obra livre devagar na espera');
matchEvent(m, { phase: 'pronto', part: 4, total: 4, progress: 100 });
assert.equal(m.blocks.length, m.blueprint.length); assert.equal(m.done, true);
// Humor leve presente (programadores/Elon), sem ofensa pesada
const all = m.events.map(e => e.line).join(' ');
assert.match(all + m.chat.map(c => c.text).join(' '), /personalidade:|brainfly|reforço positivo/i);

// Feedback aprende: plano reforçado pesa mais, rejeitado menos
let w = applyFeedback({}, 'cinema', true);
w = applyFeedback(w, 'cinema', true);
w = applyFeedback(w, 'topo', false);
assert.ok(w.cinema > 1 && w.topo < 1);
assert.ok(CAMERA_MODES.includes(pickCamera(w, 7)));
assert.equal(applyFeedback(w, 'inexistente', true).cinema, w.cinema);

// Sessão baixável + texto do YouTube da pessoa (sem chave dentro)
const session = matchSession(m, { title: 'livro.pdf' });
assert.equal(session.kind, 'escola-partida-ao-vivo');
assert.equal(session.events.length, m.events.length);
const yt = matchYoutubeText(session);
assert.match(yt, /Título:/); assert.match(yt, /youtube|YouTube|Tradutor/);
assert.doesNotMatch(yt, /nvapi-|sk-|AIza/);

// Desenho não quebra com ctx falso, em todo plano de câmera
const calls = [];
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => calls.push(k),
  set: (t, k, v) => (t[k] = v, true) });
for (const camera of CAMERA_MODES)
  assert.equal(drawMatch(ctx, m, { camera, tick: 3 }), true);
assert.ok(calls.includes('fillRect') && calls.includes('fillText'));

// Ligação no app: painel, feedback salvo no aparelho, SW pré-cacheia
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(app, /renderMatch/);
assert.match(app, /tradutor-partida-camera-v1/);
assert.match(app, /matchIdle/);
assert.ok(sw.includes("'partida'"), 'partida.js no pré-cache offline');
// Overview isométrico + mosca + mapa interativo (toque na agente)
assert.ok(CAMERA_MODES.includes('isometrico') && CAMERA_MODES.includes('mosca'));
assert.equal(agentAtPoint(640*.08, 360*.86), 0);
assert.equal(agentAtPoint(640*.92, 360*.86), 10);
assert.equal(agentAtPoint(320, 40), -1);
// Tutorial antes da partida + teste de carga
const tut=runTutorial(createMatch());
assert.equal(tut.done,true);assert.ok(tut.chat[0].text.includes('Aula'));
assert.equal(TUTORIAL_STEPS.length,5);
const carga=loadTest({matches:20,eventsPerMatch:40});
assert.equal(carga.events,800);assert.equal(carga.ok,true);
console.log('partida ao vivo ok — obra, conversa, câmera, feedback, sessão');
