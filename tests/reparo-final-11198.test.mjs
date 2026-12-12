// 1.1.198 campo 12/12: livro 301p, 88/88 prontas, correção final
// reparava parte a parte (24-78 suspeitas/parte: título traduzido
// vira "nome próprio sumiu") e a sessão morreu na parte 28/88
// (ticket #67) sem nunca chegar no PDF. Suspeita não gasta chave
// fora do juramentado; reparo crítico tem teto duro e o resto vai
// pro relatório — o livro termina.
import assert from 'node:assert';
import { createProject, buildFixPrompt, verifyFixLoop } from '../assets/api.js';

const reply = text => async () => ({ ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

// 1. Só suspeita (nome/título traduzido, número formatado): 0 chamada.
{
  const src = 'Succeed at a Cost. Pick Your Poison. The Storyteller rolls in 1999 and the Chronicle of Darkness begins here with plenty of rules text for the table tonight.';
  const dst = '<!-- página 1 -->\nSucesso a um Custo. Escolha seu Veneno. O Narrador rola e a Crônica das Trevas começa aqui com bastante texto de regras para a mesa de hoje à noite inteira.';
  const project = createProject({ pages: [src], glossary: [], pagesPerPart: 1 });
  project.parts[0].translation = dst;
  let calls = 0;
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x',
    fetchImpl: async () => { calls++; throw new Error('não devia chamar'); } });
  assert.equal(calls, 0, 'suspeita não gasta chave');
  assert.equal(loop.aiCalls, 0);
  assert.ok(loop.issues.length > 0, 'suspeita continua no relatório');
  assert.equal(project.parts[0].translation, dst, 'texto pronto intacto');
}

// 2. Juramentado: suspeita continua reparando (fidelidade manda).
{
  const src = 'Succeed at a Cost. The Storyteller rolls in 1999 and the Chronicle of Darkness begins here with plenty of rules text for the table tonight and tomorrow.';
  const dst = '<!-- página 1 -->\nSucesso a um Custo. O Narrador rola e a Crônica das Trevas começa aqui com bastante texto de regras para a mesa de hoje e amanhã inteira.';
  const project = createProject({ pages: [src], glossary: [], pagesPerPart: 1 });
  project.parts[0].translation = dst;
  let calls = 0;
  await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', sworn: true,
    fetchImpl: async (...a) => { calls++; return reply(dst)(...a); } });
  assert.ok(calls >= 1, 'juramentado repara suspeita');
}

// 3. Teto duro: 30 partes críticas, no máximo 12 chamadas, loop volta.
{
  const pages = Array.from({ length: 30 }, (_, i) =>
    `Page ${i + 1} rules text with the hero and the weapon and the armor for the whole table tonight.`);
  const project = createProject({ pages, glossary: [], pagesPerPart: 1 });
  project.parts.forEach((p, i) => { p.translation =
    `Texto de regras da página ${i + 1} com o herói e a arma e a armadura para a mesa inteira hoje.`; }); // sem marcador = crítico
  let calls = 0;
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x',
    fetchImpl: async (...a) => { calls++;
      return reply('<!-- página 1 -->\nTexto corrigido com o herói e a arma e a armadura para a mesa inteira hoje à noite.')(...a); } });
  assert.ok(calls <= 12, `teto de reparo: ${calls} chamadas`);
  assert.equal(loop.aiCalls, calls);
  assert.ok(loop.skippedRepair > 0, 'resto relatado, não reparado');
}

// 4. Prompt de reparo enxuto: lista de problemas com teto.
{
  const issues = Array.from({ length: 78 }, (_, i) => `Nome próprio/sigla do original sumiu: Nome${i} — conferir.`);
  const prompt = buildFixPrompt({ source: 'x'.repeat(500), translation: 'y'.repeat(500) }, issues, [], {});
  assert.ok((prompt.match(/Nome próprio/g) || []).length <= 15, 'problemas no prompt com teto');
  assert.ok(/outras? .*relatório|não listad/i.test(prompt), 'resto dito, não escondido');
}
console.log('reparo-final-11198 ok');
