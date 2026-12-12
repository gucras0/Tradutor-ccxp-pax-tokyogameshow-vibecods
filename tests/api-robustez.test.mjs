// Robustez do api.js: fronteira de palavra, glossário com vírgula,
// config da professora sem vazamento, timeout/retry/429/truncamento
// e service worker com todos os módulos offline.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  parseGlossary, qaTranslation, findRejectedVariants, uniformizeProject,
  containsTerm, providerCallOptions, translateWithProvider, createProject
} from '../assets/api.js';

// --- fronteira de palavra ---
assert.equal(containsTerm('a armadura pesa', 'arma'), false);
assert.equal(containsTerm('a arma pesa', 'arma'), true);
assert.equal(containsTerm('Tensão Máxima subiu', 'tensão máxima'), true);
assert.equal(containsTerm('corações', 'coração'), false);

const project = createProject({
  pages: ['Weapon and armor.'],
  glossary: [
    { original: 'weapon', translation: 'arma branca', forbidden: ['arma'] },
    { original: 'longsword', translation: 'Espada Longa', forbidden: ['Espada'] }
  ]
});
project.parts[0].translation = '<!-- página 1 -->\nA armadura e a arma e a Espada Longa e outra Espada.';
const uni = uniformizeProject(project);
assert.equal(project.parts[0].translation,
  '<!-- página 1 -->\nA armadura e a arma branca e a Espada Longa e outra Espada Longa.',
  'armadura intacta, Espada Longa não duplica, proibido solto substituído');
assert.equal(uni.substitutions, 2);
assert.deepEqual(findRejectedVariants(project), []);
assert.deepEqual(findRejectedVariants('só armadura aqui', project.glossary), []);

const qaPart = { start: 1, end: 1, source: 'The weapon.', translation: '<!-- página 1 -->\nA armadura é pesada e longa o bastante para passar no tamanho mínimo da conferência.' };
assert.ok(!qaTranslation(qaPart, project.glossary).issues.some(i => i.includes('proibido')),
  'armadura não é termo proibido');
