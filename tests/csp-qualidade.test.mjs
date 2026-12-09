import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
for(const f of ['../index.html','../funcionalidades.html']){
 test('CSP em '+f,()=>{const h=fs.readFileSync(new URL(f,import.meta.url),'utf8');
  assert.match(h,/Content-Security-Policy/);assert.match(h,/object-src 'none'/);assert.match(h,/base-uri 'self'/);
  assert.doesNotMatch(h,/script-src[^;]*'unsafe-eval'/);});
}
test('abertura leve',()=>{const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.ok(h.length<10600,h.length);});
