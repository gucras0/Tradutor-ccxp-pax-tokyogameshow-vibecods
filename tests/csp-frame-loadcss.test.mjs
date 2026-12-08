import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('CSP frame-src libera a própria origem (iframe Tradutor x Sala) e YouTube, sem Spotify', () => {
  assert.ok(idx.includes("frame-src 'self' https://www.youtube.com;"));
  assert.ok(!/frame-src[^;"]*spotify/.test(idx), 'Spotify segue só link');
});

test('loadCss: erro/timeout limpa a promise pra tentar de novo; sucesso não rebaixa', () => {
  assert.ok(idx.includes('cssOk=false'), 'estado de sucesso separado');
  assert.ok(idx.includes('cssOk?Promise.resolve()'), 'sucesso reaproveitado sem novo link');
  assert.ok(idx.includes('if(!ok){cssP=null;c.remove()}'), 'falha limpa promise e link');
  assert.ok(idx.includes('c.onerror=()=>fin(false)'), 'erro conta como falha, não sucesso');
  assert.ok(idx.includes('setTimeout(()=>fin(false),3000)'), 'timeout conta como falha');
  assert.ok(idx.includes('c.onload=()=>fin(true)'));
  // abertura continua leve e ordem CSS -> JS preservada
  assert.ok(idx.indexOf('await loadCss()') < idx.indexOf("import('./assets/app.js"));
  assert.ok(Buffer.byteLength(idx) < 4096, 'shell continua ~3 KB');
});
