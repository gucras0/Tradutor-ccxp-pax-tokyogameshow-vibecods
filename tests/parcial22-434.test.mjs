// Parcial22 v433 + estacao/SHA v434. Campo NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decidirHashHy, decidirModeloResidente,
  marcadorHyConferido, orcamentoEstacaoMB,
  logOrigemTempoMarcador, criarMutexModelo, escolherModeloEstacao,
  erroNomeadoUiViva } from '../assets/estacao.js';
import { planMangaRedraw, mangaVerticalMarginLayout,
  mangaCleanRectsSemPintura, mangaPlaceholderRejeitado,
  mangaRenderedTextQC, layoutMangaShapeText, mangaFloodFillInterior,
  mangaDiffForaMascara, mangaVerificacaoRecorte2Passes,
  mangaSegmentarFaixaLateral, mangaPlaceholderPlano,
  mangaPreFiltroArteFraca, mangaEntregaManifest,
  planSegundaLeituraRegioes } from '../assets/manga.js';

let ok = 0; const t = (nome, fn) => { fn(); ok++; console.log('ok', nome); };
const pinos = { q4Bytes: 1348432160, q4Sha256: 'pin', revision: 'rev' };
const arquivo = { name: 'hy-mt3-1.8b-q4_k_m.gguf',
  size: pinos.q4Bytes, lastModified: 123 };
const marcador = marcadorHyConferido(arquivo, pinos);

t('v453 marcador sem manifesto nao pula cego: confere inteiro', () =>
  assert.equal(decidirHashHy({ arquivo, marcador, pinos }),
    'conferir-hash-e-gravar-marcador'));
t('sem marcador confere e grava', () =>
  assert.equal(decidirHashHy({ arquivo, marcador: null, pinos }),
    'conferir-hash-e-gravar-marcador'));
t('v453 data divergiu sem manifesto reconfere inteiro', () =>
  assert.equal(decidirHashHy({ arquivo: { ...arquivo, lastModified: 124 },
    marcador, pinos }), 'conferir-hash-e-gravar-marcador'));
t('bytes divergiu nao reusa', () =>
  assert.equal(decidirHashHy({ arquivo: { ...arquivo, size: 1 },
    marcador, pinos }), 'baixar-ou-conferir'));
t('aba/pagina/fim-de-pagina mantem residente', () => {
  for (const evento of ['trocar-aba', 'trocar-pagina', 'fim-de-pagina'])
    assert.equal(decidirModeloResidente({ evento, modeloAtual: 'hy',
      modeloPedido: 'hy' }), 'manter-residente');
});
t('parar descarrega, trocar modelo descarrega anterior', () => {
  assert.equal(decidirModeloResidente({ evento: 'parar',
    modeloAtual: 'hy' }), 'descarregar');
  assert.equal(decidirModeloResidente({ evento: 'pedir-modelo',
    modeloAtual: 'smol', modeloPedido: 'hy' }),
    'descarregar-anterior-e-carregar-pedido');
});
t('orcamento 4GB teto 1800', () =>
  assert.equal(orcamentoEstacaoMB(4), 1800));
t('worker grava/le marcador, sem visibilitychange descarregando', () => {
  const w = readFileSync(new URL('../assets/hy-mt3-worker.js',
    import.meta.url), 'utf8');
  assert.match(w, /conferido\.json/);
  assert.match(w, /ja-baixado-e-conferido/);
  assert.match(w, /gravarMarcador/);
  assert.doesNotMatch(w, /visibilitychange/);
});
t('balao8 legenda vertical pinta lugar exato', () => {
  const bubble = { type: 'legenda', vision: true,
    text: '月\n日\n14\n日\n発売', translation: 'Lançamento\nno dia\n14',
    bbox: { x0: 23.58, y0: 529.268, x1: 91.962, y1: 786.144 },
    lineBoxes: [{ x0: 23.58, y0: 529.268, x1: 91.962, y1: 786.144 }] };
  const plan = planMangaRedraw(bubble,
    { pageWidth: 1179, pageHeight: 1724 });
  assert.equal(plan.action, 'paint');
  assert.equal(plan.verticalMargin, true);
  // faixa lateral inteira: mascara=faixa, caixa=faixa, x na borda
  assert.equal(plan.box.x, 0);
  assert.ok(plan.box.width >= 120);
  assert.deepEqual(plan.maskRects[0], plan.box);
  const layout = mangaVerticalMarginLayout(bubble.translation,
    plan.box, (s, size) => s.length * size * 0.55);
  assert.equal(layout.fits, true);
  assert.equal(layout.hifen, false);
  assert.equal(layout.rotacao, 0);
  assert.equal(layout.horizontal, true);
  assert.ok(layout.lines.every(l => !l.endsWith('-')));
});
t('limpeza recorta pintura vizinha sem apagar', () => {
  const mask = [{ x: 1.58, y: 499.268, width: 112.382, height: 366.876 }];
  const placed = [{ x: 60, y: 839, width: 54, height: 388 }];
  const clean = mangaCleanRectsSemPintura(mask, placed);
  assert.ok(clean.length >= 1);
  for (const r of clean)
    assert.ok(!(r.x < 114 && r.x + r.width > 60 &&
      r.y < 1227 && r.y + r.height > 839), 'limpeza sobre pintura');
  assert.ok(clean.some(r => r.y < 700), 'limpeza do balao8 sumiu');
});
t('grupo segunda leitura guarda itens p/ retry solo', () => {
  const plano = planSegundaLeituraRegioes([
    { bbox: { x0: 204, y0: 921, x1: 501, y1: 1206 } },
    { bbox: { x0: 111, y0: 1008, x1: 234, y1: 1263 } },
  ], 1179, 1724, { memoriaGB: 4 });
  assert.equal(plano.length, 1);
  assert.equal(plano[0].regioes, 2);
  assert.equal(plano[0].itens.length, 2);
});

