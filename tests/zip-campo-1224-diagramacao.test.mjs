import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarSequenciaMotores, limparSaidaLocal } from '../assets/motor-sequencia.js';
import { mangaMergeShortFragments, placeMangaNote, cleanMangaLetteringRegions } from '../assets/manga.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Campo v1.2.23 ZIP 08:15: balao 2 virou "/ no_think" (vazamento do
// prompt Qwen) e foi aceito como traducao; visao tinha traducao boa.
assert.equal(limparSaidaLocal('/ no_think'), '');
assert.equal(limparSaidaLocal('<think>pensando</think>I mean...'), 'I mean...');
assert.equal(limparSaidaLocal('So that is the plan?'), 'So that is the plan?');
const seq = criarSequenciaMotores({ descansoMs: 0, motores: [
  { id: 'qwen3-0.6b-gguf', runtime: 'wllama-gguf', confirmado: true,
    carregar: async () => {}, descarregar: async () => {},
    traduzir: async () => '/ no_think' }] });
const r = await seq.traduzir('つまり…');
assert.equal(r.texto, '', 'no_think nao e traducao: fallback visao fica');
assert.equal(r.tentativas[0].motivo, 'saida-invalida-ou-residuo');

// Diagramação: baloes 3 e 4 eram o MESMO balao partido pela visao
// (IoU 0,81): um pintou, outro virou nota e o japones ficou vivo
// na metade direita. Fragmento sobreposto funde antes de traduzir.
const fundidos = mangaMergeShortFragments([
  { page: 1, type: 'fala', text: '魔関署の大多数は既に父上に抱き込まれていて……',
    translation: 'The majority have already been co-opted...', vision: true,
    bbox: { x0: 439, y0: 583, x1: 600, y1: 786 },
    lineBoxes: [{ x0: 439, y0: 583, x1: 600, y1: 786 }] },
  { page: 1, type: 'fala', text: '強制送還当日に私とアザゼル局長の動きを封じた上で',
    translation: 'On the day of the forced repatriation,', vision: true,
    bbox: { x0: 431, y0: 579, x1: 583, y1: 793 },
    lineBoxes: [{ x0: 431, y0: 579, x1: 583, y1: 793 }] },
  { page: 1, type: 'fala', text: 'そういう計画なんだな?', vision: true,
    bbox: { x0: 31, y0: 833, x1: 284, y1: 1168 } },
]);
assert.equal(fundidos.length, 2, 'fragmentos do mesmo balao fundem');
assert.match(fundidos[0].text, /魔関署.*強制送還/s);
assert.match(fundidos[0].translation, /majority.*forced repatriation/s);
assert.equal(fundidos[0].bbox.x0, 431); assert.equal(fundidos[0].bbox.x1, 600);

// Diagramação: nota do balao 8 (faixa de baixo) fugiu para o meio
// da pagina sobre a arte. Nota longe do original nao e diagramação:
// sem lugar livre perto, fica no lugar do original (centro da caixa).
const faixa = { x0: 377, y0: 1100, x1: 824, y1: 1143 };
const obstaculos = [
  { x: 377, y: 1100, width: 447, height: 43 },
  { x: 0, y: 800, width: 840, height: 290 },
  { x: 0, y: 0, width: 840, height: 560 },
];
const nota = placeMangaNote(faixa, 420, 90, 840, 1200, obstaculos, 0);
const distNota = Math.hypot(nota.x + 210 - 600, nota.y + 45 - 1121);
assert.ok(distNota < 220, 'nota perto do original, dist=' + Math.round(distNota));

// Auditoria/relatorio nomeiam o motor real (campo: Qwen, nao Smol;
// local chamou 8 baloes mas auditoria dizia nao usado).
const manga = read('assets/manga.js');
assert.doesNotMatch(manga, /Motores locais em sequencia \(Smol primeiro/);
assert.match(manga, /localAceitos/);
const modelo = read('assets/modelo-local.js');
assert.match(modelo, /localManga/);
// Prova em pixel: pagina sintetica com tinta japonesa nas duas
// metades do balao fundido; limpeza apaga a tinta dentro e nao
// altera pixel fora da mascara (arte intacta).
{
  const W = 840, H = 1200, data = new Uint8ClampedArray(W * H * 4).fill(255);
  const tinta = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0; } };
  tinta(540, 600, 580, 760); tinta(450, 600, 490, 760); tinta(100, 100, 120, 120);
  const rects = fundidos[0].lineBoxes.map(b => ({ x: b.x0, y: b.y0,
    width: b.x1 - b.x0, height: b.y1 - b.y0 }));
  const limpo = cleanMangaLetteringRegions(data, W, H, rects, fundidos[0].bbox);
  assert.ok(limpo, 'limpeza executou');
  let sobrou = 0;
  for (let y = 600; y < 760; y++) for (let x = 440; x < 600; x++) {
    const lx = x - limpo.x, ly = y - limpo.y;
    if (lx < 0 || ly < 0 || lx >= limpo.width || ly >= limpo.height) continue;
    if (limpo.data[(ly * limpo.width + lx) * 4] < 80) sobrou++;
  }
  assert.ok(sobrou < 800, 'tinta japonesa apagada nas duas metades, sobrou=' + sobrou);
  assert.equal(limpo.reconstrucao.medicao.foraMascaraAlterados, 0,
    'fora da mascara nenhum pixel alterado');
}
console.log('zip-campo-1224-diagramacao ok');
