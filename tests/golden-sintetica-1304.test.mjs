// Golden sintetica completa local: posicao conhecida, sem amostra real.
// Nao prova pagina real nem campo; prova contrato/metricas/classes.
import test from 'node:test'; import assert from 'node:assert/strict';
import { metricasPaginaProvada, auditarClassesPagina } from '../assets/vlm-layout.js';
test('golden sintetica 5 fala + 5 onomatopeia provada local', () => {
  const regioes = [];
  for (let i = 0; i < 5; i++) regioes.push({ id_regiao: 'fala-' + (i + 1), tipo: 'fala', destino: 'interior-balao', residuoJapones: 0 });
  for (let i = 0; i < 5; i++) regioes.push({ id_regiao: 'sfx-' + (i + 1), tipo: 'onomatopeia', destino: 'legenda-rodape', politica: 'desenhada-legenda-rodape', numeroLegenda: i + 1, residuoJapones: 0 });
  const paresCentro = regioes.map((r, i) => { const x = 100 + (i % 5) * 200, y = 100 + Math.floor(i / 5) * 300;
    return { esperada: { x0: x, y0: y, x1: x + 120, y1: y + 80 }, recebida: { x0: x + 2, y0: y + 1, x1: x + 122, y1: y + 81 } }; });
  const m = metricasPaginaProvada({ categorias: { fala: { esperados: 5, detectados: 5, traduzidos: 5 },
    onomatopeia: { esperados: 5, detectados: 5, traduzidos: 5 } }, paresCentro,
    paginaOriginal: { largura: 1200, altura: 800 }, coberturaLetra: { cobertos: 1000, total: 1000 },
    contornoDiff: 0, regioes, logCompleto: true });
  assert.equal(m.estado, 'provada'); assert.equal(m.ok, true);
  assert.ok(m.metricas.erroCentro.medioPx <= 12 && m.metricas.erroCentro.maximoPx <= 20);
  const c = auditarClassesPagina(regioes);
  assert.equal(c.ok, true); assert.deepEqual(c.contagem, { fala: 5, onomatopeia: 5 });
});
