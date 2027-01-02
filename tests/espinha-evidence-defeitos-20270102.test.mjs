// Auditoria espinha Evidence unica 02/01/2027: defeitos reais
// achados lendo evidence-record.js + chamador de empacotamento.
// Null nunca vira zero; hash de saida nao e hash da pagina;
// empacotar nao e checkpoint confirmado; QC parcial nao e
// zero-medido da pagina inteira; denominador impossivel nao fecha.
import assert from 'node:assert/strict';
import { evidencePaginasSaida, validarEvidenceRecordCompleto,
  denominadorFecha } from '../assets/evidence-record.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const sha = 'a'.repeat(64);
const completo = () => ({ evidenceId: 'ev1', version: '1.2.174',
  versaoProduzida: '1.2.174', origemEvidencia: 'produzida',
  commit: '1f82d73d06d4299de1cf44f42c744c3887f42bc0', runId: 'r1',
  device: 'Moto G15', input: { hash: sha, bytes: 10 },
  page: { id: 'pagina-1', number: 1, hash: sha },
  regions: [{ id: 'r1' }, { id: 'r2' }],
  runtime: { name: 'browser', version: '1' },
  model: { id: 'm', sha256: sha }, backend: { executed: 'cpu' },
  checkpoint: { state: 'confirmado', after: 'p1' },
  replay: { generation: '1.2.174+1f82d73d06d4299de1cf44f42c744c3887f42bc0+rev173' },
  denominator: { total: 1, processadas: 1, sucessos: 1, falhas: 0,
    needsReview: 0, retomadas: 0, fecha: true },
  output: { hash: sha, bytes: 10 },
  qc: { provaNegativa: { ok: true, estado: 'zero-medido',
    regioesAvaliadas: 2, foraMascaraAlterados: 0,
    contornoAlterado: 0, residuoJapones: 0, regioesPerdidas: 0,
    baloesVazios: 0 } },
  endedAt: '2027-01-02T00:00:00Z', result: 'ok', error: null,
  temperature: null, proofStatus: 'NAO_PROVADO_CAMPO' });

t('residuo/sem-traducao ausentes nao viram zero nem ok', () => {
  const [r] = evidencePaginasSaida([{ number: 1, bytes: 10,
    hash: sha, regions: [{ id: 'b1' }] }],
    { version: '1.2.174', runId: 'r1' });
  assert.equal(r.result, 'needs_review');
  assert.equal(r.qc.provaNegativa.residuoJapones, null);
  assert.equal(r.qc.provaNegativa.estado, 'NAO_MEDIDO');
});

t('hash da saida nao se apresenta como hash da pagina', () => {
  const [r] = evidencePaginasSaida([{ number: 1, bytes: 10,
    hash: sha, regions: [{ id: 'b1' }], residuoJapones: 0,
    semTraducao: 0 }], { version: '1.2.174', runId: 'r1' });
  assert.equal(r.output.hash, sha);
  assert.equal(r.page.hash, null);
  const [r2] = evidencePaginasSaida([{ number: 1, bytes: 10,
    hash: sha, pageHash: 'b'.repeat(64),
    regions: [{ id: 'b1' }], residuoJapones: 0, semTraducao: 0 }],
    { version: '1.2.174', runId: 'r1' });
  assert.equal(r2.page.hash, 'b'.repeat(64));
});

t('empacotar nao inventa checkpoint confirmado', () => {
  const [r] = evidencePaginasSaida([{ number: 1, bytes: 10,
    hash: sha, regions: [{ id: 'b1' }], residuoJapones: 0,
    semTraducao: 0 }], { version: '1.2.174', runId: 'r1' });
  assert.notEqual(r.checkpoint.state, 'confirmado');
  const [r2] = evidencePaginasSaida([{ number: 1, bytes: 10,
    hash: sha, regions: [{ id: 'b1' }], residuoJapones: 0,
    semTraducao: 0,
    checkpoint: { state: 'confirmado', after: 'pagina-1' } }],
    { version: '1.2.174', runId: 'r1' });
  assert.equal(r2.checkpoint.state, 'confirmado');
  assert.equal(r2.checkpoint.after, 'pagina-1');
});

t('QC avaliando menos regioes que o registro bloqueia', () => {
  assert.equal(validarEvidenceRecordCompleto(completo()).ok, true);
  const parcial = completo();
  parcial.qc.provaNegativa.regioesAvaliadas = 1;
  const v = validarEvidenceRecordCompleto(parcial);
  assert.equal(v.ok, false);
  assert.ok(v.faltantes.some(f => f.includes('regioesAvaliadas')),
    v.faltantes.join(','));
});

t('output sem bytes nao e artefato completo', () => {
  const semBytes = completo(); semBytes.output.bytes = null;
  const v = validarEvidenceRecordCompleto(semBytes);
  assert.equal(v.ok, false);
  assert.ok(v.faltantes.some(f => f.includes('output.bytes')),
    v.faltantes.join(','));
  const zero = completo(); zero.output.bytes = 0;
  assert.equal(validarEvidenceRecordCompleto(zero).ok, false);
});

t('denominador impossivel nao fecha como prova', () => {
  const impossivel = completo();
  impossivel.denominator = { total: 10, processadas: 10,
    sucessos: 20, falhas: 0, needsReview: 0, retomadas: 10,
    fecha: true };
  assert.equal(validarEvidenceRecordCompleto(impossivel).ok, false);
  const negativo = completo();
  negativo.denominator = { total: 1, processadas: 1, sucessos: 2,
    falhas: -1, needsReview: 0, retomadas: 0, fecha: true };
  assert.equal(validarEvidenceRecordCompleto(negativo).ok, false);
  assert.equal(denominadorFecha({ total: 1, processadas: 1,
    sucessos: 1, falhas: 0, needsReview: 0, retomadas: 0 }).fecha,
    true);
});
console.log('espinha-evidence-defeitos-20270102 ok', ok);
