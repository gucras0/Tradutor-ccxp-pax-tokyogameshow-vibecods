// v493: integridade do arquivo local x bibliografia honesta.
// Hash local confere presenca/integridade, nunca promove leitura:
// link externo ou sem declaracao = NAO_LIDO; hash divergente ou
// ausente = NAO_PROVADA; LIDO so com declaracao LIDO + hash igual.
// Saida enum, sem numero inventado, sem rede.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { classificarIntegridadeBibliografia, NIVEL } from '../assets/integridade-local.js';

const H = 'a'.repeat(64);
assert.equal(classificarIntegridadeBibliografia({ declaracao: 'LIDO', hashLocal: H, hashManifesto: H }), NIVEL.LIDO);
assert.equal(classificarIntegridadeBibliografia({ declaracao: 'NAO_LIDO', hashLocal: H, hashManifesto: H }), NIVEL.NAO_LIDO, 'hash igual nao promove leitura');
assert.equal(classificarIntegridadeBibliografia({ declaracao: null, hashLocal: H, hashManifesto: H }), NIVEL.NAO_LIDO, 'sem declaracao vale NAO_LIDO');
assert.equal(classificarIntegridadeBibliografia({ declaracao: 'LIDO', externo: true, hashLocal: H, hashManifesto: H }), NIVEL.NAO_LIDO, 'link externo nao lido');
assert.equal(classificarIntegridadeBibliografia({ declaracao: 'LIDO', hashLocal: 'b'.repeat(64), hashManifesto: H }), NIVEL.NAO_PROVADA, 'hash divergente');
assert.equal(classificarIntegridadeBibliografia({ declaracao: 'LIDO', hashLocal: null, hashManifesto: H }), NIVEL.NAO_PROVADA, 'arquivo ausente');
assert.equal(classificarIntegridadeBibliografia({ declaracao: 'LIDO', hashLocal: H, hashManifesto: null }), NIVEL.NAO_PROVADA, 'sem manifesto');

// Manifesto local confere com o arquivo real, sem rede.
const manifesto = JSON.parse(readFileSync(new URL('../docs/integridade-local.json', import.meta.url), 'utf8'));
const entrada = manifesto.arquivos['docs/REFERENCIAL-TEORICO.md'];
assert.ok(entrada?.sha256, 'manifesto declara hash do referencial');
const bytes = readFileSync(new URL('../docs/REFERENCIAL-TEORICO.md', import.meta.url));
const hashReal = createHash('sha256').update(bytes).digest('hex');
assert.equal(hashReal, entrada.sha256, 'hash local do referencial confere com manifesto');
console.log('integridade-local-493: enum honesto, hash local confere, leitura nao promovida');
