// Auditoria da cascata clássica (16/12/2026), itens 1-4: sonda
// half-open, contador real de fetches, cópia crua dentro do teto
// de reparo, cooldown sem keyPool + alternate singular em auth.
// Mock determinístico sem rede, sleep injetado (ondas virtuais).
// Antes (medido): 429 em todas Gemini 22 partes = 67 fetches;
// 429+reserva sem pool = 6 fetches/3 partes com attemptsPerPart
// dizendo 1,0; 401 alternate singular parava com 2 fetches;
// cópia crua somava +12 aiCalls depois do teto (total 24).
import assert from 'node:assert/strict';
import { createProject, automateTranslation, exportReport } from '../assets/api.js';
import { metricsPanelText, consolidateAudit } from '../assets/basico.js';

const sleepImpl = async () => {};
const err = status => ({ ok: false, status, headers: { get: () => null },
  json: async () => ({ error: { message: status === 429 ? 'limit' : 'recusada' } }) });
const gemOk = text => ({ ok: true, status: 200, headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) });
const oaOk = text => ({ ok: true, status: 200, headers: { get: () => null },
  json: async () => ({ choices: [{ message: { content: text }, finish_reason: 'stop' }] }) });
const page = (i, rep = 60) => `Pagina ${i} texto suficiente para traduzir conferir numero ${i}. `.repeat(rep);
const book88 = () => Array.from({ length: 88 }, (_, i) => page(i + 1));
const book8 = () => Array.from({ length: 8 }, (_, i) => page(i + 1, 80)); // 3 partes

