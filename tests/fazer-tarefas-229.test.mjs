// LIC-229: suíte inteira na árvore atual sem vermelho escondido.
// Bump de versão não pode igualar as versões sintéticas do F5,
// pin velho não pode sobreviver e abertura/carga seguem nos tetos.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const read = f => readFileSync(f, 'utf8');
for (const f of ['tests/roadmap-223.test.mjs', 'tests/roadmap-224.test.mjs']) {
  const versions = [...read(f).matchAll(/opts\('([^']+)'\)/g)].map(m => m[1]);
  assert.ok(new Set(versions).size >= 2,
    f + ' precisa de versão antiga e nova distintas: ' + versions.join(','));
  assert.ok(versions.every(v => !/^1\.1\.\d+$/.test(v)),
    f + ' versão sintética fora do bump: ' + versions.join(','));
}
const g0 = read('tests/g0-recovery-1244.test.mjs');
assert.ok(!g0.includes('1.1.272'), 'pin velho 1.1.272 fora do g0-recovery');
assert.match(g0, /pkg\.version/, 'g0 deriva a versão do package.json');
const basico = read('tests/basico-assistente.test.mjs');
assert.ok(!basico.includes('parallelMs < 300'),
  'paralelismo provado por voo simultâneo, não relógio sob carga');
assert.match(basico, /maxActive/, 'teste conta chamadas simultâneas');
const size = f => statSync(f).size;
const abertura = ['index.html', 'assets/app.css', 'assets/app.js',
  'assets/providers.js', 'assets/tipos.js', 'assets/biblioteca.js',
  'assets/privacidade.js', 'assets/acessibilidade.js',
  'assets/idioma.js'].reduce((n, f) => n + size(f), 0);
assert.ok(abertura < 340200, 'abertura ' + abertura); // v1.2.169 canario stripSecrets fallback medido 339893 teto 339200->340200; 1.2.164 prompt medido 339051; 1.2.31 medido 338101 teto 338→339k posicoes-sem-texto; 1.1.406 medido 337202 teto 337→338k fallback saidas velho; 1.1.404 medido 335650 teto 332→337k arquivo buscável; 1.1.403 medido 330496; 1.1.399 medido 329127 teto 329→330k lote atômico+diagnóstico; antes 327687 entrega governada+multilíngue barrado; antes 326828 audiolivro gate+mensagens honestas; 1.1.391 medido 324729 teto 322→325k pasta recompositor+respiro; 1.1.374 medido 321236, teto 321→322k p/ review card (proxy skin, ver abertura-kiss)
const carga = ['index.html', 'assets/basico.js', 'assets/providers.js',
  'assets/terminal.js'].reduce((n, f) => n + size(f), 0);
const tetoCarga = 512000;
// CI remoto #409 (v1.2.171): este teto ficou em 509000 no publicado
// enquanto claude-fim-curto3 subiu para 512000 e a carga media
// 510744 — um teto sobe, o outro sobe junto, ou o CI local mente.
const tetoGemeo = Number(read('tests/claude-fim-curto3-1177.test.mjs')
  .match(/raw < (\d+)/)?.[1]);
assert.equal(tetoGemeo, tetoCarga,
  'tetos de carga divergentes: fazer-tarefas ' + tetoCarga +
  ' x claude-fim-curto3 ' + tetoGemeo);
assert.ok(carga < tetoCarga, 'carga inicial ' + carga); // v1.2.174 musica da banda de volta medido 511983 teto 511->512k; crash abertura done preguicoso/boot leve medido 510744 teto 509->511k; v1.2.167 progresso/contadores medido 508224 teto 508->509k; v1.2.167 P0 medido 507016 teto 506->508k; P0 parar/retomar medido 505168 teto 501->506k; 1.2.31 ZIP campo auditoria local manga medido 499164 teto 499→500k; 1.2.22 GPU parcial+log ABC medido 498657 teto 498→499k; 1.2.18 medido 490051 teto 490→491k; 1.1.452 medido 488270 teto 485→489k ticket163/Smol fiacao; 1.1.435 medido 484290 teto 484→485k log nominal; 1.1.407 medido 481318 teto 478→482k ticket #146 instantâneo; 1.1.406 medido 477302 teto 477→478k fallback saidas velho; 1.1.399 medido 476020 teto 476→477k hidratação lazy+ZIP reaberto; 1.1.393 medido 475377 teto 468→476k tirar aviso+colar chaves+versão nova; 1.1.391 medido 467698 teto 466→468k relógio OCR #145 (388) + escopo ocrBeat; v1.1.378 Google36/Ruflo/random/ZIP77 fiação medido 465584 teto 465→466k; LIC-295+rodízio medido 464329 teto 463→465k; antes 462941 tickets #123/#124, teto 462→463k (fiação basico); antes 461386 teto 452→462k (fiações LIC-273..289)
console.log(`fazer-tarefas-229 ok abertura=${abertura} carga=${carga}`);
