// 1.1.199 auditoria Google dos blocos v1.1.198: 3 defeitos do final.
// 1) verifyFixLoop repete provedor morto por CORS/auth, retry no
//    fallback e 4 workers; 2) api-dispatch/api-start duplicados com
//    reserva; 3) phase loop com status caía em "Traduzindo 12 em
//    paralelo" e checkpoint a cada parte. + "tokens tokens".
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createProject, verifyFixLoop, translateWithProvider } from '../assets/api.js';
import { STR } from '../assets/terminal.js';

const geminiReply = text => ({ ok: true, headers: { get: () => 'application/json' },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });
const criticalProject = () => {
  const project = createProject({ pages: ['Page rules text with the hero and the weapon and the armor for the whole table tonight.'],
    glossary: [], pagesPerPart: 1 });
  project.parts[0].translation = 'Texto de regras com o herói e a arma e a armadura para a mesa inteira hoje.'; // sem marcador = crítico
  return project;
};

// 1a. CORS na tradução principal não repete no verifyFixLoop:
//     pool com SambaNova desabilitada (keyStats) -> só Gemini chama.
{
  const project = criticalProject();
  const urls = [], progress = [];
  await verifyFixLoop(project, {
    provider: 'sambanova', apiKey: 'x',
    keyPool: [{ provider: 'sambanova', apiKey: 'x' }, { provider: 'gemini', apiKey: 'y' }],
    keyStats: [{ disabled: true }, { disabled: false }],
    onProgress: p => progress.push(p),
    fetchImpl: async url => { urls.push(String(url));
      return geminiReply('<!-- página 1 -->\nTexto corrigido com o herói e a arma e a armadura para a mesa inteira hoje à noite.'); } });
  assert.equal(urls.length, 1, `uma chamada só: ${urls}`);
  assert.ok(urls[0].includes('generativelanguage'), 'provedor morto não repete');
  const loop = progress.filter(p => p.phase === 'loop');
  assert.ok(loop.length && loop.every(p => p.fixTotal === 1 && p.fixIndex >= 1),
    'fixIndex/fixTotal no progresso do reparo');
  assert.ok(progress.some(p => p.phase === 'loop-fim'), 'fim de rodada p/ checkpoint agrupado');
}

// 1b. Erro sistêmico (rede/CORS em todos) não é engolido em silêncio
//     e não vira tempestade: teto de 3 tentativas na cadeia.
{
  const project = criticalProject();
  let calls = 0;
  await assert.rejects(verifyFixLoop(project, {
    provider: 'gemini', apiKey: 'x',
    keyPool: [{ provider: 'gemini', apiKey: 'x' }, { provider: 'sambanova', apiKey: 'y' },
      { provider: 'nvidia', apiKey: 'z' }, { provider: 'gemini', apiKey: 'w' }],
    keyStats: [{}, {}, {}, {}],
    fetchImpl: async () => { calls++; throw new TypeError('Failed to fetch'); } }),
    /não respondeu|rede|CORS/i, 'erro sistêmico sobe, não some');
  assert.ok(calls <= 3, `teto global de 3 tentativas: ${calls}`);
}

// 2. Com reserva: 1 api-dispatch + 1 api-start por tentativa, com
//    jobId; mesmo jobId em voo não dispara de novo.
{
  const events = [];
  let calls = 0;
  const fetchImpl = async () => { calls++;
    return geminiReply('Olá mundo traduzido para a mesa inteira hoje.'); };
  const opts = { provider: 'gemini', apiKey: 'x', prompt: 'hello', jobId: 'job-teste-1',
    alternate: { provider: 'sambanova', apiKey: 'y' },
    onApiEvent: e => events.push(e), fetchImpl };
  const [a, b] = await Promise.all([translateWithProvider(opts), translateWithProvider(opts)]);
  assert.equal(a, b);
  assert.equal(calls, 1, 'jobId em voo bloqueia disparo duplo');
  assert.equal(events.filter(e => e.kind === 'api-dispatch').length, 1, '1 dispatch');
  assert.equal(events.filter(e => e.kind === 'api-start').length, 1, '1 start');
  assert.ok(events.every(e => e.jobId === 'job-teste-1'), 'jobId nos eventos');
}

// 3. basico: qualquer phase loop (inclusive conferida) fica no ramo
//    de reparo 91-94%, sem voltar pra "Traduzindo… em paralelo";
//    checkpoint do reparo só no fim da rodada.
{
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.ok(!/p\.phase === 'loop' && !p\.status/.test(basico), 'loop com status não cai fora');
  assert.ok(/p\.phase === 'loop'/.test(basico) && /91\+Math/.test(basico), 'reparo anda 91-94%');
  assert.ok(/loop-fim/.test(basico), 'checkpoint agrupado no fim da rodada');
  const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
  assert.ok(!/Math\.min\(4, toFix\.length\)/.test(api), 'reparo serial, sem 4 workers');
}

// 4. Gasto sem "tokens tokens" (faixa já traz a unidade).
assert.ok(!/tokens tokens/.test(STR.pt.spent('1–2 tokens', '3–4 tokens')), STR.pt.spent('1–2 tokens', '3–4 tokens'));
assert.ok(!/tokens tokens/.test(STR.en.spent('1–2 tokens', '3–4 tokens')));
console.log('auditoria-google-11199 ok');
