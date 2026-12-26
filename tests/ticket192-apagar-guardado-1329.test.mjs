// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { symptomCode } from '../assets/basico.js';
// Ticket #192: apagar guardado não tira o arquivo da aba; Traduzir
// sem arquivo abre o seletor; validação não é ERR_SUDDEN_DEATH.
assert.equal(symptomCode({}, { error: 'Primeiro toque em “Adicionar o arquivo”.' }), 'STATE_SEM_ARQUIVO');
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.doesNotMatch(src, /bookFiles\.length = 0; trainingFiles\.length = 0/, 'apagar guardado mantém arquivo na aba');
assert.match(src, /O arquivo continua nesta aba/);
assert.match(src, /\$\('livro'\)\?\.click\(\)/, 'sem arquivo abre seletor');
console.log('ticket192-apagar-guardado-1329 ok');