// 1) Sonda half-open: 429 em todas as chaves Gemini, zero pronta.
{
  const project = createProject({ pages: book88(), glossary: [] });
  assert.equal(project.parts.length, 22);
  let fetches = 0, error = null;
  try {
    await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
      keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' },
        { provider: 'gemini', apiKey: 'g3' }],
      targetLanguage: 'português brasileiro', maxFixRounds: 0, sleepImpl,
      fetchImpl: async () => { fetches++; return err(429); } });
  } catch (e) { error = e; }
  assert.ok(error, 'erro honesto, sem fingir pronto');
  assert.equal(error.failedParts.length, 22, 'todas as partes guardadas pra Retomar');
  assert.ok(fetches <= 24, `sonda: primeira onda + 1 sonda, sem repetir o livro: ${fetches} (antes 67)`);
  assert.equal(project.parts.filter(p => p.translation).length, 0);
  console.log('ok sonda 429 todas', { fetches });
}
// 1b) Sonda passa: 429 na primeira onda, depois libera o resto.
{
  const project = createProject({ pages: book88(), glossary: [] });
  let fetches = 0;
  const r = await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
    keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' },
      { provider: 'gemini', apiKey: 'g3' }],
    targetLanguage: 'português brasileiro', maxFixRounds: 0, sleepImpl,
    fetchImpl: async (url, init) => { fetches++;
      if (fetches <= 22) return err(429);
      const n = JSON.parse(init.body).contents[0].parts[0].text.match(/Pagina (\d+)/)?.[1] || '1';
      return gemOk(`<!-- página ${n} -->\nTraduzido com texto suficiente para conferir. ` + 'palavra '.repeat(80)); } });
  assert.equal(project.parts.filter(p => p.translation).length, 22, 'sonda passou, resto liberado');
  assert.equal(r.metrics.fetches, fetches, 'métrica conta fetch real');
  assert.equal(r.metrics.failedFetches, 22, 'fetch falho contado');
  console.log('ok sonda passa', { fetches });
}
// 2+4) Cooldown sem keyPool + contador real: 429 primária, reserva
// de outra empresa assume; chave lotada não repete em cada parte.
{
  const project = createProject({ pages: book8(), glossary: [] });
  assert.equal(project.parts.length, 3);
  let gemini = 0, reserva = 0;
  const r = await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
    alternates: [{ provider: 'openrouter', apiKey: 'o1' }],
    targetLanguage: 'português brasileiro', maxFixRounds: 0, sleepImpl, concurrency: 1,
    fetchImpl: async url => {
      if (String(url).includes('googleapis')) { gemini++; return err(429); }
      reserva++; return oaOk('Traduzido pela reserva com texto suficiente. ' + 'palavra '.repeat(80)); } });
  assert.equal(gemini, 1, 'lotada tentada 1 vez, cooldown segura o resto (antes 3)');
  assert.equal(reserva, 3);
  assert.equal(r.metrics.fetches, 4, 'fetches reais nas métricas');
  assert.equal(r.metrics.failedFetches, 1);
  assert.equal(r.metrics.fetchesPerPage, 0.5, '4 fetches / 8 páginas');
  assert.equal(r.metrics.attemptsPerPart, 1.33, '4 fetches / 3 partes, sem subcontar (antes 1,0)');
  assert.match(metricsPanelText(r.metrics), /4 fetches \(1 falhos,0\.5\/página\)/,
    'painel/log mostra fetch real');
  assert.match(exportReport(project), /4 fetches reais/, 'relatório mostra fetch real');
  const audit = consolidateAudit([project]);
  assert.equal(audit.metrics.fetches, 4, 'consolidado soma fetches');
  assert.equal(audit.metrics.failedFetches, 1);
  console.log('ok cooldown sem pool + métricas', { gemini, reserva });
}
// 4b) Alternate singular gira em auth igual ao plural.
{
  const project = createProject({ pages: book8(), glossary: [] });
  let gemini = 0, reserva = 0;
  await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
    alternate: { provider: 'openrouter', apiKey: 'o1' },
    targetLanguage: 'português brasileiro', maxFixRounds: 0, sleepImpl, concurrency: 1,
    fetchImpl: async url => {
      if (String(url).includes('googleapis')) { gemini++; return err(401); }
      reserva++; return oaOk('Traduzido pela reserva com texto suficiente. ' + 'palavra '.repeat(80)); } });
  assert.equal(project.parts.filter(p => p.translation).length, 3, '401 gira pra reserva viva (antes parava)');
  assert.equal(gemini, 1, 'chave morta não repete em cada parte');
  assert.equal(reserva, 3);
  console.log('ok alternate singular auth', { gemini, reserva });
}
// 3) Cópia crua dentro do mesmo teto de reparo de 12 aiCalls.
{
  const para = i => Array.from({ length: 8 }, (_, k) =>
    `The hero of page ${i} chapter ${k} opens the old door and walks into the dark hall with the silver key and the ancient map of the kingdom. `.repeat(6)).join('\n\n');
  const project = createProject({ pages: Array.from({ length: 32 }, (_, i) => para(i + 1)), glossary: [] });
  let inicial = 0, reparo = 0, copia = 0;
  const r = await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
    targetLanguage: 'português brasileiro', sleepImpl, concurrency: 1,
    fetchImpl: async (url, init) => {
      const text = JSON.parse(init.body).contents[0].parts[0].text;
      if (text.includes('ATENÇÃO: a tentativa anterior')) copia++;
      else if (text.startsWith('Corrija a tradução')) reparo++;
      else inicial++;
      const fonte = text.match(/<<<FONTE>>>\n([\s\S]*?)\n<<</)?.[1] || 'The hero opens the door.';
      return gemOk(fonte); // cópia crua idêntica
    } });
  assert.equal(reparo, 12, 'reparo usa o teto');
  assert.equal(copia, 0, 'cópia não soma além do teto (antes +12)');
  assert.equal(r.loop.aiCalls, 12, 'aiCalls total = teto, não 24');
  assert.equal(r.metrics.repairCalls, 12);
  assert.equal(r.metrics.fetches, inicial + reparo + copia, 'fetch real inclui tudo');
  console.log('ok cópia no teto', { inicial, reparo, copia });
}
// Caminho feliz sem regressão: Retomar tudo pronto 0 fetch,
// duplicata exata 1 fetch.
{
  const project = createProject({ pages: book8(), glossary: [] });
  let fetches = 0;
  const opts = { provider: 'gemini', apiKey: 'g1', targetLanguage: 'português brasileiro',
    maxFixRounds: 0, sleepImpl,
    fetchImpl: async (url, init) => { fetches++;
      const n = JSON.parse(init.body).contents[0].parts[0].text.match(/Pagina (\d+)/)?.[1] || '1';
      return gemOk(`<!-- página ${n} -->\nTraduzido com texto suficiente. ` + 'palavra '.repeat(80)); } };
  await automateTranslation(project, opts);
  fetches = 0;
  const r2 = await automateTranslation(project, opts);
  assert.equal(fetches, 0, 'Retomar tudo pronto: 0 fetch');
  assert.equal(r2.metrics.fetches, 0);
  const texto = page(1);
  const dup = createProject({ pages: [texto, texto], glossary: [] });
  dup.parts = [0, 1].map(i => ({ index: i, start: i + 1, end: i + 1,
    source: `<!-- página ${i + 1} -->\n${texto}`, translation: '', status: 'pendente' }));
  let dupFetches = 0;
  const rd = await automateTranslation(dup, { provider: 'gemini', apiKey: 'g1',
    targetLanguage: 'português brasileiro', maxFixRounds: 0, sleepImpl,
    fetchImpl: async () => { dupFetches++;
      return gemOk('<!-- página 1 -->\nTraduzido com texto suficiente. ' + 'palavra '.repeat(80)); } });
  assert.equal(dupFetches, 1, 'duplicata exata: 1 fetch');
  assert.equal(rd.metrics.fetches, 1);
  console.log('ok caminho feliz retomar/duplicata');
}

// Regressão #74: com prontas guardadas, onda lotada retoma sozinha
// (sonda é só com zero parte pronta no livro inteiro).
{
  const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
  const dst = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
  const pr = createProject({ pages: [src], glossary: [] });
  pr.parts = Array.from({ length: 10 }, (_, i) => ({ index: i, start: i + 1, end: i + 1,
    source: `<!-- página ${i + 1} -->\nChapter ${i + 1}. ${src}`,
    translation: i < 7 ? `<!-- página ${i + 1} -->\nCapítulo ${i + 1}. ${dst}` : '',
    status: i < 7 ? 'conferida' : 'pendente', report: '' }));
  pr.pages = Array.from({ length: 10 }, () => src);
  let calls = 0;
  await automateTranslation(pr, { targetLanguage: 'português brasileiro', provider: 'gemini', apiKey: 'x',
    keyPool: [{ provider: 'gemini', apiKey: 'x' }], maxFixRounds: 0, concurrency: 3, sleepImpl,
    fetchImpl: async () => { calls++; return calls <= 6 ? err(503) : gemOk(`<!-- página 8 -->\n${dst}`); } });
  assert.equal(pr.parts.filter(p => p.translation).length, 10, 'onda antiga fecha o livro');
  assert.equal(calls, 9, 'só as 3 faltantes, 3 ondas: ' + calls);
  console.log('ok regressão onda com prontas', { calls });
}
console.log('ok cascata-classica-20261216');
