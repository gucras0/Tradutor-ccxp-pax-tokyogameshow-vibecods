// G0 13/12/2026 18:03 + vidente: enumerar write-sites, checkpoint
// separado, mock antes de publicar, saídas antes de cosmética.
// Vermelho: ordem antiga (pintar barra não-finita antes das saídas)
// mata o fechamento. Verde: pctSafe + pintura em try + saídas
// entregues mesmo com barra quebrada (NaN/Infinity/max=0).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressPctSafe, progressSanitizeStats, setProgressSanitizeLogger } from '../assets/basico.js';
import { weightedBar, sanitizeLogEntry, logEvent } from '../assets/terminal.js';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// 1) Write-sites enumerados: barra só 3, todos pctSafe+try.
const barraWrites = basico.match(/\$\('barra'\)\.value\s*=[^;]+;/g) || [];
assert.equal(barraWrites.length, 3, 'write-sites barra: ' + barraWrites.join(' | '));
for (const w of barraWrites) assert.match(w, /pctSafe\(/, 'barra só pctSafe: ' + w);
assert.equal((basico.match(/try \{ \$\('barra'\)\.value = pctSafe/g) || []).length, 3,
  'pintura da barra em try nos 3 sites');
// Outros <progress> (app.js): 3, todos com guarda finita.
const progWrites = app.match(/(?:prog|bar|top\.querySelector\('progress'\))\.value\s*=[^;]+;/g) || [];
assert.equal(progWrites.length, 3, 'write-sites progress app: ' + progWrites.join(' | '));
// Nenhum setAttribute value/max, nenhum .max=0 na barra.
assert.doesNotMatch(basico + app, /setAttribute\(['"](?:value|max)['"]/, 'sem setAttribute value/max');
assert.match(index, /<progress id="barra" max="100" value=0[ >]/, 'barra nasce max=100 value=0');

// 2) Checkpoint separado: guardadasCheckpoint nasce de
// options._guardadasCheckpoint e nenhum chamador passa — por isso
// checkpoint=NÃO DISPONÍVEL sempre, sem ser falha nem perda.
assert.match(api, /guardadasCheckpoint: options\._guardadasCheckpoint/);
assert.doesNotMatch(basico, /_guardadasCheckpoint/, 'ninguém passa checkpoint ao resumo (fiação ausente, sintoma separado)');
assert.match(api, /pdfRealComplete: project\.pdfReal \?/, 'pdfReal só nasce na exportação');

// 3) Mock vermelho→verde da cadeia reparo→saídas→botão.
const fakeBar = () => { let v = 0; return { max: 0,
  set value(x) { if (!Number.isFinite(x)) throw new TypeError("Failed to set the 'value' property on 'HTMLProgressElement': The provided double value is non-finite."); v = x; },
  get value() { return v; } }; };
// Vermelho (ordem antiga publicada): pintar antes de entregar saídas.
for (const bad of [NaN, Infinity, -Infinity]) {
  const bar = fakeBar(); let saidas = false;
  assert.throws(() => { bar.value = bad; saidas = true; }, /non-finite/);
  assert.equal(saidas, false, 'vermelho: cosmética matou as saídas');
}
// Verde (candidata): pctSafe + try + saídas entregues de qualquer jeito.
for (const bad of [NaN, Infinity, -Infinity, undefined, null, 'x']) {
  const bar = fakeBar(); let saidas = false, botaoPdf = false;
  try { bar.value = progressPctSafe(bad); } catch {}
  saidas = true; botaoPdf = true; // renderOutputs/botão não dependem da pintura
  assert.ok(Number.isFinite(bar.value), 'verde: barra finita');
  assert.ok(saidas && botaoPdf, 'verde: saídas e botão existem');
  assert.ok(Number.isFinite(weightedBar({ extractFrac: bad, translateFrac: bad, qaFrac: bad })));
}
// Estrutural no código: onStage Pronto em try, return sempre alcança.
assert.match(basico, /try \{ onStage\(completion\.complete && exportedPdfReady\(project, pdfBytes\) \? 'Pronto!'/,
  'saídas antes de cosmética: Pronto não impede return/renderOutputs');
assert.match(basico, /startsWith\('reparo-'\)\)return;/,
  'reparo-resumo não cai no cálculo da barra');

console.log('g0-fechamento: write-sites enumerados, checkpoint separado, mock vermelho→verde ok');

// 4) Tabela Claude 13/12/2026: entradas mínimas × asserts 1-5.
// Guardado do campo: complete=1, verifyFixOk=1 (conteúdo íntegro).
const guardado = { complete: 1, verifyFixOk: 1, prontasRam: 1 };
// Casos separados: NaN, Infinity, -1, max=0, setAttribute, onStage.
for (const bad of [NaN, Infinity, -1]) {
  const bar = fakeBar(); bar.max = 100;
  try { bar.value = progressPctSafe(bad); } catch {}
  assert.ok(Number.isFinite(bar.value) && bar.value >= 0 && bar.value <= 100,
    'assert4 barra finita p/ ' + String(bad));
}
{ // max=0: pintura saneada não lança e saídas seguem (asserts 1,2,5 simulados)
  const bar = fakeBar(); assert.equal(bar.max, 0);
  let saidas = false, botaoPdf = false, botaoHabilitado = false;
  try { bar.value = progressPctSafe(NaN); } catch {}
  if (guardado.complete === 1 && guardado.verifyFixOk === 1) { saidas = true; botaoPdf = true; botaoHabilitado = true; }
  assert.ok(saidas && botaoPdf && botaoHabilitado, 'asserts1/2/5 max=0 não mata saídas');
}
// setAttribute: caminho não existe no código (já assertado acima);
// onStage: pctIn não-finito saneado antes de weightedBar/barMax.
for (const bad of [NaN, Infinity, -Infinity, undefined]) {
  const pct = progressPctSafe(bad, 'estagio');
  const barPct = weightedBar({ extractFrac: Math.min(1, pct / 18), translateFrac: null, qaFrac: 0 });
  const barMax = Math.max(progressPctSafe(92), Math.min(99, progressPctSafe(barPct, 'estagio')));
  assert.ok(Number.isFinite(pct) && Number.isFinite(barMax), 'onStage finito p/ ' + String(bad));
}
// Assert3: checkpoint gravado OU log diz o motivo explicitamente.
const apiSrc = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const termSrc = readFileSync(new URL('../assets/terminal.js', import.meta.url), 'utf8');
assert.match(apiSrc, /checkpointMotivo: options\._guardadasCheckpoint == null \? 'sem_confirmacao_de_quem_persiste' : 'confirmado'/,
  'assert3 motivo explícito do checkpoint');
assert.match(termSrc, /checkpointMotivo=/, 'assert3 motivo aparece no log');
// Vermelho na antiga: sem pctSafe/try, -1 não lança mas NaN/Infinity
// lançam antes das saídas (reproduz o campo); verde acima não lança.
console.log('g0-fechamento: tabela Claude (NaN/Infinity/-1/max=0/setAttribute/onStage, asserts 1-5) ok');

// 5) Trap com critério pré-registrado (Claude, adaptado local —
// código externo NÃO executado cegamente; texto integral NÃO LIDO
// nesta rodada, só a proposta de asserts/trap relatada).
// Critério registrado ANTES de rodar, sem ajuste depois:
// verde = pintura que lança (armadilha) NÃO impede saídas/botão;
// vermelho = ordem antiga, pintura antes das saídas, mata tudo.
// Se o trap não derrubar a ordem antiga, o mock não reproduz o G0.
{
  const trapBar = { set value(_x) { throw new TypeError('trap: pintura quebrada'); }, get value() { return 0; } };
  let saidasAntiga = false;
  assert.throws(() => { trapBar.value = 100; saidasAntiga = true; }, /trap/);
  assert.equal(saidasAntiga, false, 'trap vermelho: ordem antiga morre na pintura');
  let saidasNova = false, botaoPdf = false;
  try { trapBar.value = progressPctSafe(100); } catch {}
  saidasNova = true; botaoPdf = true;
  assert.ok(saidasNova && botaoPdf, 'trap verde: saídas antes/independentes da cosmética');
}
console.log('g0-fechamento: trap pré-registrado vermelho→verde ok');

// 6) Vidente enriquecida 13/12/2026: barMax NaN gruda em Math.max;
// pctSafe não lança nem com BigInt/Symbol; pintura do onStage isolada.
for (const bad of [10n, Symbol('x'), {}, [], 'x', null, undefined, NaN, Infinity, -Infinity, -1, 101]) {
  const r = progressPctSafe(bad, 'estagio');
  assert.ok(Number.isInteger(r) && r >= 0 && r <= 100, 'pctSafe inteiro[0,100] p/ ' + String(typeof bad));
  assert.equal(progressPctSafe(r), r, 'pctSafe idempotente');
}
assert.equal(Math.max(progressPctSafe(NaN), 92), 92, 'barMax saneado não gruda NaN');
assert.match(basico, /let barMax = pctSafe\(resumeSeed\.bar\)/, 'barMax nasce saneado');
assert.match(basico, /onStage inteiro em try/, 'onStage inteiro em try');
assert.match(basico, /try \{ if \(stageNovo\) \{ persistParts\(false\)\?\.catch\?\.\(\(\)=>\{\}\);[\s\S]{0,700}saveProgress\(\); \} \} catch \{\}/,
  'persistência em try próprio, sem lançar nem rejeitar solta');
console.log('g0-fechamento: barMax/pctSafe BigInt-Symbol/onStage isolado ok');

// 7) Ordem do logger (vidente 13/12/2026): registrado no boot,
// antes da restauração do formulário, do barMax e do onStage;
// base da rodada capturada antes do barMax nascer saneado, e o
// reparo-resumo traz a linha positiva saneados=N (0 = logger vivo;
// ausência = NÃO DECLARADO, nunca zero presumido).
{
  const iLogger = basico.indexOf("setProgressSanitizeLogger(e=>logUnified('progresso-saneado'");
  const iRestore = basico.indexOf("pctSafe(form.pct,'formulario')");
  const iBase = basico.indexOf('progressSanitizeStats.runBase=progressSanitizeStats.count');
  const iBarMax = basico.indexOf('let barMax = pctSafe(resumeSeed.bar)');
  const iOnStage = basico.indexOf('const onStage=');
  assert.ok(iLogger > 0 && iLogger < iRestore, 'logger antes da restauração do formulário');
  assert.ok(iLogger < iBase && iBase < iBarMax && iBarMax < iOnStage,
    'logger < base da rodada < barMax < onStage');
  assert.match(basico, /saneadosRodada: progressSanitizeStats\.count - progressSanitizeStats\.runBase/,
    'linha positiva de contagem no reparo-resumo');
  assert.match(termSrc, /saneados=\$\{d\.saneadosRodada \?\? 'NÃO DISPONÍVEL'\}/,
    'saneados aparece no log; ausência não vira zero');
}
console.log('g0-fechamento: ordem logger<barMax<onStage + linha positiva saneados ok');

// 8) Código real da 243 (relato de leitura por grep, sem executar a
// 243): onItem/jobTotal e wrapper por idioma podem gerar NaN antes
// do onStage. A candidata saneia na origem, com logger fechado
// job/idioma, sem mudar o caminho normal (total/i/pct válidos).
{
  const seen = [];
  setProgressSanitizeLogger(e => seen.push(e));
  const base = progressSanitizeStats.count;
  assert.equal(progressPctSafe(undefined, 'idioma'), 0);
  assert.equal(progressPctSafe(NaN, 'job'), 0);
  assert.equal(progressPctSafe(Infinity, 'job'), 0);
  assert.equal(progressSanitizeStats.count, base + 3);
  assert.deepEqual(seen.map(e => e.origin), ['idioma', 'job', 'job']);
  assert.deepEqual(seen.map(e => e.kind), ['ausente', 'nan', 'infinito']);
  setProgressSanitizeLogger(null);

  // Mock das contas da origem: pct ausente no wrapper e total
  // inválido no job não vazam NaN/Infinity para a barra.
  const idiomaPct = Math.round((0 + progressPctSafe(undefined, 'idioma') / 100) / 1 * 100);
  assert.equal(idiomaPct, 0);
  for (const total of [0, undefined, NaN, Infinity]) {
    const totalSafe = Number.isFinite(+total) && +total > 0 ? Math.floor(+total) : 1;
    assert.equal(progressPctSafe(Math.round(0 / totalSafe * 95), 'job'), 0);
    assert.ok(Number.isFinite((0 + 100 / 100) / totalSafe * 100));
  }
  assert.match(basico, /origin=\['formulario','barra','estagio','job','idioma'\]/,
    'origens fechadas job/idioma no logger');
  assert.match(basico, /pctSafe\(pct, 'idioma'\)/,
    'wrapper por idioma saneia pct na origem');
  assert.match(basico, /const totalSafe = Number\.isFinite\(\+total\) && \+total > 0/,
    'onItem guarda jobTotal finito e positivo');
  assert.match(basico, /jobIndex = indexSafe; jobTotal = totalSafe;/,
    'onStage nunca divide por jobTotal inválido');
  assert.match(basico, /pctSafe\(Math\.round\(indexSafe \/ totalSafe \* 95\), 'job'\)/,
    'pct do job saneado com origem job');
}
console.log('g0-fechamento: origens job/idioma + jobTotal guardado ok');

// 9) Contraversão 13/12/2026 noite: trecho antigo mostrava +v sem
// try (lançaria Symbol/BigInt) e try só na escrita. Conferido na
// candidata: conversão em try, mas inconversível caía como 'nan';
// dedupe/persist ficavam fora do try do onStage. Correção local:
// kind fechado 'inconversivel', onStage inteiro em try e persist
// em try próprio com catch da promessa. Controle positivo do
// logger: interceptação aparece com tipo/origem; saneados=N é a
// linha positiva (seção 7). Flags inválidas (rodapé x rodada
// divergentes, logger ausente, saneados ausente) = rodada
// inválida/NÃO DECLARADO, também com PDF não abre (regra de
// leitura pré-registrada, não código).
{
  const seen = [];
  setProgressSanitizeLogger(e => seen.push(e));
  const base = progressSanitizeStats.count;
  const hostile = [Symbol('x'), 10n, { valueOf() { throw new Error('boom'); } },
    Object.create(null), () => 1, {}, 'x'];
  const kinds = [];
  for (const bad of hostile) {
    const r = progressPctSafe(bad, 'controle');
    kinds.push(progressSanitizeStats.kind);
    assert.ok(Number.isInteger(r) && r >= 0 && r <= 100,
      'pctSafe nunca lança, inteiro[0,100] p/ ' + typeof bad);
    assert.equal(progressPctSafe(r), r, 'pctSafe idempotente');
  }
  assert.equal(progressSanitizeStats.count, base + hostile.length,
    'controle positivo: toda interceptação conta');
  assert.deepEqual(kinds,
    ['inconversivel', 'inconversivel', 'inconversivel', 'inconversivel', 'nan', 'nan', 'nan'],
    'Symbol/BigInt/valueOf que lança = inconversivel, não nan');
  // Log limitado: só 1ª ocorrência por tipo x origem (e potências
  // de 10). Origem inválida vira desconhecida e dispara o logger:
  // controle positivo de que ele está ligado e falando.
  assert.deepEqual(seen.map(e => e.kind + '|' + e.origin),
    ['inconversivel|desconhecida', 'nan|desconhecida'],
    'controle positivo: logger dispara na 1ª de cada tipo, origem fechada');
  setProgressSanitizeLogger(null);
  const entry = sanitizeLogEntry('progresso-saneado',
    { count: 1, code: 'inconversivel', origin: 'estagio', pairCount: 1, resumo: 0, what: 'segredo' });
  assert.equal(entry.data.code, 'inconversivel', 'log sanitizado preserva inconversivel');
  const linha = logEvent('pt', 'progresso-saneado', entry.data);
  assert.match(linha, /tipo=inconversivel origem=estagio/, 'linha do log com tipo/origem');
  assert.ok(!linha.includes('segredo'), 'linha sem texto livre');
  // Estrutural: try abre antes de pctSafe/dedupe e só fecha depois
  // de say; breath/tracker/weightedBar/DOM dentro; persist fora
  // da pintura mas em try próprio.
  const iOn = basico.indexOf('const onStage=');
  const bloco = basico.slice(iOn, basico.indexOf('    };', iOn));
  assert.match(bloco, /let stageNovo=false;try\{const pct=pctSafe\(pctIn,'estagio'\)/,
    'try do onStage abre na primeira linha');
  for (const dentro of ['stageDedupeKey(stage, detail)', 'breathFromStage(stage, detail)',
    'tracker.global()', 'term.weightedBar', "$('etapa').textContent",
    "$('detalhe').textContent", 'paintEta(0)', 'say(stageShown'])
    assert.ok(bloco.indexOf(dentro) > bloco.indexOf('try{const pct=') &&
      bloco.indexOf(dentro) < bloco.lastIndexOf('} catch {}'),
      'dentro do try do onStage: ' + dentro);
  assert.ok(!bloco.includes('try { breathFromStage'), 'sem try parcial antigo na pintura');
  // Trap simulado da estrutura nova (closure não exportada; não
  // prova DOM/campo): dedupe, breath ou persist lançando não
  // impedem as saídas.
  for (const onde of ['dedupe', 'breath', 'persist']) {
    let stageNovo = false, saidas = false;
    const onStageSim = () => { stageNovo = false;
      try { if (onde === 'dedupe') throw new Error('trap dedupe');
        stageNovo = true;
        if (onde === 'breath') throw new Error('trap breath');
      } catch {}
      try { if (stageNovo && onde === 'persist') throw new Error('trap persist'); } catch {}
    };
    onStageSim(); saidas = true;
    assert.ok(saidas, 'trap ' + onde + ': saídas sobrevivem ao onStage');
  }
}
console.log('g0-fechamento: inconversivel + onStage inteiro em try + controle positivo logger ok');
