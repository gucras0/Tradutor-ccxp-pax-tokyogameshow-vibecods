// Tickets #123/#124 (v1.1.316): tela dizia "IA lotada" sem 429
// (5xx=3; depois 5xx=1 + CORS=2) e clique no meio da tradução
// virava ERR_PARTIAL_SESSION ignorando parte em voo/espera.
// Sem fichinha: só classificação, ticket montado e mock local.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classificarEsperaIa, restoredStageLabel } from '../assets/sensores-ticket.js';
import { symptomCode, buildTicket } from '../assets/basico.js';
import { verifyFixLoop } from '../assets/api.js';

// Rótulo por causa: lotada só com 429/rate-limit.
assert.equal(classificarEsperaIa({ statusCode: 429 }).causa, 'lotada');
assert.match(classificarEsperaIa({ statusCode: 429 }).rotulo, /lotada/);
assert.equal(classificarEsperaIa({ code: 'rate-limit' }).causa, 'lotada');
for (const entrada of [{ statusCode: 503 }, { status: 500 }, { code: 'server' }]) {
  const c = classificarEsperaIa(entrada);
  assert.equal(c.causa, 'servidor', JSON.stringify(entrada));
  assert.match(c.rotulo, /instável \(erro do servidor\)/);
  assert.doesNotMatch(c.rotulo + c.frase, /lotad/i);
}
for (const entrada of [{ code: 'network' }, { code: 'timeout' },
  { message: 'Failed to fetch (CORS)' }, { statusCode: 0, code: 'network' }]) {
  const c = classificarEsperaIa(entrada);
  assert.equal(c.causa, 'rede', JSON.stringify(entrada));
  assert.match(c.rotulo, /rede ou o provedor não respondeu/);
  assert.doesNotMatch(c.rotulo + c.frase, /lotad/i);
}
// Falha mista 429+503 não vira só "lotada"; 503+503 é servidor.
assert.equal(classificarEsperaIa({ failures: [{ status: 429 }, { status: 503 }] }).causa, 'mista');
assert.doesNotMatch(classificarEsperaIa({ failures: [{ status: 429 }, { status: 503 }] }).rotulo, /está lotada/);
assert.equal(classificarEsperaIa({ failures: [{ error: { status: 503 } }, { error: { code: 'network' } }] }).causa, 'mista');
assert.equal(classificarEsperaIa({ failures: [{ status: 503 }, { status: 500 }] }).causa, 'servidor');
// Sem causa medida não inventa lotada; billing não é espera lotada.
assert.doesNotMatch(classificarEsperaIa({}).rotulo, /lotad/i);
assert.notEqual(classificarEsperaIa({ statusCode: 429, code: 'billing' }).causa, 'lotada');

// #123: 0/2 pronta, 1 em voo = em curso, não erro parcial.
assert.equal(symptomCode({ pages: 11, ready: 0, parts: 2 }, { inFlight: 1 }),
  'STATE_IN_PROGRESS');
// #124: 1/2 pronta, 0 em voo, esperando retomada = em curso.
assert.equal(symptomCode({ pages: 11, ready: 1, parts: 2 },
  { stage: 'A IA está instável (erro do servidor) — retomando sozinho…' }),
  'STATE_IN_PROGRESS');
assert.equal(symptomCode({ pages: 11, ready: 1, parts: 2 }, { waiting: true }),
  'STATE_IN_PROGRESS');
// Parcial parado continua erro; erro real não some atrás do voo.
assert.equal(symptomCode({ pages: 11, ready: 1, parts: 2 }),
  'ERR_PARTIAL_SESSION');
assert.equal(symptomCode({ pages: 11, ready: 1, parts: 2 },
  { inFlight: 1, error: 'Não traduziu de verdade: cópia idêntica ao original' }),
  'ERR_UNTRANSLATED_COPY');
assert.equal(symptomCode({ pages: 11, ready: 1, parts: 2 },
  { inFlight: 1, error: 'Parei: erro real do provedor' }),
  'ERR_PARTIAL_SESSION');
assert.equal(symptomCode({ pages: 11, ready: 1, parts: 2 },
  { error: 'Você parou. O que ficou guardado continua aqui.' }),
  'STATE_USER_STOPPED');

