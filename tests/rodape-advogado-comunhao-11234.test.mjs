// Rodapé: aviso procurar advogado separação/comunhão total (pedido Gustavo 12/12/2026)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const footer = index.match(/<footer>[\s\S]*?<\/footer>/)?.[0] || '';
assert.ok(footer, 'sem footer');
assert.ok(footer.includes('Separação/comunhão total de bens: procure um advogado.'), 'aviso advogado ausente no rodapé');
assert.ok(index.includes('v1.1.253'), 'versão 1.1.244 ausente');
console.log('rodapé advogado comunhão 1.1.244 ok');
