// SPDX-License-Identifier: AGPL-3.0-only
// Crash 22/12 20:20 (print "Ah, nao!" do Chrome no G15, logo apos
// abrir o link v480 com Pages ainda propagando): causa exata do
// renderer NAO PROVADA. Caminhos pesados provados no codigo:
// 1) restaurar o guardado reextraia o livro inteiro na abertura
//    (manga escaneado nao tem cache de extracao: toda abertura
//    relia/renderizava tudo antes de qualquer toque);
// 2) link ?v= nova com Pages velho apagava TODOS os caches do app,
//    desregistrava o SW e recarregava ate 3x (cada recarga
//    restaurava e reextraia de novo);
// 3) UI do modelo local importava modelo-local.js na abertura,
//    mesmo sem toque (botao preguiçoso ja existia).
// Correcao: abertura leve — extracao so no Traduzir/Retomar,
// troca de versao recarrega no maximo 1x sem apagar cache/SW
// (guardado/chaves/modelo intactos), modelo local so no toque.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1 restaurar nao extrai livro na abertura; extracao segue no
// caminho do toque (Traduzir/Retomar/adicionar arquivo)
const restore = basico.slice(basico.indexOf('const restoredDb=await idbRestoreEntries'),
  basico.indexOf('const extraKeyRows'));
ok(restore.length > 500, 'trecho de restauracao encontrado');
ok(!/await extractBookOnce\(/.test(restore),
  'restaurar guardado nao reextrai o livro na abertura');
ok(!restore.includes('extract-boot-falhou'),
  'sem extracao de abertura, sem erro de abertura');
ok((basico.match(/extractBookOnce\(/g) || []).length >= 4,
  'extracao continua nos caminhos de toque');
ok(restore.includes('Retomar'), 'aviso de Retomar continua na restauracao');

// 2 troca de versao: no maximo 1 recarga, sem apagar cache nem
// desregistrar SW (nada limpo: guardado/chaves/modelo intactos)
const troca = basico.slice(basico.indexOf('Ticket #26'),
  basico.indexOf("import('./acessibilidade.js"));
ok(troca.includes('tradutor-atualizou-'), 'marca de tentativa continua');
ok(!troca.includes('caches.delete'), 'troca de versao nao apaga cache');
ok(!troca.includes('unregister'), 'troca de versao nao desregistra SW');
ok(/tries < 1/.test(troca), 'no maximo 1 recarga de atualizacao');
ok(troca.includes('location.replace'), 'recarga unica furando cache continua');
ok(/ainda|propagando|espera/.test(troca),
  'versao velha apos a recarga avisa nomeado, sem loop');

// 3 modelo local so no toque: sem import automatico na abertura
ok(!basico.includes("if (!nucleoV2) montarModeloLocalUi()"),
  'modelo-local.js nao importa sozinho na abertura');
ok(basico.includes("await montarModeloLocalUi()"),
  'toque no botao continua montando a UI do modelo local');

console.log(`crash-abertura-481: ${n}/${n} ok`);
