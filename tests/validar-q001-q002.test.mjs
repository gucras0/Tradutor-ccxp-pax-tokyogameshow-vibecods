// Q-001/Q-002 (revisão externa validar.html): hash incremental sem ler o
// arquivo inteiro, clique repetido sem cálculo paralelo, e resultado sem
// atribuir procedência que a página não verifica.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import vm from 'node:vm';
const html = readFileSync('validar.html', 'utf8');
assert.ok(!html.includes('file.arrayBuffer()'), 'não lê arquivo inteiro de uma vez');
assert.ok(html.includes('file.slice('), 'lê em blocos via slice');
assert.ok(html.includes('if (calculando) return'), 'guarda contra clique simultâneo');
assert.ok(html.includes('disabled = true') && html.includes('finally'), 'trava controles e destrava no finally');
assert.ok(!html.includes('confere com o hash da auditoria'), 'não atribui hash à auditoria (Q-002)');
assert.ok(!html.includes('Nenhum byte mudou'), 'não afirma imutabilidade desde emissão');
assert.ok(html.includes('referências informadas') && html.includes('fonte confiável'), 'fala em referência informada/fonte confiável');
assert.ok(!/fetch\(|XMLHttpRequest/.test(html), 'zero rede');
// Extrai o script e confere o SHA-256 incremental contra node:crypto,
// inclusive nas fronteiras de padding e acima do bloco de 1 MiB.
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const els = {};
const mk = () => ({ value: '', files: [], disabled: false, hidden: true, className: '', textContent: '', addEventListener() {} });
const ctx = vm.createContext({ document: { getElementById: id => els[id] ??= mk() }, location: { hash: '' }, console, URLSearchParams, Uint8Array, Uint32Array, DataView, Math, Set, String });
vm.runInContext(script, ctx);
for (const n of [0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 128, 100000, 1024 * 1024 + 37, 3 * 1024 * 1024 + 1]) {
  const dados = randomBytes(n);
  const esperado = createHash('sha256').update(dados).digest('hex');
  const obtido = await ctx.sha256Hex(new Blob([dados]));
  assert.equal(obtido, esperado, `sha256 de ${n} bytes`);
}
// Hash esperado: exatamente 64 hex; sequência maior não vira hash truncado.
assert.equal(ctx.hashesEsperados('a'.repeat(65)).length, 0);
assert.equal(ctx.hashesEsperados('{"h":"' + 'AB'.repeat(32) + '"}').length, 1);
console.log('validar-q001-q002 ok');
