import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaJapaneseCoverPlan } from '../assets/manga.js';
import { registroQuemTrabalhouAudit, planoHyMt3Wllama } from '../assets/modelo-local.js';

// Parcial8 v419: balao 11 nota+residuo, branco semitransparente
// nao cobria o japones vivo. Cobertura opaca so sobre o letreiro
// removido; arte ao redor segue visivel, portugues com halo.
test('parcial8 branco cobre japones sem residuo', () => {
  const p = mangaJapaneseCoverPlan({ type: 'fala', refinedBox: false },
    { css: '#ffffff', dark: false }, [{ x: 10, y: 10, width: 80, height: 120 }]);
  assert.equal(p.alpha, 1);
  assert.equal(p.cobreJapones, true);
  assert.equal(p.arteAoRedorVisivel, true);
  assert.match(p.css, /255,255,255,1|#ffffff/);
  const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(src, /mangaJapaneseCoverPlan\(bubble, bg/);
});

// Logs parcial8: provedor gemini, modelo local NAO acusado.
// Auditoria registra quem trabalhou de verdade, sem fingir local.
test('auditoria registra modelo local usado de verdade', () => {
  const sem = registroQuemTrabalhouAudit({ provider: 'gemini',
    model: 'gemini-3.5-flash-lite', localOn: true,
    localModelId: 'smollm2-360m', parts: [{ origin: 'llm' }] });
  assert.equal(sem.modeloLocal.usadoDeVerdade, false);
  assert.match(sem.quemTrabalhou.join(' '), /gemini/);
  assert.doesNotMatch(sem.quemTrabalhou.join(' '), /local-llm.*trabalhou/);
  const com = registroQuemTrabalhouAudit({ provider: 'gemini',
    model: 'gemini-3.5-flash-lite', localOn: true,
    localModelId: 'smollm2-360m',
    parts: [{ origin: 'local-llm', translationModel: 'smollm2-360m' }] });
  assert.equal(com.modeloLocal.usadoDeVerdade, true);
  assert.match(com.quemTrabalhou.join(' '), /smollm2-360m/);
  const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(src, /quemTrabalhou/);
  assert.match(src, /modeloLocal/);
});

test('wllama Hy-MT3 timer percentil barra single-thread honesto', () => {
  const p = planoHyMt3Wllama({ baixados: 675000000, total: 1350000000, decorridoMs: 65000 });
  assert.equal(p.percentil, 50); assert.equal(p.timer, '1min05s');
  assert.match(p.barra, /█/); assert.match(p.threads, /single-thread/);
  assert.equal(p.licenca, 'MIT'); assert.match(p.texto, /50%/);
});
