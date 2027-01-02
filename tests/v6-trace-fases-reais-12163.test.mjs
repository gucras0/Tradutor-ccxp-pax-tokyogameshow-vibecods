import assert from 'node:assert';
import fs from 'node:fs';
const { tracePaginaV6, criarInstrumentacaoV6, ETAPAS_V6 } =
  await import('../assets/manga-page-pipeline.js');

// Vermelho historico: entra em clean, nao termina clean. Nenhuma
// etapa futura pode aparecer concluida; pronto falso.
const inst = criarInstrumentacaoV6({ pagina: 3, runId: 'teste-orfao' });
for (const etapa of ['detect','merge','plan','translate','retry','freeze']) {
  inst.antes(etapa); inst.depois(etapa);
}
inst.antes('clean1');
const parcial = tracePaginaV6({ pagina: 3, detectadas: 10, aposMerge: 9,
  lotes: 2, retries: 0, falhas: 0,
  fasesConcluidas: inst.fasesConcluidas(),
  ultimoEstagio: inst.ultimoEstagio(),
  checkpointConcluido: false, eventos: inst.eventos() });
assert.deepEqual(parcial.etapas,
  ['detect','merge','plan','translate','retry','freeze']);
assert.equal(parcial.ultimoEstagio, 'clean1');
assert.equal(parcial.checkpointConcluido, false);
assert.equal(parcial.pronto, false);
for (const futura of ['clean1','reconstruct1','letter1','QC1','checkpoint'])
  assert(!parcial.etapas.includes(futura), futura + ' nao concluiu');

// QC concluido sem checkpoint tambem nao e pronto.
inst.depois('clean1');
for (const etapa of ['reconstruct1','letter1','QC1']) {
  inst.antes(etapa); inst.depois(etapa);
}
const semCheckpoint = tracePaginaV6({ pagina: 3, falhas: 0,
  fasesConcluidas: inst.fasesConcluidas(),
  ultimoEstagio: inst.ultimoEstagio(),
  checkpointConcluido: false, eventos: inst.eventos() });
assert.equal(semCheckpoint.pronto, false);
assert(!semCheckpoint.etapas.includes('checkpoint'));

// Verde completo: todas antes/depois + checkpoint gravado + 0 falhas.
inst.antes('checkpoint'); inst.depois('checkpoint');
const completo = tracePaginaV6({ pagina: 3, falhas: 0,
  fasesConcluidas: inst.fasesConcluidas(),
  ultimoEstagio: inst.ultimoEstagio(),
  checkpointConcluido: true, eventos: inst.eventos() });
assert.deepEqual(completo.etapas, ETAPAS_V6);
assert.equal(completo.ultimoEstagio, 'checkpoint');
assert.equal(completo.checkpointConcluido, true);
assert.equal(completo.pronto, true);
// Eventos antes/depois de cada estagio, com pagina/runId.
for (const etapa of ETAPAS_V6) {
  assert(completo.eventos.some(e => e.estagio === etapa && e.momento === 'antes'), etapa + ' antes');
  assert(completo.eventos.some(e => e.estagio === etapa && e.momento === 'depois'), etapa + ' depois');
}
assert(completo.eventos.every(e => e.pagina === 3 && e.runId === 'teste-orfao'));
// Falha barra pronto mesmo com tudo concluido.
assert.equal(tracePaginaV6({ falhas: 1, fasesConcluidas: ETAPAS_V6,
  checkpointConcluido: true }).pronto, false);
// Sem fases declaradas, nada e inventado.
const vazio = tracePaginaV6({ pagina: 1, falhas: 0 });
assert.deepEqual(vazio.etapas, []); assert.equal(vazio.pronto, false);
assert.equal(vazio.ultimoEstagio, null);

// Producao: V6_TRACE sai depois do checkpoint e nao anuncia 1 fixo.
const manga = fs.readFileSync('assets/manga.js', 'utf8');
assert(!manga.includes('clean=1 reconstruct=1 letter=1 QC=1 checkpoint=1'),
  'V6_TRACE nao pode anunciar futuro como concluido');
assert(manga.includes('criarInstrumentacaoV6'), 'instrumentacao fiada');
assert(manga.indexOf('V6_TRACE pagina=') >
  manga.indexOf('mangaGravarCheckpointDesenho'),
  'trace final depois da tentativa de checkpoint');
console.log('v6-trace-fases-reais-12163 ok');
