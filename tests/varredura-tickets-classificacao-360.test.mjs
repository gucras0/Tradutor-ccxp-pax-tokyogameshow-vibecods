// Varredura de tickets 17/12/2026 (83 tickets): 4 defeitos de
// classificação/rótulo reproduzidos na auditoria. Título [problema]
// só com erro/falha/parcial nomeado; guardado restaurado sempre
// orienta Retomar; ERR_STALE_CACHE só com página mais velha que o
// guardado (suspiro antigo + página nova é atualização normal);
// DIAG conta páginas/balões do mangá, só números.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTicket, symptomCode } from '../assets/basico.js';
import { restoredStageLabel } from '../assets/sensores-ticket.js';
import { logEvent } from '../assets/terminal.js';

// 1) Título: etapa em curso/concluída sem erro = [relato].
for (const stage of [
  'Gerando MOBI…', 'Gerando PDF…', 'Gerando EPUB…',
  'Visão lendo os balões — página 3 de 52…',
  'Lendo os balões (OCR)…', 'Lendo os balões (OCR) — página 13 de 52…',
  'Tradução conferida — baixe o PDF',
  'auditoria.json gerado — abre o arquivo novo.',
  'auditoria.json pronto — abre o arquivo novo.',
  'PDF pronto — abre o arquivo novo',
  'Neurotradução neural', 'Detectando mangá ou quadrinhos…',
  'Extraindo o texto do livro…', 'Diagramando a tradução…',
  'Traduzindo…', 'Traduzindo texto…', 'Traduzindo legendas…',
  'A IA está lotada — retomando sozinho…',
  'A rede ou o provedor não respondeu — retomando sozinho…',
  'Guardado (não está rodando): Visão lendo os balões — página 5 de 52…',
  'Guardado (não está rodando): última etapa registrada foi gerar arquivo; aperte Retomar ou Baixar.',
  'Pronto — baixa aí embaixo.', 'Conferindo glossário e marcadores…',
]) {
  const t = buildTicket({ version: '1.1.360', stage });
  assert.match(t.title, /^\[relato\] /, `etapa sem erro é relato: ${stage} -> ${t.title}`);
}
// Parada da pessoa / auto-pausa = [relato], não problema.
assert.match(buildTicket({ version: '1.1.360', stage: 'Parado.',
  error: 'Você parou. O que ficou guardado continua aqui; Traduzir retoma sem regastar.' }).title,
  /^\[relato\] /);
assert.match(buildTicket({ version: '1.1.360', stage: 'Pausei para o aparelho descansar',
  error: 'O site pausou para o aparelho descansar. O pronto está guardado.' }).title,
  /^\[relato\] /);
// Inverso: parcial/falha/erro nomeado = [problema], mesmo com "pronto".
for (const [stage, error] of [
  ['PDF parcial pronto', ''],
  ['Parcial — baixa aí embaixo; Retomar só o que falta.', ''],
  ['Tradução parcial — PDF ainda não gerado', ''],
  ['Leitura automática terminou com falhas', ''],
  ['Gerando MOBI…', 'Erro real do provedor: 503'],
  ['Parado.', 'Parei: erro real do provedor'],
  ['Traduzindo…', 'Não traduziu de verdade: cópia idêntica ao original'],
  ['Terminei os que deram — baixa aí embaixo.', ''],
]) {
  const t = buildTicket({ version: '1.1.360', stage, error });
  assert.match(t.title, /^\[problema\] /, `parcial/falha é problema: ${stage} -> ${t.title}`);
}

// 2) Guardado restaurado sempre orienta Retomar (ticket #139 e cia).
for (const stage of [
  'Visão lendo os balões — página 5 de 52…',
  'Lendo os balões (OCR)…', 'Neurotradução neural',
  'Detectando mangá ou quadrinhos…', 'Diagramando a tradução…',
  'Conferindo glossário e marcadores…', 'Preparando neste aparelho…',
  'Chave em espera…', 'Continuando de onde parou…',
  'Livro escaneado detectado — lendo as páginas automaticamente…',
  'Lendo o escaneado automaticamente…', 'Traduzindo legendas…',
  'Arquivo 1 de 2: livro', 'Pausei para o aparelho descansar',
  'Parado.', 'Etapa qualquer registrada',
]) {
  const label = restoredStageLabel(stage);
  assert.match(label, /não está rodando/, stage);
  assert.match(label, /aperte Retomar/, `${stage} -> ${label}`);
  assert.notEqual(label, 'Guardado (não está rodando): ' + stage,
    `não volta crua: ${stage}`);
}
assert.match(restoredStageLabel(''), /aperte Retomar/);
assert.match(restoredStageLabel('Gerando MOBI…'), /Retomar ou Baixar/);
assert.equal(restoredStageLabel('Tradução conferida — baixe o PDF'),
  'Guardado (não está rodando): Tradução conferida — baixe o PDF');
assert.match(restoredStageLabel('Parcial — baixa aí embaixo; Retomar só o que falta.'),
  /Parcial.*aperte Retomar/);

// 3) ERR_STALE_CACHE com direção: só página mais velha que o guardado.
assert.equal(symptomCode({}, { version: '1.1.360',
  lastBreath: { version: '1.1.359', step: 'idle' } }), 'NO_PROOF',
  'suspiro antigo + página nova é atualização normal');
