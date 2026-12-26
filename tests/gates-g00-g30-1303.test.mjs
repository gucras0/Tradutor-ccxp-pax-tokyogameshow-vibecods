import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
test('G00-G33 executaveis com evidencia existente',()=>{
 const doc=fs.readFileSync(new URL('../docs/gates-g00-g30.md',import.meta.url),'utf8');
 const rows=[...doc.matchAll(/^- G(\d\d) .*evidencia `([^`]+)`/gm)];
 assert.equal(rows.length,34); assert.deepEqual(rows.map(r=>+r[1]),[...Array(34).keys()]);
 for(const r of rows)assert.ok(fs.existsSync(new URL('../'+r[2],import.meta.url)),r[2]);
 assert.match(doc,/campo nao vira pronto/);
});
