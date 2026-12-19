// Posição do programador registrada + consistência no código.
// Decisão do Gustavo (16/12/2026): resolver tudo, fechar tickets com
// correção e prova, entregar o website ao Dr. Richard Stallman.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');

const contrib = read('CONTRIBUTING.md');
const notice = read('NOTICE.md');
assert.ok(existsSync(new URL('docs/posicao-do-programador-referencia-bibliografica.md', root)), 'documento da posição no repo');
const doc = read('docs/posicao-do-programador-referencia-bibliografica.md');
for (const [nome, texto] of [['CONTRIBUTING', contrib], ['NOTICE', notice], ['doc', doc]]) {
  assert.match(texto, /Gustavo decide/, nome + ': Gustavo decide');
  assert.match(texto, /direitos humanos/i, nome + ': direitos humanos');
}
assert.match(contrib, /Richard Stallman/, 'decisão entregar ao Stallman no CONTRIBUTING');
assert.match(doc, /DECISAO-GUSTAVO:` resolver todas/, 'decisão preenchida no documento');
assert.match(doc, /MOBI fica/, 'MOBI fica registrado');
assert.match(contrib, /Chave nunca entra em ticket/, 'cláusula chave');
assert.match(contrib, /nao_medido/, 'cláusula uso ausente');
assert.match(contrib, /mock verde ≠ campo/, 'cláusula prova');

// Consistência no código (achado conferido, não só documento):
const qualidade = read('assets/qualidade.js');
assert.match(qualidade, /restricted\|\|meta\?\.localOnly/, 'egress barra restrito');
const api = read('assets/api.js');
assert.match(api, /assertEgressUrl\(egress/, 'chamada IA passa pela barreira de egresso');
assert.match(api, /usage:st\.usage\?\.measuredCalls>0\?st\.usage:null/, 'uso ausente = null, nunca zero');
const basico = read('assets/basico.js');
assert.match(basico, /stripSecrets/, 'ticket saneia chave'); assert.match(read('assets/sanitizar.js'), /\[chave removida\]/, 'sanitizador único');
const relay = read('assets/ticket-relay.js');
assert.match(relay, /sanitizeRelayText/, 'relay saneia antes de enviar');
assert.ok(!/apiKey/.test(read('assets/exportar.js')), 'exportar/ZIP sem apiKey');
const campo = read('assets/campo-frio.js');
assert.match(campo, /temperature: 'nao-medida'/, 'temperatura não inventada');
const sensores = read('assets/sensores-ticket.js');
assert.ok(!/apiKey|api_key/.test(sensores), 'sensores de ticket sem chave');
console.log('posicao-programador-consistencia ok');