// Ticket montado no caminho real (sensores partesVoo + etapa):
// #123 em voo e #124 esperando saem STATE_IN_PROGRESS e [relato].
const sensores = voo => ({ versao: '1.1.317', site: 'tradutor', categoria: 'auto',
  gravarLog: true, display: 'aba', idioma: 'pt-BR', tela: 'media-retrato',
  memoria: '4gb', cores: '5-8', online: 'sim', rede: '4g', ecoDados: 'nao',
  bateria: { faixa: '76-100', carregando: 'nao' },
  storage: { uso: 'ate-10mb', quota: 'mais-10gb', usoPct: 'ate-50', persistido: 'sim' },
  pressao: 'nao-suportado', dia: '2026-12-16',
  progresso: { paginas: 11, partesProntas: voo ? 0 : 1, partesTotal: 2,
    partesGuardadas: voo ? 0 : 1, partesVoo: voo },
  contexto: { etapa: 'traducao', provedor: 'gemini', modelo: 'desconhecido',
    estimativaUnidade: 'tokens', estadoGuardado: 'completo' },
  sinais: { erros429: 0, erros5xx: 3, errosCORS: 0, tentativasTotais: 7,
    ultimoSinal: 'provedor' } });
const t123 = buildTicket({ version: '1.1.317', stage: 'Traduzindo…',
  sensores: sensores(1) });
assert.match(t123.body, /code=STATE_IN_PROGRESS/);
assert.match(t123.title, /^\[relato\]/);
const t124 = buildTicket({ version: '1.1.317',
  stage: 'A rede ou o provedor não respondeu — retomando sozinho…',
  sensores: sensores(0) });
assert.match(t124.body, /code=STATE_IN_PROGRESS/);
assert.match(t124.title, /^\[relato\]/);
// Parado de verdade: parcial continua [problema]/ERR_PARTIAL_SESSION.
const tParado = buildTicket({ version: '1.1.317', stage: 'Parado.',
  error: 'Parei: erro real do provedor', sensores: sensores(0) });
assert.match(tParado.body, /code=ERR_PARTIAL_SESSION/);
assert.match(tParado.title, /^\[problema\]/);

// Reparo com 503: espera nomeia servidor, nunca lotada.
const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const good = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
let calls = 0; const progress = [];
await verifyFixLoop({ parts: [{ source: `<!-- página 1 -->\n${src}`,
    translation: 'O cavaleiro corajoso atravessou a floresta escura.',
    start: 1, end: 1, status: 'com problema' }],
  pages: [src], glossary: [], targetLanguage: 'português brasileiro' },
  { provider: 'gemini', apiKey: 'x', targetLanguage: 'português brasileiro',
    repairWaitMs: 1, onProgress: p => progress.push(p),
    fetchImpl: async () => { calls++;
      if (calls === 1) return { ok: false, status: 503,
        json: async () => ({ error: { message: 'high demand' } }) };
      return { ok: true, status: 200, json: async () => ({
        candidates: [{ content: { parts: [{ text: `<!-- página 1 -->\n${good}` }] } }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } }) }; } });
const esperaReparo = progress.find(p => p.phase === 'reparo-esperando');
assert.ok(esperaReparo, 'espera do reparo emitida');
assert.equal(esperaReparo.statusCode, 503);
assert.match(esperaReparo.status, /instável \(erro do servidor 503\)/);
assert.doesNotMatch(esperaReparo.status, /lotad/i);

// Etapa restaurada com rótulo novo continua "não está rodando".
assert.match(restoredStageLabel('A IA está instável (erro do servidor) — retomando sozinho…'),
  /não está rodando.*Retomar/);
assert.match(restoredStageLabel('A rede ou o provedor não respondeu — retomando sozinho…'),
  /não está rodando.*Retomar/);

// Varredura da classe: nenhum texto fixo de tela chama 5xx/CORS
// de lotada nos caminhos de espera (comentário histórico pode).
for (const f of ['assets/basico.js', 'assets/api.js', 'assets/app.js']) {
  const texto = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  for (const proibido of ["onStage('A IA está lotada", "status||'A IA está lotada",
    'todas as chaves lotadas (429/503)', 'IA lotada no reparo',
    'continua lotada (high demand)', 'a IA lotou em tudo', 'falhou/lotou'])
    assert.ok(!texto.includes(proibido), `${f} ainda tem: ${proibido}`);
}
console.log('tickets123-124-lotada-em-curso-317 ok');
