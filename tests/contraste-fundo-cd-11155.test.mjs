import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync('index.html','utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.match(html, /#fundo-cd\{[^}]*z-index:0[^}]*pointer-events:none[^}]*opacity:\.16/, 'capa atrás, sem toque, leve');
assert.match(html, /main\{position:relative;z-index:1;/, 'conteúdo acima da capa');
assert.match(html, /h1,footer\{background:#0b1020f0/, 'título/rodapé opacos');
assert.match(html, /a\{color:#8ecbff\}/, 'link contraste (sublinhado padrão)');
assert.match(html, /\.bolha\{background:#111827;/, 'painel sólido');
assert.ok(html.includes('id="fundo-cd"') && html.includes('id="musica"'), 'CD/música mantidos');
assert.ok(html.includes('v' + V));
console.log('contraste fundo CD 1.1.174 ok');
