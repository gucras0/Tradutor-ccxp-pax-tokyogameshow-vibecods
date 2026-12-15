// Revisão externa Q-034..Q-044 (1.1.38)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';
import { parseFreeLanguages } from '../assets/basico.js';
import { translateDom } from '../assets/idioma.js';

// Q-034: voltar p/ pt-BR (dicionário vazio) restaura o texto original
{
  globalThis.NodeFilter = { SHOW_TEXT: 4 };
  const node = { nodeValue: 'Traduzir', parentElement: { closest: () => null } };
  const root = { ownerDocument: { createTreeWalker: () => {
      let done = false;
      return { currentNode: null, nextNode() { if (done) return false; done = true; this.currentNode = node; return true; } };
    } }, querySelectorAll: () => [] };
  translateDom(root, { Traduzir: 'Translate' });
  assert.equal(node.nodeValue, 'Translate');
  translateDom(root, {});
  assert.equal(node.nodeValue, 'Traduzir', 'pt-BR restaura o original');
}

// Q-035: cache de sessão não reaproveita após mudar modo/glossário
{
  let calls = 0;
  const fetchImpl = async () => { calls++;
    return { ok: true, status: 200, headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: '<!-- página 1 -->\nTexto traduzido longo o bastante para passar.' }, finish_reason: 'stop' }] }) }; };
  const cache = new Map();
  const run = (opts, glossary = []) => api.automateTranslation(
    api.createProject({ pages: ['Source text long enough to translate here.'], glossary }),
    { provider: 'ollama', apiKey: '', fetchImpl, concurrency: 1, maxFixRounds: 0,
      targetLanguage: 'português brasileiro', translationCache: cache, ...opts });
  await run({}); assert.equal(calls, 1);
  await run({}); assert.equal(calls, 1, 'mesmo modo+glossário reaproveita');
  await run({ sworn: true }); assert.equal(calls, 2, 'juramentada não reaproveita o normal');
  await run({ sworn: true }, [{ original: 'Source', translation: 'Fonte' }]);
  assert.equal(calls, 3, 'glossário novo não reaproveita');
  const basico = readFileSync('assets/basico.js', 'utf8');
  assert.match(basico, /doneCache\.clear\(\); sessionCache\.clear\(\)/, 'apagar guardado limpa sessão');
  assert.match(basico, /savedParts\.clear\(\); doneCache\.clear\(\); sessionCache\.clear\(\)/, 'do zero limpa sessão');
}

// Q-036: campo livre aceita o formato do placeholder
assert.deepEqual(parseFreeLanguages('ISO:ukr,tlh'), ['ukr', 'tlh']);
assert.deepEqual(parseFreeLanguages('iso: ukr'), ['ukr']);
assert.deepEqual(parseFreeLanguages('ukr, tlh'), ['ukr', 'tlh']);
assert.deepEqual(parseFreeLanguages('navajo'), ['navajo']);
assert.equal(parseFreeLanguages('  '), null);

// Q-037: txt/md repassa consenso/pivô/enterprise/concurrency
{
  const basico = readFileSync('assets/basico.js', 'utf8');
  assert.match(basico, /concurrency, aimdStart, maxFixRounds: 1, sworn: \$\('juramentado'\)\.checked,\s*\n\s*consensus: !!\$\('consenso'\)\?\.checked, pivot: !!\$\('pivo'\)\?\.checked, enterprise: !!\$\('enterprise'\)\?\.checked/);
  assert.doesNotMatch(basico, /concurrency: 2, maxFixRounds/);
}

