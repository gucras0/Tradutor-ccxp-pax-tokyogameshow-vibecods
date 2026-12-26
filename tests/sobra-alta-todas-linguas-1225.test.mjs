// SPDX-License-Identifier: AGPL-3.0-only
// v1.2.31: sobra alta/diagramacao em TODAS as linguas, nao so PT/JA.
// Sintetico local (nunca campo quente): escrita sem espaco quebra
// entre segmentos/grafemas no lugar exato; palavra com espaco nunca
// parte; remedida da sobra mede a area apagada, nao a caixa expandida.
import assert from 'node:assert/strict';
import { layoutBubble } from '../assets/layout.js';
import { layoutMangaShapeText, layoutMangaLegendText,
  cleanMangaLetteringRegions, mangaJapaneseCoverRects,
  mangaResiduoAposLimpeza, mangaSobraDecisao, mangaRemedidaSobra }
  from '../assets/manga.js';
import { caixaDoTexto } from '../assets/manga-reconstrucao-textura.js';

const measure = (t, s) => [...t].reduce((a, c) =>
  a + s * (/[\u3040-\u9fff\uac00-\ud7af]/.test(c) ? 1
    : /[\u0e00-\u0e7f]/.test(c) ? 0.45 : 0.55), 0);
const semEspaco = {
  zh: '我们现在必须离开这个地方在他们回来之前赶快走吧',
  ja: '私たちは彼らが戻ってくる前に今すぐここを離れなければなりません',
  th: 'เราต้องออกจากที่นี่ตอนนี้ก่อนที่พวกเขาจะกลับมาที่นี่อีกครั้ง',
  ko: '우리는그들이돌아오기전에지금당장이곳을떠나야합니다',
};
for (const [lang, text] of Object.entries(semEspaco)) {
  const box = { x: 0, y: 0, width: 110, height: 300 };
  const l = layoutBubble(text, box, measure);
  assert.equal(l.fits, true, `${lang} sem espaco cabe no balao alto`);
  assert.ok(l.lines.length > 1, `${lang} quebrou em linhas`);
  assert.equal(l.lines.join(''), text, `${lang} texto inteiro, sem perder grafema`);
  for (const line of l.lines)
    assert.ok(measure(line, l.size) <= 110 - 2 * Math.max(6, 110 * 0.08) + 1,
      `${lang} linha dentro da largura: ${line}`);
  const shape = layoutMangaShapeText(text, box, measure);
  assert.equal(shape.fits, true, `${lang} forma cabe`);
  for (const line of shape.lines)
    assert.ok(measure(line, shape.size) <= box.width,
      `${lang} forma sem vazar do balao: ${line}`);
  assert.equal(shape.lines.join(''), text, `${lang} forma texto inteiro`);
  const legenda = layoutMangaLegendText(text,
    { x: 0, y: 0, width: 220, height: 90 }, measure);
  assert.equal(legenda.fits, true, `${lang} legenda cabe`);
  assert.equal(legenda.lines.join(''), text, `${lang} legenda inteira`);
}
// Com espaco (RTL, cirilico, devanagari, guarani, latino): cabe ou
// fits=false nomeado; palavra nunca partida nem hifenizada.
const comEspaco = {
  ar: 'نحن بحاجة إلى مغادرة هذا المكان الآن قبل أن يعودوا إلى هنا',
  he: 'אנחנו צריכים לעזוב את המקום הזה עכשיו לפני שהם חוזרים לכאן',
  ru: 'Нам нужно уйти отсюда прямо сейчас прежде чем они вернутся сюда',
  hi: 'हमें उनके वापस आने से पहले अभी इस जगह को छोड़ना होगा',
  gn: 'Ore roikotevẽ roho koʻágui koʻápe haʻe kuéra ou jey mboyve',
  pt: 'Nós precisamos sair daqui agora mesmo antes que eles voltem',
  de: 'Wir müssen diesen Ort jetzt sofort verlassen bevor sie zurückkommen',
};
for (const [lang, text] of Object.entries(comEspaco)) {
  const l = layoutBubble(text, { x: 0, y: 0, width: 140, height: 300 }, measure);
  assert.equal(l.fits, true, `${lang} com espaco cabe`);
  assert.equal(l.lines.join(' '), text, `${lang} palavras inteiras`);
  assert.ok(!l.lines.some(x => x.endsWith('-')), `${lang} sem hifen`);
}
const impossivel = layoutBubble('Donaudampfschifffahrtsgesellschaft',
  { x: 0, y: 0, width: 70, height: 200 }, measure);
