// Conector guiado da escola de agentes dentro do Tradutor: ninguém
// precisa abrir a Sala de Agentes direto. Aluna traduz, professora só
// corrige o que a auditoria apontar. Rodar: node tests/escola-conector.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createProject, verifyFixLoop } from '../assets/api.js';

const glossary = [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'SWADE PT-BR', gender: '' }];
const page = 'The Seasoned hero rolls 2d6+2 with the weapon and the armor in this long page of rules text for the table.';
const good = '<!-- página 1 -->\nO herói Experiente rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.';
const bad = 'O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.';

// Professora (Claude) corrige; a chave da aluna (Gemini) NÃO é usada no loop.
{
  const project = createProject({ pages: [page], glossary, pagesPerPart: 1 });
  project.parts[0].translation = bad;
  const seen = [];
  const fetchImpl = async (url, opts) => {
    seen.push({ url: String(url), key: opts.headers['x-api-key'] || opts.headers['x-goog-api-key'] });
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: good }] }) };
  };
  const loop = await verifyFixLoop(project, {
    provider: 'gemini', apiKey: 'chave-aluna',
    teacher: { provider: 'claude', apiKey: 'chave-professora' },
    fetchImpl
  });
  assert.equal(loop.ok, true);
  assert.equal(seen.length, 1);
  assert.ok(seen[0].url.includes('anthropic'), 'correção foi pra professora');
  assert.equal(seen[0].key, 'chave-professora');
  assert.equal(project.parts[0].translation, good);
}

// Sem escola: comportamento de sempre (a mesma IA corrige).
{
  const project = createProject({ pages: [page], glossary, pagesPerPart: 1 });
  project.parts[0].translation = bad;
  const loop = await verifyFixLoop(project, {
    provider: 'gemini', apiKey: 'x',
    fetchImpl: async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: good }] } }] }) })
  });
  assert.equal(loop.ok, true);
}

// Interface guiada na primeira página + professora em mangá/legenda.
{
  const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
  for (const s of ['Escola de agentes (opcional)', 'Conector guiado: ninguém precisa abrir a Sala de Agentes',
    'IA professora (corrige)', 'Chave da professora', 'teacherOptions()'])
    assert.ok(app.includes(s), s);
  assert.ok((app.match(/\.\.\.teacherOptions\(\)/g) || []).length >= 3, 'livro, mangá e legenda');
  const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  const legendas = readFileSync(new URL('../assets/legendas.js', import.meta.url), 'utf8');
  assert.ok(manga.includes('options.teacher'), 'professora tenta lote de mangá que falhou');
  assert.ok(legendas.includes('options.teacher'), 'professora tenta lote de legenda que falhou');
  // Escola desligada por padrão: site simples, sem botão extra.
  assert.ok(app.includes('school:false'),'escola desligada por padrão');
  assert.equal((app.match(/Traduzir — o livro sai na outra língua/g)||[]).length,1,'um botão amarelo só');
  assert.ok(app.includes('...(state.school?'),'campo da professora só abre se ligar');
}
console.log('escola-conector ok');
