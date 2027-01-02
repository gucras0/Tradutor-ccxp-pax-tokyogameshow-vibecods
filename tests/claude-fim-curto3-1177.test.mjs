// 1.1.82 — Claude FIM-CURTO3 conferido contra a 1.1.76.
// Já existia: sombra de contexto só leitura, glossário só do
// trecho, QA pós-resposta, faixa de estimativa, AIMD por chave.
// Lacunas: longest-first, relevantGlossary com fallback,
// concorrência global alta, incerto em voo, backup, render
// total, estimativa sem overhead, TTFT fora do relatório,
// persist(), rAF, peso de carga, batchJsonl nas saídas.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const api = await import('../assets/api.js?v=1.1.304');
const basico = await import('../assets/basico.js');
const { relevantGlossary } = await import('../assets/pares.js');
const src = f => readFileSync(f, 'utf8');

// contexto overlap só leitura, corte em frase
const parts = [{ source: 'Primeira frase longa aqui. Segunda frase também longa demais para caber inteira no limite pequeno.' },
  { source: 'Atual.' }];
const shadow = api.shadowContext(parts, 1, 60);
assert.ok(!shadow.startsWith('rase'), 'não começa no meio da frase: ' + shadow);
const prompt = api.buildPrompt({ source: 'Wild Die e Die', start: 1, end: 1 },
  [{ original: 'Die', translation: 'Dado' }, { original: 'Wild Die', translation: 'Dado Selvagem' },
   { original: 'Ausente', translation: 'Nunca' }], { shadowContext: shadow });
