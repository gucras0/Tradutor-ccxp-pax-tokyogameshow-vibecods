// Campo 24/12 21:32 v1.2.60: Qwen morto, 356 tentativas contadas,
// 0 aceitos, erro que matou nao nomeado no ZIP, retry individual
// em motor morto e CHECKLIST_P0 pronto=true nas 36 paginas com QC
// barrando. Motor morto nomeia erro, nao ganha retry fantasma e
// checklist barra regiao sem traducao/residuo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarSequenciaMotores } from '../assets/motor-sequencia.js?v=1.2.141';
import { traduzirPaginaEmLote, checklistP0Pagina } from '../assets/manga-page-pipeline.js?v=1.2.141';

test('lote com motor que morre devolve erro nomeado e morto', async () => {
  const seq = criarSequenciaMotores({ descansoMs: 0, motores: [{
    id: 'qwen3-0.6b-gguf', confirmado: true, disponivel: true,
    carregar: async () => {}, descarregar: async () => {},
    cancelar: () => {},
    traduzirLote: async () => { throw new Error('out of memory'); },
    traduzir: async () => 'nunca',
  }]});
  const r = await seq.traduzirLote(['a', 'b']);
  assert.deepEqual(r.textos, ['', '']);
  assert.equal(r.morto, true);
  assert.match(String(r.erro), /out of memory|motor-morto/);
  assert.ok(seq.estado().fallbacks.length >= 1, 'fallback nomeado no estado');
  const r2 = await seq.traduzirLote(['c']);
  assert.equal(r2.morto, true);
  assert.match(String(r2.erro), /morto/);
});

test('pipeline nao faz retry individual em motor morto', async () => {
  let retries = 0;
  const regioes = [{ text: 'x', type: 'fala', id_regiao: 'p1-r1' },
    { text: 'y', type: 'fala', id_regiao: 'p1-r2' }];
  const r = await traduzirPaginaEmLote(regioes, {
    traduzirLote: async () => ({ textos: ['', ''], motorId: null,
      morto: true, erro: 'motor-morto:out of memory' }),
    traduzirUm: async () => { retries++; return { texto: 'oi' }; },
    validar: () => true,
  });
  assert.equal(retries, 0);
  assert.equal(r.stats.retriesIndividuais, 0);
  assert.equal(r.stats.motorMorto, true);
  assert.match(String(r.stats.erroMotor), /motor-morto/);
  assert.deepEqual(r.items.map(i => i.text), ['', '']);
});

test('checklist barra sem traducao e residuo, nunca pronto mentiroso', () => {
  const c = checklistP0Pagina([
    { id_regiao: 'p25-r1', destino: 'nota', translation: 'fonte',
      text: 'fonte', untranslated: true },
    { id_regiao: 'p1-r1', destino: 'balao', translation: 'oi',
      text: 'x', residuo: true },
  ], { glossarioCheckpoint: true, painelSpreadRtl: true });
  assert.equal(c.pronto, false);
  assert.ok(c.motivos.some(m => m.includes('sem-traducao')));
  assert.ok(c.motivos.some(m => m.includes('residuo')));
});
