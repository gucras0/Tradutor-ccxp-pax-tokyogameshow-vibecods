// Loop verificar-corrigir: local grátis primeiro, IA só no que falhou,
// correção só entra se melhorar, para no limite. Rodar: node tests/loop-verificar-corrigir.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createProject, buildFixPrompt, verifyFixLoop } from '../assets/api.js';

const glossary = [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'SWADE PT-BR', gender: '' }];
const page = 'The Seasoned hero rolls 2d6+2 with the weapon and the armor in this long page of rules text for the table.';
const good = '<!-- página 1 -->\nO herói Experiente rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.';

function projectWith(translation) {
  const project = createProject({ pages: [page], glossary, pagesPerPart: 1 });
  project.parts[0].translation = translation;
  return project;
}
const geminiReply = text => async () => ({
  ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] })
});

// 1. Correção local resolve (termo proibido) sem gastar chave.
{
  const project = projectWith('<!-- página 1 -->\nO herói Calejado rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.');
  let calls = 0;
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', fetchImpl: async () => { calls++; throw new Error('não devia chamar'); } });
  assert.equal(calls, 0);
  assert.equal(loop.aiCalls, 0);
  assert.ok(project.parts[0].translation.includes('Experiente'));
  assert.equal(loop.ok, true);
}

// 2. Problema que o local não resolve (marcador faltando + termo ausente):
// IA é chamada só nessa parte e a correção entra porque melhora.
{
  const project = projectWith('O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.');
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', fetchImpl: geminiReply(good) });
  assert.equal(loop.aiCalls, 1);
  assert.equal(loop.ok, true);
  assert.equal(project.parts[0].translation, good);
}

// 3. Correção que não melhora é recusada e o loop para (sem giro infinito).
{
  const original = 'O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.';
  const project = projectWith(original);
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', maxFixRounds: 3, fetchImpl: geminiReply(original) });
  assert.equal(loop.aiCalls, 1);
  assert.equal(loop.ok, false);
  assert.ok(loop.issues.length > 0);
}

// 4. Sem chave: só o local, sem erro, problema restante relatado.
{
  const project = projectWith('O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.');
  const loop = await verifyFixLoop(project, {});
  assert.equal(loop.aiCalls, 0);
  assert.equal(loop.ok, false);
}

// 5. Prompt de correção leva só os problemas e o glossário do trecho.
{
  const prompt = buildFixPrompt({ source: page, translation: 'x' }, ['Falta marcador da página 1.'], glossary, {});
  assert.ok(prompt.includes('Falta marcador da página 1.'));
  assert.ok(prompt.includes('Seasoned = Experiente'));
  assert.ok(prompt.includes('proibido: Calejado'));
}

// 6. Quadro de progresso por parte no app Android.
{
  const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
  for (const label of ['pendente', 'traduzindo', 'auditando', 'corrigindo', 'pronto', 'Progresso por parte']) assert.ok(app.includes(label), label);
  assert.ok(css.includes('.part-chip'));
}
console.log('loop-verificar-corrigir ok');
