import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Urgente 26/12/2026: comentario // no meio da linha 8711 de
// assets/manga.js engoliu qcFinalResiduo/detectorPosRemocao e o
// fechamento da chamada: SyntaxError, manga quebrado na v1.2.123.
// Nenhum teste importava manga.js (modulo de navegador), por isso
// a suite nao pegou. Este teste confere a sintaxe de verdade.
execFileSync(process.execPath, ['--check', 'assets/manga.js'],
  { stdio: 'pipe' });

const manga = readFileSync('assets/manga.js', 'utf8');
assert.match(manga,
  /glossarioCheckpoint: false, painelSpreadRtl: false,\s*\n\s*qcFinalResiduo: residuoBaloes\.sobrou\.length, detectorPosRemocao: covFinal\.missed\.length \}\);/,
  'checklist P0 recebe qcFinalResiduo e detectorPosRemocao, sem comentario engolindo a linha');

console.log('sintaxe-manga-1367 ok');
