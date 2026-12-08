// Revisão externa (labs41): observer sem varrer o body, blob do vídeo
// revogado, Parar vale nos lotes e estatísticas num voo só.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeMangaBulk } from '../assets/manga.js';
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');

test('MutationObserver traduz só nós novos, com debounce', () => {
  assert.ok(!app.includes('translateDom(document.body,ptMap)})\n .observe'));
  assert.match(app, /pendingNodes/);
  assert.match(app, /translateDom\(n,ptMap\)/);
  assert.match(app, /\},120\);/);
});

test('vídeo de legenda revoga a URL anterior ao trocar', () => {
  assert.match(app, /if\(videoUrl\)URL\.revokeObjectURL\(videoUrl\)/);
  assert.match(app, /videoEl\?\.remove\(\)/);
});

test('Parar vale no mangá em lote e entre livros do lote', async () => {
  assert.ok(app.includes('signal:state.abort?.signal,provider:state.provider'));
  assert.match(app, /for\(const \[bookIndex,bookFile\] of books\.entries\(\)\)\{\n\s+if\(state\.abort\?\.signal\.aborted\)/);
  assert.match(app, /if\(error\.code==='aborted'\|\|state\.abort\?\.signal\.aborted\)throw error/);
  await assert.rejects(
    makeMangaBulk([], { signal: AbortSignal.abort() }),
    e => e.code === 'aborted');
});

test('estatísticas: um envio por vez, fila não embaralha', () => {
  assert.match(app, /let statsFlushing=false/);
  assert.match(app, /if\(statsFlushing\|\|!statsQueue\.length\)return/);
  assert.match(app, /\.finally\(\(\)=>\{statsFlushing=false\}\)/);
});
