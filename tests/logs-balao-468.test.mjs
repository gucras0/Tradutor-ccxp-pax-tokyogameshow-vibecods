// v468: Gustavo pediu logs separados por balao (22/12 09:54) apos
// consolidado externo: sem log por balao nao da para saber ramo,
// bbox, fonte, clip nem flag de QC de cada balao. Ancora e camada
// diplomatica existiam soltas; fonte/clip/render nao eram
// registrados no desenho e nao havia arquivo separado por balao.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { logsPorBalao, logsPorBalaoJsonl, summarizeMangaAudit }
  from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const baloes = [
  { page: 1, localIndex: 1, type: 'fala', text: 'なんて',
    translation: 'Que expressão!', source: 'visao-ia', confidence: 95,
    bbox: { x0: 363, y0: 83, x1: 473, y1: 207 },
    detectorBox: { x0: 363, y0: 51, x1: 552, y1: 264 },
    redraw: 'paint', redrawReason: 'balao-limpo',
    coverRects: [{ x: 355, y: 75, width: 190, height: 140 }],
    residuoAposLimpeza: { ok: true, tinta: 10 }, residuoCoberto: true,
    renderLog: { estado: 'pintado', fonteTamanho: 18,
      linhas: ['Que', 'expressão!'], quebras: 1,
      caixa: { x: 360, y: 80, width: 180, height: 120 },
      textoRect: { x: 380, y: 100, width: 140, height: 60 },
      clipRect: { x: 360, y: 80, width: 180, height: 120 },
      overflow: false } },
  { page: 1, localIndex: 2, type: 'legenda', text: '巻九十九',
    translation: '', untranslated: true,
    untranslatedReason: 'eco-ia', redraw: 'note',
    redrawReason: 'tipografia-nao-coube',
    paintRejectReason: 'tipografia-nao-coube',
    bbox: { x0: 10, y0: 10, x1: 110, y1: 60 } },
];
t('um registro separado por balao com ramo/fonte/clip/QC', () => {
  const logs = logsPorBalao(baloes,
    { versao: '1.1.468', targetLanguage: 'portugues' });
  assert.equal(logs.total, 2);
  assert.equal(logs.versao, '1.1.468');
  const [a, b] = logs.registros;
  assert.equal(a.id, 'pagina-001-balao-001');
  assert.equal(a.render.fonteTamanho, 18);
  assert.deepEqual(a.render.linhas, ['Que', 'expressão!']);
  assert.equal(a.render.clipRect.width, 180);
  assert.equal(a.detectorBox.x1, 552);
  assert.equal(a.cobertura.coverRects.length, 1);
  assert.equal(a.estadoFinal, 'pintado');
  assert.equal(b.id, 'pagina-001-balao-002');
  assert.ok(b.qc.marcas.includes('sem-traducao'));
  assert.ok(b.qc.marcas.includes('em-nota'));
  assert.equal(b.motivoRejeicaoPintura, 'tipografia-nao-coube');
  // sem render medido: nomeado nao-medido, nunca inventado
  assert.equal(b.render.estado, 'nao-medido');
  assert.equal(logs.comProblema, 1);
});
t('jsonl: uma linha separada por balao, parseavel', () => {
  const texto = logsPorBalaoJsonl(logsPorBalao(baloes, {}));
  const linhas = texto.trim().split('\n');
  assert.equal(linhas.length, 2);
  assert.equal(JSON.parse(linhas[0]).id, 'pagina-001-balao-001');
  assert.equal(JSON.parse(linhas[1]).estadoFinal, 'sem-traducao');
});
t('auditoria carrega logsPorBalao', () => {
  const audit = summarizeMangaAudit({ stats: { pages: 1 },
    pageBubbles: [baloes], targetLanguage: 'portugues' });
  assert.equal(audit.metricas.logsPorBalao.total, 2);
  assert.equal(
    audit.metricas.logsPorBalao.registros[0].render.fonteTamanho, 18);
});
t('desenho registra renderLog e saida gera logs-por-balao.jsonl', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(manga.includes('bubble.renderLog'),
    'drawBubble registra fonte/linhas/clip');
  const basico = readFileSync('assets/basico.js', 'utf8');
  assert.ok(basico.includes('logs-por-balao.jsonl'),
    'arquivo separado na saida');
});
console.log(`logs-balao-468 ${ok}/${ok}`);