const qaPlural = { start: 1, end: 1, source: 'Seasoned heroes.', translation: '<!-- página 1 -->\nHeróis Experientes lutam nesta página longa de regras para a mesa de jogo inteiro.' };
assert.ok(!qaTranslation(qaPlural, [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'] }])
  .issues.some(i => i.includes('obrigatório')), 'plural do termo conta como usado');

// --- parseGlossary: vírgula na tradução ---
assert.equal(parseGlossary('sword,"espada, lâmina longa",adaga,livro oficial')[0].translation, 'espada, lâmina longa');
assert.equal(parseGlossary('| sword | espada, lâmina | adaga; faca | livro |')[0].translation, 'espada, lâmina');
assert.deepEqual(parseGlossary('| sword | espada | adaga; faca | livro |')[0].forbidden, ['adaga', 'faca']);
assert.equal(parseGlossary('sword\tespada, lâmina\tadaga')[0].translation, 'espada, lâmina');
assert.equal(parseGlossary('sword;espada, lâmina;adaga')[0].translation, 'espada, lâmina');
assert.equal(parseGlossary('termo original,tradução\nsword,espada').length, 1);
assert.equal(parseGlossary('| original | tradução |\n|---|---|\n| sword | espada |').length, 1);

// --- config da professora sem vazamento ---
const student = { provider: 'custom', apiKey: 'aluna', model: 'modelo-aluna', endpoint: 'https://aluna.example/v1', projectId: 'proj-aluna', timeoutMs: 5000, fetchImpl: () => {} };
const teacherCall = providerCallOptions(student, { provider: 'claude', apiKey: 'prof' }, 'prompt');
assert.equal(teacherCall.provider, 'claude');
assert.equal(teacherCall.model, undefined, 'modelo da aluna não vaza');
assert.equal(teacherCall.endpoint, undefined, 'endpoint da aluna não vaza');
assert.equal(teacherCall.projectId, undefined, 'Project ID da aluna não vaza');
assert.equal(teacherCall.timeoutMs, 5000, 'config da chamada continua');
const ownCall = providerCallOptions(student, student, 'prompt');
assert.equal(ownCall.model, 'modelo-aluna');

// --- timeout / retry / 429 / truncamento ---
const jsonResponse = (status, data, headers = {}) => ({
  ok: status >= 200 && status < 300, status,
  headers: { get: name => headers[name.toLowerCase()] ?? null },
  json: async () => data
});
const okChat = text => jsonResponse(200, { choices: [{ message: { content: text }, finish_reason: 'stop' }] });
const noSleep = async () => {};

// 429 uma vez, depois sucesso
let calls = 0;
const out429 = await translateWithProvider({
  provider: 'chatgpt', apiKey: 'k', prompt: 'x', sleepImpl: noSleep, retryDelayMs: 1,
  fetchImpl: async () => (++calls === 1 ? jsonResponse(429, {}, { 'retry-after': '0' }) : okChat('pronto'))
});
assert.equal(out429, 'pronto');
assert.equal(calls, 2, '429 tentou de novo');

// 429 sempre: erro claro de limite
await assert.rejects(translateWithProvider({
  provider: 'chatgpt', apiKey: 'k', prompt: 'x', sleepImpl: noSleep, retryDelayMs: 1, maxRetries: 1,
  fetchImpl: async () => jsonResponse(429, {})
}), /429/);

// 401 não repete
calls = 0;
await assert.rejects(translateWithProvider({
  provider: 'chatgpt', apiKey: 'k', prompt: 'x', sleepImpl: noSleep,
  fetchImpl: async () => { calls++; return jsonResponse(401, { error: { message: 'chave inválida' } }); }
}), /chave inválida/);
assert.equal(calls, 1, '401 não gasta retry');

// rede cai uma vez, depois sucesso
calls = 0;
const outNet = await translateWithProvider({
  provider: 'chatgpt', apiKey: 'k', prompt: 'x', sleepImpl: noSleep, retryDelayMs: 1,
  fetchImpl: async () => { if (++calls === 1) throw new TypeError('fetch failed'); return okChat('voltou'); }
});
assert.equal(outNet, 'voltou');

// timeout: fetch que só responde ao abort
await assert.rejects(translateWithProvider({
  provider: 'chatgpt', apiKey: 'k', prompt: 'x', sleepImpl: noSleep, timeoutMs: 20, maxRetries: 0,
  fetchImpl: (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))))
}), /tempo esgotado/);

// truncamento em cada provedor
await assert.rejects(translateWithProvider({
  provider: 'chatgpt', apiKey: 'k', prompt: 'x',
  fetchImpl: async () => jsonResponse(200, { choices: [{ message: { content: 'metade' }, finish_reason: 'length' }] })
}), /cortou a resposta/);
await assert.rejects(translateWithProvider({
  provider: 'claude', apiKey: 'k', prompt: 'x',
  fetchImpl: async () => jsonResponse(200, { content: [{ type: 'text', text: 'metade' }], stop_reason: 'max_tokens' })
}), /cortou a resposta/);
await assert.rejects(translateWithProvider({
  provider: 'gemini', apiKey: 'k', prompt: 'x',
  fetchImpl: async () => jsonResponse(200, { candidates: [{ content: { parts: [{ text: 'metade' }] }, finishReason: 'MAX_TOKENS' }] })
}), /cortou a resposta/);

// --- service worker: todos os módulos no pré-cache ---
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const modules = readdirSync(new URL('../assets/', import.meta.url))
  .filter(name => name.endsWith('.js')&&!['partida.js','voxel.js'].includes(name)).map(name => name.replace(/\.js$/, ''));
for (const name of modules) assert.ok(sw.includes(`'${name}'`), `SW sem módulo ${name}`);
assert.match(sw, /manifest\.webmanifest/);
assert.match(sw, /searchParams\.get\('v'\)/, 'versão vem do registro');
assert.match(sw, /ignoreSearch: true/, 'offline tolera ?v= diferente');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /register\('sw\.js\?v='\+/, 'registro leva a versão da própria URL');

console.log('api-robustez ok');
