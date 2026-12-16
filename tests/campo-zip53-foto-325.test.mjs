// Campo ZIP53 (livro com foto, v1.1.323): foto e faixa voltaram e
// título saiu branco na faixa azul, mas NÃO é igual ao original:
// (1) fonte miúda — título 11,5pt e corpo 9,1pt contra ~20/14pt do
// original (medido no render); (2) legenda fundiu com a coluna da
// esquerda num bloco largo sob a foto e a coluna da direita alargou
// até a margem; (3) Pedra carimbada PARCIAL/SUSPEITA e
// gateComplete=0 mesmo com PDF entregue, só por aviso "conferir".
// Causas lidas no código:
// - fontSize = altura da linha OCR x 0,78 e cluster usa o MÍNIMO
//   das linhas: linha só com letras baixas encolhe o bloco inteiro;
//   título em caixa alta tem altura de caixa alta (~0,7 da fonte).
// - ocrReadingOrderBlocks funde bloco com gap até 0,055 da página
//   (legenda->coluna), e reconstructBoxes alarga caixa de parágrafo
//   até a margem da coluna (LIC-284 era p/ caixa de uma linha).
// - rosettaStamp e métricas da auditoria usam verifyFix.ok cru e
//   evidence.status cru, régua diferente do gate (LIC-293).
import assert from 'node:assert/strict';
import { layoutBookPage, reconstructBoxes, ocrReadingOrderBlocks }
  from '../assets/layout.js';
import { rosettaStamp } from '../assets/api.js';
import { consolidateAudit } from '../assets/basico.js';

const measure = (t, s) => String(t).length * s * 0.5;
const L = (text, x, y, width, height = 0.014) =>
  ({ text, x, y, width, height, bgColor: '#ffffff', color: '#111111' });
const title = { ...L('CHAPTER ONE', 0.08, 0.065, 0.20, 0.0175),
  bgColor: '#24466e', color: '#ffffff' };
const river = [0.155, 0.176, 0.197].map((y, i) =>
  L(['The river was open', 'and the road was', 'closed by the rain.'][i],
    0.645, y, 0.25));
const caption = L('Figure 1. The blue door by the river at dawn.',
  0.08, 0.45, 0.45);
const maria = [0.515, 0.536, 0.557, 0.578].map((y, i) =>
  L(['Maria opened the blue', 'door and saw the',
    'green field beyond', 'the old stone wall.'][i],
    0.08, y, 0.30, i === 3 ? 0.011 : 0.014));
const vila = [0.515, 0.536, 0.557, 0.578].map((y, i) =>
  L(['The village slept', 'under a quiet sky',
    'while the river', 'sang below.'][i], 0.52, y, 0.24,
    i === 3 ? 0.011 : 0.014));
const lines = [title, ...river, caption, ...maria, ...vila];
const photo = [{ x: 0.08, y: 0.16, width: 0.53, height: 0.27 }];

// 1. Legenda não funde com a coluna: 5 blocos em ordem de leitura.
{
  const blocks = ocrReadingOrderBlocks(lines);
  const texts = blocks.map(b => b.lines.map(l => l.text).join(' '));
  assert.equal(blocks.length, 5,
    `5 blocos (título/rio/legenda/Maria/aldeia): ${JSON.stringify(texts)}`);
  assert.ok(texts[2].startsWith('Figure 1.'), 'legenda é bloco próprio');
  assert.ok(texts[3].startsWith('Maria opened'), 'coluna esquerda própria');
  assert.ok(texts[4].startsWith('The village'), 'coluna direita própria');
}

// 2. Fonte nasce do passo entre linhas / caixa alta, não do mínimo
//    x 0,78; parágrafo não alarga até a margem.
{
  const boxes = reconstructBoxes(lines, 595.2, 841.92, 5, photo);
  assert.equal(boxes.length, 5, 'uma caixa por bloco');
  assert.ok(boxes[0].fontSize >= 18,
    `título grande como o original: ${boxes[0].fontSize}`);
  for (const i of [1, 3, 4])
    assert.ok(boxes[i].fontSize >= 13,
      `corpo caixa ${i} sem encolher: ${boxes[i].fontSize}`);
  assert.ok(boxes[4].width <= 0.30 * 595.2,
    `coluna direita não alarga até a margem: ${boxes[4].width}`);
  assert.ok(boxes[3].width <= 0.36 * 595.2,
    `coluna esquerda mantém largura: ${boxes[3].width}`);
  const texts = ['CAPÍTULO UM',
    'O rio estava aberto e a estrada estava fechada pela chuva.',
    'Figura 1. A porta azul junto ao rio ao amanhecer.',
    'Maria abriu a porta azul e viu o campo verde além do velho muro de pedra.',
    'A aldeia dormia sob um céu tranquilo enquanto o rio cantava abaixo.'];
  const page = { width: 595.2, height: 841.92, columns: 2,
    blocks: texts.map((text, i) => ({
      type: i === 0 ? 'heading' : 'paragraph', text, box: boxes[i] })),
    images: [], covers: [], background: { bytes: new Uint8Array([1]) } };
  const layout = layoutBookPage(page, measure, {});
  const placedTitle = layout.placed.find(l => /CAPÍTULO/.test(l.text));
  assert.ok(placedTitle.size >= 17,
    `título colocado grande: ${placedTitle.size}`);
  const aldeia = layout.placed.filter(l => /aldeia|tranquilo|cantava/.test(l.text));
  assert.ok(aldeia.length >= 3,
    `aldeia quebra na coluna estreita: ${aldeia.length} linhas`);
  assert.ok(aldeia.every(l => l.size >= 12.5),
    `aldeia sem fonte miúda: ${aldeia.map(l => l.size)}`);
  assert.ok(aldeia.every(l => l.x > 0.48 * 595.2),
    'aldeia na coluna direita');
}

// 3. Aviso "conferir" sozinho não carimba PARCIAL nem derruba
//    gateComplete da auditoria; crítico continua carimbando.
{
  const aviso = { parts: [{ source: 'CHAPTER ONE', translation: 'CAPÍTULO UM' }],
    suspectParts: [], pendingRepair: [],
    verifyFix: { ok: false, pendingRepair: [], missingParts: [],
      issues: ['Parte 1: conferir nome próprio que sumiu: CHAPTER'] } };
  assert.equal(rosettaStamp(aviso).partial, false,
    'aviso conferir não é PARCIAL/SUSPEITA');
  const critico = { ...aviso, verifyFix: { ok: false, pendingRepair: [],
    missingParts: [], issues: ['Parte 1: cor trocada azul por preto'] } };
  assert.equal(rosettaStamp(critico).partial, true,
    'crítico segue carimbando');
  const project = { ...aviso, metrics: { parts: 1, attempted: 1 },
    targetLanguage: 'português brasileiro', translationEngine: 'llm',
    gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
    gateComplete: { complete: true } };
  project.parts[0].evidence = { status: 'suspect',
    reasons: ['QA: conferir nome próprio que sumiu: CHAPTER'],
    qa: { ok: false, issues: ['conferir nome próprio que sumiu: CHAPTER'] } };
  const audit = consolidateAudit([project]);
  assert.equal(audit.metrics.gateComplete, 1,
    'auditoria usa a régua do gate (LIC-293), não o cru');
}
console.log('campo-zip53-foto-325 ok');
