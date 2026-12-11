// 1.1.176 auditoria Google: barcode×tabela pipe, slug×identificador
// técnico, overlay volumétrico×semântico, overflow por estágio.
// Fixture sintética, sem livro protegido. Módulo da auditoria NÃO
// copiado: cada achado provado no código real antes do conserto.
import assert from 'node:assert/strict';
import { isBarcodeNoise, cleanOcrNoiseText, deslugTitleLine } from '../assets/layout.js';
import { planOverlayPage, overlayStageMetrics } from '../assets/diagrama.js';

// Tabela pipe com e sem borda externa é dado, não barras.
assert.equal(isBarcodeNoise('| I | 1 | I | 1 | I |'), false);
assert.equal(isBarcodeNoise('I | 1 | I | 1 | I'), false);
assert.equal(cleanOcrNoiseText('I | 1 | I | 1 | I'), 'I | 1 | I | 1 | I');
// Ruído de barras de campo continua saindo.
assert.equal(isBarcodeNoise('~I I II 1 1 1 111 I I II II I II'), true);
assert.equal(isBarcodeNoise('~ I | 1 | I | 1 | II'), true);

// Identificador técnico/sigla preserva hífen; slug de título vira espaço.
assert.equal(deslugTitleLine('ISO-IEC-IEEE-29119'), 'ISO-IEC-IEEE-29119');
assert.equal(deslugTitleLine('PCI-SIG-PCIE-6'), 'PCI-SIG-PCIE-6');
assert.equal(deslugTitleLine('TRILOGIA-DO-ANO-DO-ESCARAVELHO'),
  'TRILOGIA DO ANO DO ESCARAVELHO');
assert.equal(deslugTitleLine('CRIME-E-CASTIGO'), 'CRIME E CASTIGO');
assert.equal(deslugTitleLine('PCI-SIG-PCIE-REV'), 'PCI-SIG-PCIE-REV');
assert.equal(deslugTitleLine('GUARDA-CHUVA'), 'GUARDA-CHUVA');
assert.equal(deslugTitleLine('BCDFG-HJKLM-NPQRST'), 'BCDFG-HJKLM-NPQRST');

// Overlay semântico: título curto fica na caixa do título, corpo não
// invade; parágrafo longo ocupa blocos consecutivos sem cruzar o próximo.
const items = [
  { text: 'TITLE', x: 50, y: 50, width: 400, height: 30, fontSize: 24 },
  ...Array.from({ length: 10 }, (_, i) => ({
    text: 'body line ' + i + ' words words', x: 50, y: 120 + i * 16,
    width: 400, height: 12, fontSize: 11 }))
];
const plan = planOverlayPage({ width: 595, height: 842, items },
  'Título curto\n\n' + 'corpo traduzido '.repeat(30));
assert.equal(plan.boxes[0].text, 'Título curto', JSON.stringify(plan.boxes.map(b => b.text)));
assert.ok(plan.boxes[1].text.startsWith('corpo traduzido'));
assert.ok(!plan.boxes[0].text.includes('corpo'));

// Overflow por estágio: contagens sem texto, status dito.
const tight = planOverlayPage({ width: 595, height: 842, items: [
  { text: 'x', x: 50, y: 50, width: 60, height: 12, fontSize: 11 }] },
  'palavra '.repeat(80));
assert.ok(tight.overflow.length > 0);
assert.equal(tight.metrics.status, 'OVERFLOW_DETECTED');
assert.equal(tight.metrics.overflowChars, tight.overflow.length);
assert.ok(tight.metrics.stageCharCounts.translated >=
  tight.metrics.stageCharCounts.rendered);
assert.ok(!JSON.stringify(tight.metrics).includes('palavra'));
assert.deepEqual(overlayStageMetrics({ translated: 10, blocksParsed: 10,
  rendered: 10, overflowChars: 0 }).status, 'OK');

console.log('auditoria-google 1.1.176: tabela pipe fica, ISO fica, titulo nao mistura corpo, overflow por estagio');
