// ZIP110 parcial campo v469: 8 paginas, 164 baloes, 0 sem
// traducao, Gemini trabalhou, Pronto barrado. relatorio-parcial:
// logs-por-balao.jsonl barrado na prova fisica (formato sem prova
// conhecida) — v468 criou o jsonl e o gate nao conhecia.
// Visual pagina 2 nao Pronto: japones vivo, portugues sobre arte;
// paint com coverRects=[] porque coverPage bloqueava a cobertura
// mesmo com mangaCoverDecision mandando cobrir (fala 3,6% da
// pagina, legenda placa). Fixture sintetica, obra real nao sai.
import assert from 'node:assert/strict';
import { physicalArtifactProof } from '../assets/gate.js';
import { mangaResiduoCoverDecision } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
t('jsonl logs por balao passa prova fisica linha a linha', () => {
  const data = new TextEncoder().encode(
    '{"id":"pagina-001-balao-001","balao":1}\n{"id":"pagina-001-balao-002","balao":2}\n');
  const proof = physicalArtifactProof(
    { name: '044-logs-por-balao.jsonl', data });
  assert.equal(proof.ok, true);
  assert.equal(proof.kind, 'jsonl');
});
t('jsonl com linha quebrada barra nomeado', () => {
  const data = new TextEncoder().encode('{"id":1}\nnao-json\n');
  assert.throws(() => physicalArtifactProof(
    { name: 'x-logs-por-balao.jsonl', data }), /JSONL/);
});
t('jsonl vazio barra', () => {
  assert.throws(() => physicalArtifactProof(
    { name: 'x.jsonl', data: new TextEncoder().encode('\n\n') }),
    /JSONL|vazio/);
});
t('capa editorial: fala plausivel cobre residuo, nao preserva JP', () => {
  const d = mangaResiduoCoverDecision({ coverPage: true,
    type: 'fala', areaRatio: 0.036, spread: 200 });
  assert.equal(d.cover, true);
  assert.equal(d.preservarNomeado, false);
});
t('capa editorial: legenda placa cobre residuo', () => {
  const d = mangaResiduoCoverDecision({ coverPage: true,
    type: 'legenda', areaRatio: 0.02, spread: 200 });
  assert.equal(d.cover, true);
});
t('capa: fala gigante sobre arte segue preservada nomeada', () => {
  const d = mangaResiduoCoverDecision({ coverPage: true,
    type: 'fala', areaRatio: 0.09, spread: 200 });
  assert.equal(d.cover, false);
  assert.equal(d.preservarNomeado, true);
});
t('fora da capa arte variada gigante segue sem cobertura', () => {
  const d = mangaResiduoCoverDecision({ coverPage: false,
    type: 'fala', areaRatio: 0.09, spread: 200 });
  assert.equal(d.cover, false);
  assert.equal(d.preservarNomeado, false);
});
console.log(`zip110-470 ${ok}/${ok}`);