assert.equal(symptomCode({}, { version: '1.1.360',
  lastBreath: { version: '1.1.359', step: 'extract' } }), 'ERR_SUDDEN_DEATH',
  'morte súbita antiga não vira stale na página nova');
assert.equal(symptomCode({}, { version: '1.1.358',
  lastBreath: { version: '1.1.359', step: 'extract' } }), 'ERR_STALE_CACHE',
  'página mais velha que o guardado é cache velho de verdade');
assert.equal(symptomCode({ pdfPages: 22, pages: 22, ready: 5, parts: 5,
  pdfPlaced: 90000, pdfRendered: 90000 },
  { version: '1.1.360', lastBreath: { version: '1.1.340', step: 'extract' } }),
  'STATE_CLEAN', 'prova completa + suspiro antigo não é stale');
// Comparação numérica, não de texto: 99 < 100.
assert.equal(symptomCode({}, { version: '1.1.100',
  lastBreath: { version: '1.1.99', step: 'idle' } }), 'NO_PROOF');
assert.equal(symptomCode({}, { version: '1.1.99',
  lastBreath: { version: '1.1.100', step: 'idle' } }), 'ERR_STALE_CACHE');
// Versão malformada não inventa stale.
assert.equal(symptomCode({}, { version: 'dev',
  lastBreath: { version: '1.1.359', step: 'idle' } }), 'NO_PROOF');
// Corpo do ticket acompanha a direção.
const novo = buildTicket({ version: '1.1.360', stage: 'Traduzindo…',
  lastBreath: { version: '1.1.359', step: 'idle' } });
assert.doesNotMatch(novo.body, /cache velho|recarrega forçado/);
assert.match(novo.body, /guardados da 1\.1\.359/);
const velho = buildTicket({ version: '1.1.358', stage: 'Traduzindo…',
  lastBreath: { version: '1.1.359', step: 'extract' } });
assert.match(velho.body, /cache velho/);
assert.match(velho.body, /code=ERR_STALE_CACHE/);

// 4) DIAG do mangá conta páginas/balões (só números, sem texto).
const resumo = '[10:00:00] ⏱ ocr-manga-resumo paginas=52 baloes=459 ' +
  'traduzidos=385 semTraducao=0 rejeitados=74 completo=0';
const tMg = buildTicket({ version: '1.1.360',
  stage: 'auditoria.json gerado — abre o arquivo novo.', unifiedLog: resumo });
const diagMg = tMg.body.split('\n').find(l => l.startsWith('DIAG:'));
assert.match(diagMg, /\|p=52\|/, diagMg);
assert.match(diagMg, /\|mg=52\|bal=385\/459\|sem=0\|rej=74\|/, diagMg);
assert.doesNotMatch(diagMg, /code=NO_PROOF/, 'auditoria gerada não é NO_PROOF cego');
assert.match(tMg.title, /^\[relato\] /);
// Mangá completo = STATE_CLEAN; sem tradução = parcial nomeado no código.
const completo = buildTicket({ version: '1.1.360', stage: 'Pronto — baixa aí embaixo.',
  unifiedLog: '[10:00:00] ⏱ ocr-manga-resumo paginas=52 baloes=385 ' +
    'traduzidos=385 semTraducao=0 rejeitados=0 completo=1' });
assert.match(completo.body, /code=STATE_CLEAN/);
const semTrad = buildTicket({ version: '1.1.360', stage: 'Parcial — baixa aí embaixo.',
  unifiedLog: '[10:00:00] ⏱ ocr-manga-resumo paginas=52 baloes=459 ' +
    'traduzidos=434 semTraducao=25 rejeitados=0 completo=0' });
assert.match(semTrad.body, /\|sem=25\|/);
assert.match(semTrad.body, /code=ERR_PARTIAL_SESSION/);
// Em curso sem resumo: linhas por página já contam total/vistas/balões.
const emCurso = buildTicket({ version: '1.1.360',
  stage: 'Visão lendo os balões — página 3 de 52…',
  unifiedLog: [
    '[10:00:00] ⏱ ocr-manga-pagina p.1/52 fase=lida baloes=9',
    '[10:00:01] ⏱ ocr-manga-pagina p.2/52 fase=guardado baloes=7',
    '[10:00:02] ⏱ ocr-manga-pagina p.3/52 fase=lida baloes=5',
    '[10:00:03] ⏱ ocr-manga-pagina p.3/52 fase=lida baloes=5',
  ].join('\n') });
const diagCurso = emCurso.body.split('\n').find(l => l.startsWith('DIAG:'));
assert.match(diagCurso, /\|p=52\|/, diagCurso);
assert.match(diagCurso, /\|mg=3\/52\|bal=21\|/, diagCurso);
assert.match(diagCurso, /code=STATE_IN_PROGRESS/, diagCurso);
// Linha do log unificado nasce saneada, só números.
const linha = logEvent('pt', 'ocr-manga-resumo', { pages: 52, baloes: 459,
  traduzidos: 385, semTraducao: 0, rejeitados: 74, completo: 0 });
assert.match(linha, /ocr-manga-resumo paginas=52 baloes=459 traduzidos=385 semTraducao=0 rejeitados=74 completo=0/);
// Fiação: quem gera a auditoria do mangá emite o resumo no log.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes("logUnified('ocr-manga-resumo'"),
  'basico emite ocr-manga-resumo a partir da auditoria do mangá');
console.log('varredura-tickets-classificacao-360 ok');