t('placeholder <XX> rejeitado plano e QC', () => {
  assert.equal(mangaPlaceholderRejeitado('preocupado com <XX>'), true);
  assert.equal(mangaPlaceholderRejeitado('XX de Ura'), true);
  assert.equal(mangaPlaceholderRejeitado('Lancamento dia 14'), false);
  const plan = planMangaRedraw({ type: 'legenda', text: '〇〇',
    translation: '<XX>', bbox: { x0: 0, y0: 0, x1: 100, y1: 80 } },
    { pageWidth: 1179, pageHeight: 1724 });
  assert.equal(plan.reason, 'placeholder-rejeitado');
});
t('QC zero CJK hifen placeholder', () => {
  const qc = mangaRenderedTextQC(['し熟睡', 'correspond-', '<XX>']);
  assert.equal(qc.ok, false);
  assert.equal(qc.problemas.length, 3);
  assert.equal(mangaRenderedTextQC(['Lancamento no dia 14']).ok, true);
});
t('balao forma nunca hifeniza palavra', () => {
  const layout = layoutMangaShapeText('correspondencia concentracao',
    { x: 0, y: 0, width: 90, height: 160 },
    (s, size) => s.length * size * 0.55);
  assert.ok(!layout.lines?.some(l => l.endsWith('-')));
});

t('flood fill interior claro cercado, guarda claro', () => {
  const W = 40, H = 40, data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { data[i*4]=data[i*4+1]=data[i*4+2]=0; data[i*4+3]=255; }
  for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) {
    const i = (y * W + x) * 4; data[i]=data[i+1]=data[i+2]=255; }
  const r = mangaFloodFillInterior(data, W, H, { x: 10, y: 10 });
  assert.equal(r.pixels, 100);
  assert.deepEqual(r.bbox, { x0: 5, y0: 5, x1: 15, y1: 15 });
  assert.equal(mangaFloodFillInterior(data, W, H, { x: 0, y: 0 }), null);
});
t('diff fora mascara zero teste', () => {
  const W = 10, H = 10;
  const a = new Uint8ClampedArray(W * H * 4).fill(255);
  const b = new Uint8ClampedArray(a); b[(5 * W + 5) * 4] = 0;
  assert.equal(mangaDiffForaMascara(a, b, W, H,
    [{ x: 4, y: 4, width: 3, height: 3 }]).diffFora, 0);
  assert.equal(mangaDiffForaMascara(a, b, W, H, []).ok, false);
});
t('verificacao recorte 2 passes orcamento fallback parcial', () => {
  assert.equal(mangaVerificacaoRecorte2Passes({ grupos: 2,
    falhasGrupo: 2, orcamentoChamadas: 6 }).estado,
    'verificacao-2-passes-dentro-orcamento');
  const f = mangaVerificacaoRecorte2Passes({ grupos: 4,
    falhasGrupo: 4, orcamentoChamadas: 5 });
  assert.equal(f.estado, 'fallback-parcial-declarado');
  assert.ok(f.restantes > 0);
});
t('segmentar faixa logo rodape nota', () => {
  const mk = (type, y0, y1) => ({ type, bbox: { x0: 0, y0, x1: 60, y1 } });
  assert.equal(mangaSegmentarFaixaLateral(mk('titulo', 0, 100), 1179, 1724), 'logo');
  assert.equal(mangaSegmentarFaixaLateral(mk('legenda', 1600, 1700), 1179, 1724), 'rodape');
  assert.equal(mangaSegmentarFaixaLateral(mk('legenda', 529, 786), 1179, 1724), 'nota-lateral');
});
t('placeholder isola glossario retry teto custo', () => {
  const plano = mangaPlaceholderPlano({ texto: 'ウラの〇〇が気になる',
    traducao: 'preocupado com o <XX> de Ura',
    glossario: [{ original: '〇〇', translation: 'segredo' }] });
  assert.equal(plano.origem, 'glossario:segredo');
  assert.equal(plano.retryCirurgicoTeto, 1);
  assert.ok(plano.custoLog.trechoChars > 0);
  const sem = mangaPlaceholderPlano({ texto: 'x', traducao: '<XX>' });
  assert.equal(sem.origem, 'nao-confirmado');
});

