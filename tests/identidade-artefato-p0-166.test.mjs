// P0-A externa v166: CI_SHA == PAGES_SHA == RUNTIME_SHA,
// senao needs_review nomeado; ausencia nunca vira verde.
import assert from 'node:assert/strict';
import { criarEvidenceRecord, sanitizarEvidenceRecord,
  validarIdentidadeArtefato, avaliarConsumoEvidence }
  from '../assets/evidence-record.js';

const id = { version: '1.2.167', commit: 'abc123',
  buildTime: '2027-01-02T00:00:00Z', workflowRun: '398',
  artifactHash: 'hash-artefato' };
const rec = criarEvidenceRecord({ version: '1.2.167',
  commit: 'abc123', buildIdentity: id });
assert.deepEqual(rec.buildIdentity, id);
const limpo = sanitizarEvidenceRecord({ ...rec,
  buildIdentity: { ...id, segredo: 'nao-sai' } });
assert.deepEqual(limpo.buildIdentity, id);

const ok = validarIdentidadeArtefato(
  { ci: id, pages: id, runtime: id });
assert.equal(ok.ok, true); assert.equal(ok.gate, 'PASS');
assert.equal(ok.ticketFechado, false);

for (const [nome, entrada] of [
  ['pages-outro-commit', { ci: id, runtime: id,
    pages: { ...id, commit: 'outro' } }],
  ['runtime-sem-commit', { ci: id, pages: id,
    runtime: { version: '1.2.167' } }],
  ['versao-divergente', { ci: id, pages: id,
    runtime: { ...id, version: '1.2.165' } }],
  ['hash-divergente', { ci: id, pages: id,
    runtime: { ...id, artifactHash: 'outro-hash' } }],
  ['sem-ci', { pages: id, runtime: id }],
]) {
  const r = validarIdentidadeArtefato(entrada);
  assert.equal(r.ok, false, nome);
  assert.equal(r.gate, 'BLOCKED', nome);
  assert.equal(r.estado, 'needs_review', nome);
  assert.ok(r.problemas.length > 0, nome);
  assert.equal(r.evidenciaPreservada, true, nome);
  assert.equal(r.limparDados, false, nome);
}

// Consumidor: identidade divergente derruba o gate sem apagar.
const consumo = avaliarConsumoEvidence(rec, {
  identidadeArtefato: { ci: id, pages: id,
    runtime: { ...id, commit: 'outro' } } });
assert.equal(consumo.ok, false);
assert.equal(consumo.identidadeArtefato.estado, 'needs_review');
console.log('identidade-artefato-p0-166 ok');
