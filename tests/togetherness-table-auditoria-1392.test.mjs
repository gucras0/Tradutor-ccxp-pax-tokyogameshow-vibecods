import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Correcao 27/12/2026: Togetherness NAO e mecanica inventada de
// SWADE (nada de "uniao 0-5"). Togetherness Table e a mesa virtual
// inteira de sjbrown, auditada no fork do Gustavo
// (gucras0/togetherness, commit 234c8d4, AGPL-3.0): documento SVG
// compartilhado, "toys"/desenho/formas, Yjs CRDT + y-webrtc
// (sinalizacao so faz o aperto de mao WebRTC, nunca ve o conteudo),
// IndexedDB local, sem conta e sem servidor guardando dados.
// Busca original no fork por SWADE/Savage: zero; depois entrou a bandeja Traco (1394). Deploy da
// copia: deploy.yml copia src/ para o Pages em push na master;
// sincronizar entre aparelhos precisa de servidor de sinalizacao
// (demo do autor, Cloudflare ou proprio) - Pages so serve estatico.
const pagina = readFileSync(new URL('../togetherness.html',
  import.meta.url), 'utf8');
test('pagina diz o que a Table e, sem mecanica inventada', () => {
  assert.match(pagina, /mesa virtual inteira/);
  assert.match(pagina, /documento SVG compartilhado/);
  assert.match(pagina, /Yjs/);
  assert.match(pagina, /sinalização/);
  assert.match(pagina, /IndexedDB/);
  assert.match(pagina, /não é uma mecânica/);
  assert.match(pagina, /nada de estatística de união do grupo inventada/i);
  assert.doesNotMatch(pagina, /valor: 0\.\.5|tendencia:/);
});
test('auditoria do fork nomeada: commit, licenca, deploy, limite', () => {
  assert.match(pagina, /234c8d4/);
  assert.match(pagina, /AGPL-3\.0/);
  assert.match(pagina, /gucras0\/togetherness/);
  assert.match(pagina, /deploy\.yml/);
  assert.match(pagina, /servidor de sinalização/);
  assert.match(pagina, /NÃO PROVADO/);
});
test('mesa livre nao ganhou estatistica inventada', () => {
  const mesa = readFileSync(new URL('../mesa-livre.html',
    import.meta.url), 'utf8');
  assert.doesNotMatch(mesa, /rUniao|mesa-livre-uniao|grupo fragmentado/);
  const adaptador = readFileSync(new URL('../assets/mesa-trystero.js',
    import.meta.url), 'utf8');
  assert.doesNotMatch(adaptador,
    /validarTogetherness|aplicarTogetherness|enviarTogetherness/);
});
console.log('togetherness table auditoria ok');
