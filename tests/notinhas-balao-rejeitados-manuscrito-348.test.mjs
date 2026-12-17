// Campo 22:39 (ZIP v1.1.347): 308/308 balões aceitos traduzidos,
// mas só 158 pintaram e 146 viraram notinha. Causas medidas:
// sobreposição 53, onomatopeia 29, título 25, caixa gigante 21,
// tipografia/fundo 15; visão ainda rejeitou 3 candidatos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildMangaVisionPrompt, validateMangaVisionBubbles,
} from '../assets/vlm-layout.js';
import {
  fitMangaPaintBox, planMangaRedraw, summarizeMangaAudit,
} from '../assets/manga.js';

const W = 1350, H = 1920;
const plan = b => planMangaRedraw(b, {
  pageWidth: W, pageHeight: H, targetLanguage: 'português brasileiro' });

// Manuscrito/storyboard é texto para pintar no lugar, não notinha;
// título pequeno de placa também pinta quando a caixa é plausível
// (o fundo variado continua barrado no desenho). Onomatopeia saiu
// daqui na v1.1.349: asterisco junto do som + rodapé da página.
for (const type of ['manuscrito', 'titulo']) {
  const p = plan({ text: '手書きのメモ', translation: 'Anotação à mão',
    type, vision: true, confidence: 72,
    bbox: { x0: 500, y0: 300, x1: 760, y1: 520 },
    lineBoxes: [{ x0: 560, y0: 320, x1: 700, y1: 500 }] });
  assert.equal(p.action, 'paint', `${type} plausível pinta no balão`);
}
// Título/onomatopeia grandes continuam preservando a arte.
for (const type of ['titulo', 'onomatopeia']) {
  const p = plan({ text: '大きな字', translation: 'Letra grande',
    type, vision: true, confidence: 90,
    bbox: { x0: 100, y0: 200, x1: 900, y1: 900 },
    lineBoxes: [{ x0: 100, y0: 200, x1: 900, y1: 900 }] });
  assert.equal(p.action, 'note', `${type} grande preserva a arte`);
}
// Campo 00:01 v1.1.352 superou esta régua: legenda de 18,5% da
// página pintou faixa gigante sobre painéis e cortou texto. Acima
// do teto duro vira nota com arte intacta (353).
const giantCaption = plan({ text: '長い説明文です', translation: 'Uma explicação longa da cena.',
  type: 'legenda', vision: true, confidence: 88,
  bbox: { x0: 120, y0: 300, x1: 760, y1: 1050 },
  lineBoxes: [{ x0: 120, y0: 300, x1: 760, y1: 1050 }] });
assert.equal(giantCaption.action, 'note', 'legenda gigante vira nota sem apagar arte');
// Painel inteiro continua fora.
const panel = plan({ text: '長い説明文です', translation: 'Uma explicação longa demais.',
  type: 'legenda', vision: true, confidence: 88,
  bbox: { x0: 60, y0: 120, x1: 1290, y1: 1500 },
  lineBoxes: [{ x0: 60, y0: 120, x1: 1290, y1: 1500 }] });
assert.equal(panel.action, 'note', 'painel inteiro não pinta');

// Sobreposição: caixa larga de balão vertical não condena o vizinho
// a notinha. O ajuste estreita/desloca e usa o retângulo real do
// texto, não a caixa candidata inteira.
const measure = (t, size) => t.length * size * 0.55;
const placed = [{ x: 650, y: 250, width: 300, height: 180 }];
const fitted = fitMangaPaintBox(
  { x: 600, y: 240, width: 420, height: 360 },
  'Espera um pouco, por favor', W, H, placed, measure);
assert.ok(fitted, 'há caixa pintável sem sobrepor');
assert.ok(!(fitted.textRect.x < placed[0].x + placed[0].width &&
  fitted.textRect.x + fitted.textRect.width > placed[0].x &&
  fitted.textRect.y < placed[0].y + placed[0].height &&
  fitted.textRect.y + fitted.textRect.height > placed[0].y),
  'texto real não sobrepõe a pintura vizinha');
assert.equal(fitted.layout.fits, true);

// Rejeitados: recuperar o recuperável sem inventar. Caixa levemente
// fora da página é presa dentro; duplicado com texto diferente é
// balão vizinho; manuscrito com confiança menor entra nomeado;
// eco e caixa de painel são recuperados com motivo contado (350).
const parsed = validateMangaVisionBubbles(JSON.stringify({ bubbles: [
  { text: '待って', translation: 'Espera', type: 'fala',
    x: 930, y: 100, w: 120, h: 180, order: 1, confidence: 0.9 },
  { text: '行くよ', translation: 'Vou sim', type: 'fala',
    x: 935, y: 105, w: 55, h: 175, order: 2, confidence: 0.88 },
  { text: '手書き', translation: 'À mão', type: 'manuscrito',
    x: 200, y: 500, w: 160, h: 220, order: 3, confidence: 0.38 },
  { text: '何か', translation: '何か', type: 'fala',
    x: 300, y: 900, w: 120, h: 180, order: 4, confidence: 0.9 },
  { text: '巨大', translation: 'Painel inteiro', type: 'fala',
    x: 0, y: 0, w: 980, h: 700, order: 5, confidence: 0.9 },
]}), W, H, { targetLanguage: 'português brasileiro' });
assert.equal(parsed.bubbles.length, 5, 'recupera borda, vizinho, manuscrito, eco e gigante');
assert.equal(parsed.bubbles[2].type, 'manuscrito');
assert.equal(parsed.rejected, 0);
assert.equal(parsed.salvagedReasons.eco, 1);
assert.equal(parsed.salvagedReasons['caixa-gigante'], 1);
assert.ok(parsed.bubbles.every(b => b.bbox.x1 <= W && b.bbox.y1 <= H),
  'caixa recuperada fica dentro da página');

const prompt = buildMangaVisionPrompt({ targetLanguage: 'português brasileiro' });
assert.match(prompt, /manuscrito/);
assert.match(prompt, /handwritten/i);
assert.match(prompt, /titulo.*only|only.*titulo/i);

// Auditoria nomeia motivos dos rejeitados e o guardado da visão
// preserva a contagem (antes: retomada apagava o rejeitado).
const audit = summarizeMangaAudit({
  stats: { pages: 1, bubbles: 1, visionRejected: 2,
    visionRejectedReasons: { eco: 1, 'caixa-gigante': 1 } },
  pageBubbles: [[{ text: '待って', translation: 'Espera', redraw: 'paint' }]],
});
assert.deepEqual(audit.metricas.motivosRejeitadosVisao,
  { eco: 1, 'caixa-gigante': 1 });
assert.match(audit.falhas.join(' '), /eco.*1|1.*eco/);
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(manga, /rejectedReasons/, 'motivo do rejeitado entra no fluxo');
assert.match(manga, /schema: 4/, 'guardado da visão guarda rejeitados');
// v1.1.350: grava em v3, mas lê/migra o guardado v2 — prompt novo
// não obriga reler o capítulo inteiro (campo 23:09).
assert.match(basico, /manga-visao:v3/, 'grava na chave v3');
assert.match(basico, /manga-visao:v2/, 'migra o guardado v2');

console.log('notinhas-balao-rejeitados-manuscrito-348 ok');