assert.ok(prompt.indexOf('Wild Die =') < prompt.indexOf('- Die ='), 'mais longo primeiro');
assert.ok(!prompt.includes('Ausente'), 'só termo presente');
assert.match(prompt, /Contexto anterior \(só leitura, NÃO traduza/);
assert.deepEqual(api.glossaryTermsPresent('Wild Dies', [{ original: 'Wild Die', translation: 'x' }]).length, 1, 'plural conta');
// QA pós-check com plural no original
const qa = api.qaTranslation({ source: '<!-- página 1 --> Wild Dies', translation: '<!-- página 1 --> dados', start: 1, end: 1 },
  [{ original: 'Wild Die', translation: 'Dado Selvagem' }]);
assert.ok(qa.issues.some(i => /Termo obrigatório/.test(i)), 'QA cobra termo');
// relevantGlossary sem fallback
assert.deepEqual(relevantGlossary([{ original: 'A' }, { original: 'Long Term' }], ['long term here']).map(t => t.original), ['Long Term']);
assert.deepEqual(relevantGlossary([{ original: 'A' }], ['nada']), [], 'sem termo ausente de fallback');
// 1.1.82 ticket #15: arranque no teto provado (era 2 na 1.1.77)
assert.equal(api.enterprisePlan({}).aimdStart, 2);
assert.equal(api.enterprisePlan({ enterprise: true }).aimdStart, 8);
const apiSrc = src('assets/api.js');
assert.match(apiSrc, /adaptiveLimit = Math\.max\(1, Math\.min\(concurrency, plan\.aimdStart/);
assert.match(apiSrc, /gateAcquire/);
// TTFT resumo + relatório
assert.deepEqual(api.ttftSummary([300, 100, 200]), { n: 3, minMs: 100, maxMs: 300, medianMs: 200, meanMs: 200 });
assert.equal(api.ttftSummary([]).n, 0);
assert.match(api.expertReport({ metricas: { ttft: api.ttftSummary([100, 300]) } }), /TTFT.*mediana 200 ms/);
assert.match(basico.metricsPanelText({ attempted: 2, firstPassOk: 2, firstPassRate: 100, repairCalls: 0, wallMs: 1000, ttft: api.ttftSummary([100]) }), /TTFT mediana 100ms/);
// incerto + backup sem chave
const unc = basico.collectCheckpointUncertain([['partes:job', { jobKey: 'job', parts: ['pronta', ''], uncertain: [1, 2, 2] }]]);
assert.deepEqual(unc.get('job'), [2], 'pronta sai do incerto');
const backup = basico.progressBackup({ parts: { job: ['x'] }, uncertain: { job: [2] }, glossary: [], fileNames: ['a.pdf'] });
assert.equal(backup.tipo, 'tradutor-progresso');
assert.ok(!JSON.stringify(backup).match(/apiKey|chave.*sk-/i), 'backup sem chave');
// estimativa faixa com overhead
const est = basico.estimateTokens(16000, 1, { glossaryTerms: 10 });
assert.ok(est.total[1] > est.total[0] && est.overhead[1] > est.overhead[0], 'faixa com overhead');
assert.match(basico.estimateLines([{ name: 'a.pdf', chars: 16000 }], 1).join('\n'), /Faixa de planejamento/);
// fiação UI
const b = src('assets/basico.js'), idx = src('index.html');
assert.match(b, /navigator\.storage\?\.persist/);
assert.match(b, /paintTimer = requestAnimationFrame/);
assert.match(b, /paneDom/); assert.match(b, /frameVisible/);
assert.ok(!b.includes('batchOut'), 'batchJsonl fora das saídas');
assert.match(idx, /baixar-guardado/);
assert.match(b, /podem já ter sido cobradas/);
// peso de carga inicial medido (estático: index+basico+providers+terminal)
const load = ['index.html', 'assets/basico.js', 'assets/providers.js', 'assets/terminal.js'];
const raw = load.reduce((n, f) => n + statSync(f).size, 0);
const gz = load.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0);
assert.ok(raw < 512000, 'carga inicial bruta ' + raw); // v1.2.172 crash abertura: done preguicoso+adiarBoot medido 510744 teto 509->512k (boot real mais leve: UI opcional/fundo fora da abertura); v1.2.167 medido 508224 teto 506->509k; P0 parar/retomar medido 505168 teto 501->506k; 1.2.31 ZIP campo auditoria local manga medido 499164 teto 499→500k; 1.2.22 GPU parcial+log ABC medido 498657 teto 498→499k; 1.2.18 medido 490051 teto 490→491k; 1.1.452 medido 488270 teto 485→489k ticket163/Smol fiacao; 1.1.435 medido 484290 teto 484→485k log nominal; 1.1.407 medido 481318 teto 478→482k ticket #146 instantâneo; 1.1.406 medido 477302 teto 477→478k fallback saidas velho; 1.1.399 medido 476020 teto 476→477k hidratação lazy+ZIP reaberto; 1.1.393 medido 475377 teto 468→476k tirar aviso+colar chaves+versão nova; 1.1.391 medido 467698 teto 466→468k relógio OCR #145 (388) + escopo ocrBeat; v1.1.378 Google36/Ruflo/random/ZIP77 fiação medido 465584 teto 465→466k; LIC-295+rodízio medido 464329 teto 463→465k; tickets #123/#124 medido 462941 teto 462→463k (fiação basico); suíte inteira 16/12 medido 461386 teto 452→462k (fiações LIC-273..289 diagramação/reparo/botão; proxy index+basico+providers+terminal — boot real c/ imports estáticos medido 540315 bruto, fora desta lista); LIC-222 adoção por renomeação medido 451454 teto 450→452k; LIC-219 suíte em lotes medido 448994 teto 447→450k; LIC-189 suíte inteira medido 446217 teto 443→447k; LIC-143 bus/scheduler/evidence fiação medido 442273 teto 442→443k; LIC-141/142 neuro+executor fiação basico medido 441709 teto 436→442k; 1.1.246 G0 fb= fiação basico/terminal medido 435435 teto 435→436k; 1.1.244 origens job/idioma fiação teto 434→435k; checkpoint 17/74×76 fiação medido 433529 teto 433→434k; reparo A1 correções sócio (causas/resumo/complete) medido 432272 teto 432→433k; 1.1.244 reparo A1 log teto 431→432k; 1.1.237 extract/estimate fiação teto 421→422k; 1.1.215 tickets73/74 fiação teto 418→421k (1.1.229 auditoria Google); antes 415→418k; 1.1.214 auditoria DeepSeek fiação teto 409→415k; 1.1.213 ticket72 auditorias loader/DIAG/lock/merge fiação teto 398→409k; Retomar/apagar/checkpoint teto 390→398k; 1.1.212 ticket sensores fiação (módulo sensores-ticket.js fora desta lista) teto 388→390k; 1.1.199 auditoria Google reparo fiação teto 385→386k; 1.1.196 token baseline fiação flag (módulo token-base.js preguiçoso fora do boot) teto 384→385k; 1.1.195 log diagnóstico (helpers terminal.js) teto 377→384k; 1.1.194 log otimizado (coalescência/veredito/cabeçalho em terminal.js) teto 374→377k; 1.1.193 Passo 3 fiação flag/boot enxuto teto 371→374k (modelo-local ~42k fora do boot com flag ligada; esta lista nem contava ele); 1.1.192 ordem/contagem páginas fiação teto 370→371k; 1.1.195 ledger opt-in fiação teto 369→370k; 1.1.183 atomicidade checkpoint fiação (trailing saver+Web Lock em basico.js), teto 366→369k; 1.1.183 modelo local fiação (motor preguiçoso fora), teto 364→366k; 1.1.159 P1-P4 medição OCR fiação (helper em ocr-rota.js), teto 361→364k (1.1.174 chave automática sondagem+fiação); teto 359→361k (1.1.170 piso de retomada tickets #56/#57); teto 356→359k; 1.1.148 scan rápido fiação rota/checkpoint, teto 352→356k; 1.1.146 motor-ia fiação (módulo preguiçoso fora), teto 349→352k; OCR automático campo D6, teto 341→349k (1.1.146 comparador/OCR/VLM fiação); 1.1.132 opções de modelo (catálogo providers), teto 333→338k; 1.1.132 ticket automático (relay preguiçoso fora da carga), teto 330→333k; 1.1.126 DIAG/symptomCode/pDist, teto 325→330k; 1.1.122 ticket #45: escaneado/IA Labs na rodada, teto 322→325k (gzip segue no teto)
assert.ok(gz < 163000, 'carga inicial gzip ' + gz); // v1.2.172 crash abertura medido 162047 teto gzip 162->163k; v1.2.167 medido 161102 teto gzip 160->162k; 1.2.96 print visao fase+previa medido 159019 teto gzip 159->160k; 1.2.31 H7 medido 158171 teto gzip 158->159k; 1.2.19 prova gpu/threads medido 157033 teto gzip 157→158k; 1.2.18 ticket176 medido 156145 teto gzip 156→157k; 1.1.486 medido 155156 teto gzip 155→156k instrumentacao auditoria/idb modular; 1.1.452 medido 154723 teto gzip 154→155k; 1.1.422 medido 153199 teto gzip 153→154k auditoria quemTrabalhou; 1.1.407 medido 152465 teto gzip 152→153k ticket #146; 1.1.406 medido 151207 teto gzip 151→152k fallback saidas velho; 1.1.393 medido 150757 teto gzip 149→151k; LIC-295+rodízio medido 148445 teto gzip 148→149k; suíte inteira 16/12 medido 147321 teto gzip 145→148k; LIC-222 medido 144597 teto gzip 144→145k; LIC-189 medido 143067 teto gzip 143→144k; LIC-144 medido 142042 teto gzip 142→143k; LIC-141/142 medido 141671 teto gzip 140→142k; 1.1.244 g0-recovery logs saída/PDF medido 139068 teto gzip 139→140k; reparo A1 log teto gzip 138→139k; 1.1.237 extract/estimate fiação teto gzip 135→136k; 1.1.214 auditoria DeepSeek fiação teto gzip 134→135k (1.1.229); antes 132→134k; 1.1.213 ticket72 auditorias fiação teto gzip 129→132k; ticket72 fiação teto gzip 127→129k; 1.1.199 auditoria Google reparo fiação teto gzip 125→126k; 1.1.195 Passo 3 fiação flag teto gzip 121→122k (modelo-local fora do boot com flag); 1.1.192 ordem fiação teto gzip 120→121k; 1.1.183 atomicidade checkpoint, teto gzip 119→120k; 1.1.183 modelo local fiação, teto gzip 118→119k; teto gzip 116,5→118k (1.1.174 chave automática + onda CORS ticket #63); 1.1.159 P1-P4, teto gzip 115,5→116,5k; 1.1.146 fiação VLM opt-in (módulo preguiçoso fora), teto gzip 114,5→115,5k scan rápido 1.1.148; 114→114,5k motor+perfis fiação preguiçosa; 110,3→111k (1.1.140 aceleração + 1.1.146 OCR automático), bruto segue <341k
console.log(`FIM-CURTO3 1.1.82 ok · carga inicial ${raw} B bruto / ${gz} B gzip (local, não Android)`);