// Q-038: [selo]/[assinatura] -> [carimbo] não reprova; nota some reprova
{
  const part = { start: 1, end: 1,
    source: '<!-- página 1 -->\n[selo: brasão] [assinatura: Ana] [nota no documento: margem] Texto do documento aqui.',
    translation: '<!-- página 1 -->\n[carimbo: brasão] [carimbo: Ana] [nota no documento: margem] Texto traduzido do documento.' };
  const ok = api.qaTranslation(part, [], { sworn: true, targetLanguage: 'português brasileiro' }).issues;
  assert.ok(!ok.some(i => i.includes('Marca do documento')), ok.join(' | '));
  const semNota = { ...part, translation: part.translation.replace('[nota no documento: margem] ', '') };
  const bad = api.qaTranslation(semNota, [], { sworn: true, targetLanguage: 'português brasileiro' }).issues;
  assert.ok(bad.some(i => i.includes('[nota no documento')), bad.join(' | '));
}

// Q-039: separador de milhar/decimal não é número sumido; dado exato
assert.deepEqual(api.entityIssues('Total $1,000.50 and 1,000 coins, 2d6+2 damage.',
  'Total US$ 1000,50 e 1000 moedas, 2d6+2 de dano.'), []);
assert.deepEqual(api.entityIssues('São 1.000 moedas e 2,5 kg.', 'There are 1,000 coins and 2.5 kg.'), []);
assert.ok(api.entityIssues('Total 1,000 coins.', 'Total 999 moedas.').length, 'número diferente acusa');
assert.ok(api.entityIssues('Rola 2d6+2.', 'Rola 2d6.').length, 'dado diferente acusa');
assert.ok(api.entityIssues('Vale 10 e 10.', 'Vale 10.').length, 'ocorrência conta');

// Q-040: Estrutura: é sério e chama reparo
{
  let calls = 0;
  const project = api.createProject({ pages: ['# Título\n\nTexto longo do capítulo aqui para traduzir.'] });
  project.parts[0].translation = '<!-- página 1 -->\nTexto traduzido sem título, longo o bastante para passar no piso.';
  const fetchImpl = async () => { calls++;
    return { ok: true, status: 200, headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: '<!-- página 1 -->\n# Título\n\nTexto traduzido com título de volta aqui.' }, finish_reason: 'stop' }] }) }; };
  const out = await api.verifyFixLoop(project, { provider: 'ollama', apiKey: '', fetchImpl,
    targetLanguage: 'português brasileiro', maxFixRounds: 1 });
  assert.ok(calls >= 1, 'perda de título chama reparo');
  assert.ok(project.parts[0].translation.includes('# Título'));
  assert.ok(out.rounds.length >= 1);
}

// Q-041: cláusula de pivô sem campo cru
{
  const prompt = api.buildPrompt({ source: 'Hello world, this is a test.' }, [],
    { targetLanguage: 'navajo (nav)', pivot: true, sourceLanguage: 'ucraniano' });
  assert.match(prompt, /PIVOTAMENTO ISO 639-3 \(opt-in\): destino nav;/);
}

// Q-042: Parar cancela stream SSE ocioso
{
  const controller = new AbortController();
  const response = { body: new ReadableStream({ start() {} }) }; // nunca manda chunk
  const pending = api.readSseStream(response, 'openai', () => {}, controller.signal);
  setTimeout(() => controller.abort(), 20);
  await assert.rejects(pending, /cancelada/i);
}

// Q-043: $$/$& no texto não corrompem o HTML único
{
  const project = api.createProject({ pages: ['Formula $$x$$ and $& here.'] });
  project.parts[0].translation = '<!-- página 1 -->\nFórmula $$x$$ e $& aqui, texto longo.';
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const html = new TextDecoder().decode(api.exportSingleFileHtml(project, { language: 'português brasileiro' }).data);
  assert.ok(html.includes('$$x$$'), '$$ preservado');
  assert.ok(html.includes('$&amp;') || html.includes('$&'), '$& preservado');
  assert.ok(html.trimEnd().endsWith('</html>'));
}

// Q-044: split-view fora da tradução de interface
assert.match(readFileSync('index.html', 'utf8'), /id=split-view class=notranslate translate=no/);

console.log('revisão Q-034..Q-044 ok');
