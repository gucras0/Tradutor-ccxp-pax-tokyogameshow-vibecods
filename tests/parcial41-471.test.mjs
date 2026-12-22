// Parcial41 campo v469: 3 paginas, 23 baloes, 23 traduzidos,
// 0 sem traducao, Gemini trabalhou, Pronto barrado (4 residuo,
// notas, 1 fraca, 1 fragmento). logs jsonl barrado no gate v469
// (corrigido v470 local). Aprendizado: contabilidade nao e pagina
// limpa; detectorBox 1/23 sem motivo null; versao log nao-nomeada;
// hifen composto partido perdia hifen. Fixture sintetica.
import assert from 'node:assert/strict';
import { limparProlongamento, mangaDetectorBoxDecision, logsPorBalao }
  from '../assets/manga-hibrido.js';
import { summarizeMangaAudit } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
t('hifen composto partido mantem hifen', () => {
  assert.equal(limparProlongamento('guarda-\nchuva'), 'guarda-chuva');
  assert.equal(limparProlongamento('bem-\nvindo'), 'bem-vindo');
  assert.equal(limparProlongamento('beija-\nflor'), 'beija-flor');
  assert.equal(limparProlongamento('segunda-\nfeira'), 'segunda-feira');
  assert.equal(limparProlongamento('Palavra-\n-chave'), 'Palavra-chave');
});
t('silaba quebrada junta sem hifen', () => {
  assert.equal(limparProlongamento('informa-\nção'), 'informação');
});
t('detector null nomeia motivo', () => {
  const d = mangaDetectorBoxDecision([], { type: 'fala',
    bbox: { x0: 100, y0: 100, x1: 300, y1: 300 } });
  assert.equal(d.box, null);
  assert.equal(d.motivo, 'sem-candidato-forte');
  const r = mangaDetectorBoxDecision([], { type: 'fala', refinedBox: true,
    bbox: { x0: 100, y0: 100, x1: 300, y1: 300 } });
  assert.equal(r.motivo, 'interior-refinado-sem-detector');
});
t('log por balao carrega versao e motivo detector', () => {
  const logs = logsPorBalao([{ page: 1, localIndex: 1, type: 'fala',
    text: 'x', translation: 'y', redraw: 'paint',
    detectorNullMotivo: 'sem-candidato-forte' }], { versao: '1.1.471' });
  assert.equal(logs.versao, '1.1.471');
  assert.equal(logs.registros[0].detectorNullMotivo, 'sem-candidato-forte');
});
t('auditoria passa versao ao log por balao', () => {
  const audit = summarizeMangaAudit({ versao: '1.1.471',
    stats: {}, pageBubbles: [[{ page: 1, localIndex: 1, type: 'fala',
      text: 'x', translation: 'y', redraw: 'paint' }]] });
  assert.equal(audit.metricas.logsPorBalao.versao, '1.1.471');
});
console.log(`parcial41-471 ${ok}/${ok}`);