assert.equal(impossivel.fits, false, 'palavra longa com espaco nao parte: nota nomeada');

// Sobra alta sintetica: glifos dentro da linha apagados; arte densa
// fora da linha mas dentro da caixa expandida NAO e apagada e nao
// pode mandar a fala p/ nota (remedida antiga media caixa inteira).
const W = 400, H = 400;
const img = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) img.set([250, 250, 250, 255], p * 4);
const preto = (x0, y0, x1, y1) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
    img.set([10, 10, 10, 255], (y * W + x) * 4);
};
preto(100, 80, 300, 84); preto(100, 316, 300, 320);
preto(100, 80, 104, 320); preto(296, 80, 300, 320); // contorno
for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++)
  preto(180 + c * 20, 130 + r * 30, 192 + c * 20, 150 + r * 30); // glifos
for (let i = 0; i < 10; i++) preto(110, 95 + i * 22, 165, 105 + i * 22); // arte
const original = new Uint8ClampedArray(img);
const bubble = { type: 'fala', text: 'なんてことだ',
  bbox: { x0: 100, y0: 80, x1: 300, y1: 320 },
  bboxOriginal: { x0: 160, y0: 110, x1: 240, y1: 290 },
  lineBoxes: [{ x0: 170, y0: 120, x1: 230, y1: 280 }] };
const cleanRects = [{ x: 100, y: 80, width: 200, height: 240 }];
const region = cleanMangaLetteringRegions(img, W, H, cleanRects,
  bubble.bboxOriginal);
assert.ok(region, 'regiao limpa');
const cover = mangaJapaneseCoverRects(bubble, cleanRects);
const caixa = caixaDoTexto(bubble.bboxOriginal);
const rectsCaixa = cleanRects.map(r => {
  const x0 = Math.max(r.x, caixa.x0), y0 = Math.max(r.y, caixa.y0);
  const x1 = Math.min(r.x + r.width, caixa.x1);
  const y1 = Math.min(r.y + r.height, caixa.y1);
  return { x: x0 - region.x, y: y0 - region.y, width: x1 - x0, height: y1 - y0 };
});
const verifCaixa = mangaResiduoAposLimpeza(region.data, region.width,
  region.height, rectsCaixa, []);
assert.ok(verifCaixa.tinta / verifCaixa.total > 0.08,
  'caixa expandida tem arte >8% (causa antiga da nota)');
const remedida = mangaRemedidaSobra(region, cover, []);
assert.equal(remedida.tinta, 0, 'area apagada sem tinta viva');
assert.equal(mangaSobraDecisao(verifCaixa, remedida).acao, 'pintar',
  'sobra alta da arte fora da linha nao manda p/ nota: pinta no lugar');
// Pixel: arte e contorno intactos, glifo apagado, fora da mascara 0.
let foraMascaraAlterados = 0;
for (let y = 0; y < region.height; y++) for (let x = 0; x < region.width; x++) {
  const gx = region.x + x, gy = region.y + y;
  const dentroCover = cover.some(r => gx >= r.x && gx < r.x + r.width &&
    gy >= r.y && gy < r.y + r.height);
  const a = (gy * W + gx) * 4, b = (y * region.width + x) * 4;
  if (!dentroCover && original[a] !== region.data[b]) foraMascaraAlterados++;
}
assert.equal(foraMascaraAlterados, 0, 'foraMascaraAlterados=0, sem caixa branca');
assert.equal(region.data[((100 - region.y) * region.width + (120 - region.x)) * 4],
  10, 'arte fora da linha continua desenhada');
assert.ok(region.data[((140 - region.y) * region.width + (185 - region.x)) * 4] > 200,
  'glifo original apagado, sem original vivo');
console.log('sobra-alta-todas-linguas-1225 ok');

