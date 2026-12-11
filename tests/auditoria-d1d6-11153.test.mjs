import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMarkdownBlocks, layoutBookPage } from '../assets/layout.js';
const measure=(t,s)=>[...t].length*s*.5;
// D3 célula vazia + linha de traços é dado
let b=parseMarkdownBlocks('| A | B | C |\n|---|---|---|\n| 1 |  | 3 |');
assert.deepEqual(b[0].rows[1],['1','','3']);
b=parseMarkdownBlocks('| - | - |'); assert.deepEqual(b[0].rows,[['-','-']]);
// D2 nota em título/lista/tabela/caixa, colchete aninhado, francês
b=parseMarkdownBlocks('# T [N. do T.: a [b] c]\n\n- i [N. do T.: n]\n\n| x [N. do T.: t] |\n\n> caixa [N. do T.: q]\n\nTexto [N. do T.: z] fim !');
assert.equal(b.filter(x=>x.type==='footnote').length,5);
assert.ok(b.every(x=>x.type==='footnote'||!x.text.includes('[N. do T.')));
assert.ok(b.at(-2).text.includes('fim !'));
// D1 capitular grapheme guarani
const lay=layoutBookPage({width:595,height:842,columns:2,blocks:parseMarkdownBlocks('# T\n\n'+'g̃uarani '.repeat(30))},measure,{});
assert.equal(lay.placed.find(l=>l.dropCap)?.dropCap,'g̃');
// D6 Розділ não vira subtítulo
b=parseMarkdownBlocks('Texto anterior longo o bastante para contexto aqui mesmo.\nРозділ Перший\n'+'Parágrafo longo '.repeat(8));
assert.ok(!b.some(x=>x.type==='heading'&&x.text.startsWith('Розділ')));
// D4/D5 código: sem corte 150, fonte pelo texto
const layout=readFileSync(new URL('../assets/layout.js',import.meta.url),'utf8');
const api=readFileSync(new URL('../assets/api.js',import.meta.url),'utf8');
assert.ok(!layout.includes('label.slice(0, 150)'));
assert.ok(api.includes('needsUnicodeFont(allText)'));
console.log('auditoria-d1d6-11153 ok');