t('sha arquivo alterado recusa, eviction miss nomeado', () => {
  assert.equal(decidirHashHy({ arquivo,
    marcador: { ...marcador, sha256: 'outro' }, pinos }),
    'recusar-arquivo-alterado');
  assert.equal(decidirHashHy({ arquivo: null, marcador, pinos }),
    'eviction-miss-baixar-de-novo');
  assert.match(logOrigemTempoMarcador(marcador), /origem .* tempo /);
  assert.ok(marcador.gravadoEm);
});
t('hifen legitimo fica, quebra proibida', () => {
  assert.equal(mangaRenderedTextQC(['bem-vindo de volta']).ok, true);
  assert.equal(mangaRenderedTextQC(['correspond-']).ok, false);
});
t('faixa angulo0 piso fonte expansao fallback', () => {
  const layout = mangaVerticalMarginLayout('Lancamento no dia 14',
    { x: 0, y: 529, width: 150, height: 257 },
    (s, size) => s.length * size * 0.55);
  assert.equal(layout.angulo, 0);
  assert.equal(layout.pisoFonte, 12);
  assert.ok(layout.size >= 12);
  assert.equal(layout.expansaoInterior, true);
  const nao = mangaVerticalMarginLayout('palavramuitogrande',
    { x: 0, y: 0, width: 60, height: 80 },
    (s, size) => s.length * size * 0.55);
  assert.equal(nao.fits, false);
  assert.equal(nao.fallbackDeclarado, 'nota-declarada');
});

t('mutex um modelo sequencial', async () => {});
{
  const mutex = criarMutexModelo(); const ordem = [];
  await Promise.all([
    mutex.executar('smol', async () => { ordem.push('a1');
      await new Promise(r => setTimeout(r, 5)); ordem.push('a2'); }),
    mutex.executar('hy', async () => { ordem.push('b1'); }),
  ]);
  assert.deepEqual(ordem, ['a1', 'a2', 'b1']); ok++;
  console.log('ok mutex sequencial real');
}
t('smol primeiro hy so dificil confirmado erro UI viva', () => {
  assert.match(escolherModeloEstacao({}).modelo, /smollm2/);
  assert.equal(escolherModeloEstacao({ complexidade: 'dificil' }).erro,
    'hy-requer-confirmacao');
  assert.equal(escolherModeloEstacao({ complexidade: 'dificil',
    confirmacaoHy: true, memoriaGB: 4 }).modelo, 'hy-mt3');
  assert.match(erroNomeadoUiViva(new Error('boom')).texto, /pagina viva/);
});
t('fracas agrupar teto4 pre-filtro arte incompleta nomeada', () => {
  const fracas = Array.from({ length: 8 }, (_, i) => ({
    bbox: { x0: i * 300, y0: 0, x1: i * 300 + 100, y1: 100 },
    shadowReasons: ['forma-irregular'], fill: 0.5 }));
  assert.equal(mangaPreFiltroArteFraca(fracas[0]).arteProvavel, true);
  const plano = planSegundaLeituraRegioes([], 3000, 1000,
    { fracas, memoriaGB: 4 });
  assert.ok(plano.length <= 4);
  const qc = mangaVerificacaoRecorte2Passes({ grupos: plano.length,
    falhasGrupo: 8, orcamentoChamadas: 4 });
  assert.equal(qc.estado, 'fallback-parcial-declarado');
});

t('entrega manifest completas incompletas hash log ZIP honesto', () => {
  const m = mangaEntregaManifest([
    { pagina: 1, completa: true, hash: 'abc', log: 'qc-ok' },
    { pagina: 2, completa: false, log: 'residuo balao8' }]);
  assert.equal(m.completas, 1); assert.equal(m.incompletas, 1);
  assert.equal(m.estado, 'entrega-parcial-honesta');
  assert.equal(m.paginas[1].hash, 'nao-gerado');
});
console.log(`parcial22-434 ${ok}/${ok} — campo NAO PROVADO`);