// Resposta externa 2: merge IoU nao pode trocar a caixa do letreiro
// original pela caixa do balao (mascara apaga arte/caixa branca), e
// nota de caixa alta nao nasce no centro alto sobre o rosto.
import { mangaMergeShortFragments, placeMangaNote } from '../assets/manga.js';
import { readFileSync } from 'node:fs';
const fundido = mangaMergeShortFragments([
  { page: 1, type: 'legenda', text: '下の説明文です',
    translation: 'Legenda de baixo',
    bbox: { x0: 100, y0: 900, x1: 500, y1: 1100 },
    bboxOriginal: { x0: 150, y0: 980, x1: 450, y1: 1040 } },
  { page: 1, type: 'legenda', text: '続きです',
    translation: 'continua aqui',
    bbox: { x0: 110, y0: 910, x1: 510, y1: 1110 },
    bboxOriginal: { x0: 160, y0: 1045, x1: 440, y1: 1090 } },
]);
assert.equal(fundido.length, 1, 'fragmentos IoU fundem');
assert.deepEqual(fundido[0].bboxOriginal,
  { x0: 150, y0: 980, x1: 450, y1: 1090 },
  'bboxOriginal = uniao do letreiro, nao do balao');
assert.ok(fundido[0].lineBoxes.every(b => b.y0 >= 980),
  'lineBoxes do letreiro, nao caixa inteira do balao');
const notaAlta = placeMangaNote({ x0: 300, y0: 200, x1: 500, y1: 1150 },
  300, 80, 840, 1200, [], 0);
assert.ok(notaAlta.y > 900,
  `nota de caixa alta fica embaixo/perto da legenda, nao no centro alto: y=${notaAlta.y}`);
const fonte = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(/origem:\s*bubble\.bboxOriginal/.test(fonte) &&
  /mascara:\s*bubble\.coverRects/.test(fonte) &&
  /caixaAlvo:\s*chosen\.box/.test(fonte),
  'log por regiao: bbox origem, mascara e caixa-alvo do desenho');
console.log('externa2-merge-nota-log ok');

// Log por regiao: local completo, ticket so len+sha256_prefix.
import { mangaLogRegiao, mangaLogRegiaoTicket } from '../assets/manga.js';
const regiao = { page: 2, type: 'legenda', text: '秘密の本文です',
  translation: 'texto secreto traduzido', confidence: 87,
  bbox: { x0: 100, y0: 900, x1: 500, y1: 1100 },
  bboxOriginal: { x0: 150, y0: 980, x1: 450, y1: 1040 },
  fragmentosFundidos: 2,
  fragmentosLog: [{ bbox: { x0: 100, y0: 900, x1: 500, y1: 1100 },
    iou: 0.81, texto: '秘密の本文です' }],
  coverRects: [{ x: 148, y: 978, width: 304, height: 64 }],
  japaneseCovered: true, transparentPaint: false,
  residuoAposLimpeza: { ok: true, tinta: 0, total: 1000, limiar: 60,
    estado: 'sem-residuo-pixel' },
  sobraDecisao: { acao: 'pintar', fracAntes: 0.2, fracDepois: 0 },
  saidaLocalLog: { bruto: '/ no_think', pos: '',
    caminho: 'fallback-visao' },
  renderLog: { estado: 'pintado', caixaAlvo: { x: 150, y: 980, width: 300, height: 60 },
    textoRect: { x: 170, y: 990, width: 260, height: 40 },
    overflow: false, transparente: false } };
const logLocal = mangaLogRegiao(regiao,
  { indice: 3, pageWidth: 840, pageHeight: 1200,
    idiomaOrigem: 'ja', idiomaDestino: 'pt' });
assert.equal(logLocal.id_regiao, 'p2-r3');
assert.equal(logLocal.origem.texto_origem, '秘密の本文です', 'local completo');
assert.equal(logLocal.saida_local.no_think_tipo, 'barra-espaco');
assert.equal(logLocal.mascara.cobre_origem, true);
assert.equal(logLocal.destino.tipo, 'balao');
assert.equal(logLocal.qc.residuo_origem_criterio, 'tinta<=max(24,0.5% area apagada)');
const logTicket = mangaLogRegiaoTicket(logLocal);
const ticketTexto = JSON.stringify(logTicket);
assert.ok(!ticketTexto.includes('秘密') && !ticketTexto.includes('secreto'),
  'ticket sem texto restrito');
assert.equal(logTicket.origem.texto_origem_len, 7);
assert.match(logTicket.origem.texto_origem_sha256_prefix, /^[a-f0-9]{12}$/);
assert.equal(logTicket.saida_local.bruto_len, 10);
assert.match(logTicket.saida_local.bruto_sha256_prefix, /^[a-f0-9]{12}$/);
assert.equal(logTicket.fragmentos[0].iou, 0.81);
assert.ok(logTicket.origem.bbox_relativa.x0 < 1, 'bbox relativa');
console.log('log-regiao-ticket-sanitizado ok');
