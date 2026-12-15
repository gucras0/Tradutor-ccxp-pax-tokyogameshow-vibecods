import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { identifiedJobKey, renamedCheckpointCandidates } from '../assets/basico.js';

const id = 'a'.repeat(32);
const outroId = 'b'.repeat(32);
const atual = { name: 'livro-renomeado.pdf', size: 12345 };
const jobKey = identifiedJobKey(atual, 'guarani', id);
const antigo = identifiedJobKey({ name: 'livro.pdf', size: 12345 }, 'guarani', id);
const outraLingua = identifiedJobKey({ name: 'livro.pdf', size: 12345 }, 'ingles', id);
const outroLivro = identifiedJobKey({ name: 'livro.pdf', size: 12345 }, 'guarani', outroId);
const tamanhoDivergente = identifiedJobKey({ name: 'livro.pdf', size: 999 }, 'guarani', id);
const saved = new Map([
  [jobKey, ['parte atual', '']],
  [antigo, ['', 'parte do nome antigo']],
  [outraLingua, ['outra língua', 'outra língua 2']],
  [outroLivro, ['outro livro', 'outro livro 2']],
  [tamanhoDivergente, ['tamanho divergente', 'tamanho divergente 2']],
]);

const candidatos = renamedCheckpointCandidates(saved, {
  jobKey, contentId: id, language: 'guarani', size: atual.size,
});
assert.equal(candidatos.length, 1, 'só mesmo conteúdo, língua e tamanho');
assert.equal(candidatos[0].k, antigo);
assert.equal(candidatos[0].ready, 1);
assert.equal(candidatos[0].novas, 1, 'parte complementar não pode regastar');
assert.deepEqual(renamedCheckpointCandidates(saved, {
  jobKey, contentId: null, language: 'guarani', size: atual.size,
}), [], 'sem identidade não adota');

const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /renamedCheckpointCandidates\(savedParts/);
assert.match(basico, /mesmo conteúdo com outro nome/);
assert.match(basico, /guardado antigo continua guardado, sem apagar/);
assert.doesNotMatch(basico, /deleteCheckpoints\(\[renomeado/);
console.log('continuar-atividade-222 ok');
