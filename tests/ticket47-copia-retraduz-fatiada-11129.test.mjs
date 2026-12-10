// Ticket #47 (duplicado #46, v1.1.126): livro de 22 páginas, 5
// partes, parte 1 voltava idêntica ao original mesmo após a
// correção e o livro inteiro parava; Retomar repetia o mesmo
// prompt e a mesma cópia. DIAG ainda classificava pela prova
// guardada de outro livro (p=83, ERR_SCAN_NO_OCR).
import assert from 'node:assert/strict';
import { automateTranslation, buildFixPrompt, verifyFixLoop } from '../assets/api.js';
import { buildTicket, symptomCode } from '../assets/basico.js';

const EN1 = 'The brave hero walks through the dark forest with his sword and shield, '
  + 'looking for the lost treasure that the old king hid under the mountain many years ago.';
const EN2 = 'When the night falls, the wolves come out of the cave and the hero must '
  + 'fight for his life with courage, holding the old banner of his people high above his head.';
const PT1 = 'O herói corajoso caminha pela floresta escura com sua espada e escudo, '
  + 'procurando o tesouro perdido que o velho rei escondeu sob a montanha há muitos anos.';
const PT2 = 'Quando a noite cai, os lobos saem da caverna e o herói precisa lutar '
  + 'por sua vida com coragem, segurando bem alto o velho estandarte do seu povo.';
const SRC = `<!-- página 1 -->\n${EN1}\n\n${EN2}`;

// Prompt de correção de cópia: traduz do zero, sem a cópia de âncora.
const fixPrompt = buildFixPrompt(
  { source: SRC, translation: SRC },
  ['Trecho longo idêntico ao original: não foi traduzido.'], [],
  { targetLanguage: 'português brasileiro' });
assert.match(fixPrompt, /traduza o Original INTEIRO do zero/);
assert.ok(!fixPrompt.includes('Tradução atual:'), 'cópia não vai no prompt');
assert.ok(!fixPrompt.includes('não reescreva o que já está certo'));

// Sair da cópia é progresso mesmo com a contagem de problemas igual.
const gemini = text => async () => ({ ok: true, status: 200,
  headers: { get: () => 'application/json' },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { totalTokenCount: 10 } }) });
const projFix = { glossary: [], parts: [{ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${EN1} ${EN2} He carries 42 coins in his bag.`,
  translation: `<!-- página 1 -->\n${EN1} ${EN2} He carries 42 coins in his bag.`,
  status: 'pendente' }] };
await verifyFixLoop(projFix, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro',
  fetchImpl: gemini(`<!-- página 1 -->\n${PT1} ${PT2} Ele carrega moedas na bolsa.`) });
assert.match(projFix.parts[0].translation, /herói corajoso/,
  'candidato que sai da cópia é aceito mesmo perdendo um número');

// Livro não para: parte crua é retraduzida fatiada e fecha.
let calls = 0;
const project = { glossary: [], pages: [EN1, EN2], parts: [
  { index: 0, start: 1, end: 2, source: SRC, translation: '', status: 'pendente' }] };
await automateTranslation(project, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro',
  fetchImpl: async (url, opts) => {
    calls++;
    const body = String(opts?.body || '');
    if (body.includes('ATENÇÃO: a tentativa anterior')) {
      // metade fatiada: responde só a metade pedida, traduzida
      const half = body.includes('wolves come out') && !body.includes('brave hero walks')
        ? PT2 : PT1;
      return gemini(half)(url, opts);
    }
    return gemini(SRC)(url, opts); // tradução e correção devolvem cópia
  } });
assert.match(project.parts[0].translation, /herói corajoso/);
assert.match(project.parts[0].translation, /lobos saem/);
assert.ok(calls >= 4, 'tradução + correção + fatias chamaram a IA: ' + calls);

// DIAG: erro de cópia classifica pelo erro; prova guardada de
// outro livro não alimenta o DIAG (continua no corpo do ticket).
assert.equal(symptomCode({ pdfPages: 83 },
  { error: 'Não traduziu de verdade: parte(s) 1 de 5 voltaram idênticas ao original' }),
  'ERR_UNTRANSLATED_COPY');
const savedLog = 'prova da ordem (guardada da sessão anterior, v1.1.120): '
  + 'pages=83 ready=11 parts=11 firstPage=81 pdfPages=83 pdfPlaced=8530 pdfPath=pagina';
const t = buildTicket({ version: '1.1.129', stage: 'Parado.',
  error: 'Não traduziu de verdade: parte(s) 1 de 5 voltaram idênticas ao original mesmo após a correção.',
  unifiedLog: savedLog });
const diag = t.body.split('\n').find(l => l.startsWith('DIAG:'));
assert.match(diag, /\|p=0\|/);
assert.match(diag, /code=ERR_UNTRANSLATED_COPY$/);
assert.ok(t.body.includes('guardada da sessão anterior'),
  'prova guardada continua legível no corpo');
console.log('ticket47-copia-retraduz-fatiada-11129 ok');
