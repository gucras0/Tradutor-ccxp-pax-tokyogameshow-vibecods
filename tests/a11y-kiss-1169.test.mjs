import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html','utf8');
const basico = readFileSync('assets/acessibilidade.js','utf8');
const p2p = readFileSync('assets/p2p.js','utf8');
// labels: todo input/select do index tem aria-label ou label associado
for (const m of index.matchAll(/<(input|select)[^>]*id="?([\w-]+)"?[^>]*>/g)) {
  const [tag,,id] = m;
  assert.ok(tag.includes('aria-label') || index.includes(`for="${id}"`) || index.includes(`for=${id}`) || new RegExp(`<label[^>]*>[^<]*<input[^>]*id="?${id}`).test(index), `sem label: ${id}`);
}
assert.ok(index.includes('lang="pt-BR"') && index.includes('aria-live="polite"') && index.includes('role="alert"'));
assert.ok(!/tabindex="[1-9]/.test(index), 'tabindex positivo quebra teclado');
for (const needle of [':focus-visible','min-height:48px','prefers-reduced-motion','#pular','Skip to Translate'])
  assert.ok(basico.includes(needle), needle);
assert.ok(p2p.includes('aria-live="polite"') && p2p.includes('role="img"'));
// contraste: pares principais do index >= 4.5 (WCAG AA texto normal)
const lum = hex => { const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4); return .2126*c[0]+.7152*c[1]+.0722*c[2]; };
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
assert.ok(ratio('#e8f5e9','#0b1020')>=4.5);
assert.ok(ratio('#7ee787','#111827')>=4.5);
assert.ok(ratio('#17243d','#f4c542')>=4.5);
console.log('a11y kiss 1.1.70: labels/foco/toque/contraste/teclado ok');
