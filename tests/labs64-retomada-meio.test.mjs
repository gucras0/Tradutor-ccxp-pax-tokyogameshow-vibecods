// Falha de campo labs63 (Gustavo): "Nao está retomando" / "Ele para
// no meio". Reprodução: uma parte falha -> as seguintes nunca eram
// tentadas; e a promessa rejeitada ficava no cache da sessão, então
// retomar na mesma aba falhava na hora sem chamar a IA de novo.
import assert from 'node:assert';
import fs from 'node:fs';
const api = await import('../assets/api.js');
const basico = await import('../assets/basico.js');

const pages = Array.from({ length: 12 }, (_, i) =>
  `Pagina ${i + 1} texto suficiente para traduzir e conferir a retomada. `.repeat(80) + (i === 4 ? ' TRECHO-QUE-FALHA' : ''));
let failPart2 = true;
const calls = [];
const fetchImpl = async (url, init) => {
  const prompt = JSON.parse(init.body).contents[0].parts[0].text;
  const n = prompt.match(/Pagina (\d+)/)?.[1];
  calls.push(n);
  if (failPart2 && prompt.includes('TRECHO-QUE-FALHA'))
    return { ok: false, status: 400, headers: { get: () => null },
      json: async () => ({ error: { message: 'trecho recusado' } }) };
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ candidates: [{ content: { parts: [{ text: `Traduzido ${n} ` + 'texto '.repeat(60) }] } }] }) };
};
const project = api.createProject({ pages, glossary: [] });
assert.ok(project.parts.length >= 3, 'fixture com várias partes: ' + project.parts.length);
const sessionCache = new Map();
const opts = { provider: 'gemini', apiKey: 'x', targetLanguage: 'pt',
  concurrency: 1, fetchImpl, translationCache: sessionCache, maxFixRounds: 0 };
const doneParts = [];
const onProgress = p => { if (p.status === 'conferida' || p.status === 'com problema') doneParts.push(p.part); };

// 1ª rodada: parte 2 falha, mas o resto do livro continua.
await assert.rejects(api.automateTranslation(project, { ...opts, onProgress }), /parte|recusado/i);
const translated = project.parts.map(p => !!p.translation);
assert.equal(translated.filter(Boolean).length, project.parts.length - 1,
  'só a parte que falhou fica pendente, resto traduz: ' + translated);
assert.ok(doneParts.length >= project.parts.length - 1, 'onPartDone em cada pronta (persistência)');

// Retomar na MESMA sessão (sem F5): cache não pode guardar a falha.
failPart2 = false; calls.length = 0;
await api.automateTranslation(project, { ...opts, onProgress });
assert.ok(project.parts.every(p => p.translation), 'retomada completa o livro');
assert.equal(calls.length, 1, 'só a parte pendente chama a IA de novo: ' + calls);

// Parar no meio + recarregar estado: partes guardadas não regastam.
const saved = project.parts.map(p => p.translation);
const info = basico.savedPartsInfo(saved, project.parts);
assert.equal(info.parts, project.parts.length);

// UI/motor: gravação de partes leve (sem regravar o livro inteiro),
// heartbeat de espera e fase de conferência sem zerar a barra.
const src = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(src.includes("'partes'"), 'partes gravadas em registro próprio leve');
assert.ok(fs.readFileSync('assets/terminal.js','utf8').includes('preparando neste aparelho'), 'heartbeat diz há quanto tempo espera');
const apiSrc = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(apiSrc.includes("phase: 'auditando'"), 'fase de conferência anunciada');
console.log('labs64: para no meio não trava o resto, retomar na mesma sessão chama só o pendente');
