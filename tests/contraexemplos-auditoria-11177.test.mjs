// 1.1.177 contraexemplos da auditoria: pipes assimétricos, slug com
// palavra curta/número, quebra de parágrafo no overlay e métricas
// raw/ocrClean. Fixture sintética, sem livro protegido.
import assert from 'node:assert/strict';
import { isBarcodeNoise, cleanOcrNoiseText, deslugTitleLine } from '../assets/layout.js';
import { planOverlayPage, wrapText, overlayStageMetrics } from '../assets/diagrama.js';

// Tabela OCR com pipes assimétricos é dado, não barras. O exemplo
// "I |1 | I |1 | I" já preservava (tem " | "); as variantes sem
// espaço simétrico eram apagadas.
assert.equal(isBarcodeNoise('I |1 | I |1 | I'), false);
assert.equal(isBarcodeNoise('I |1| I |1| I'), false);
assert.equal(isBarcodeNoise('1 |1| 1 |1| 1'), false);
assert.equal(cleanOcrNoiseText('I |1| I |1| I'), 'I |1| I |1| I');
// Ruído de barras de campo (com ~) continua saindo.
assert.equal(isBarcodeNoise('~I I II 1 1 1 111 I I II II I II'), true);
assert.equal(isBarcodeNoise('~ I | 1 | I | 1 | II'), true);

// Slug: palavra curta de 3 letras e número curto de volume são
// título; norma técnica e sigla sem vogal preservam hífen.
assert.equal(deslugTitleLine('BAR-DO-FIM-DO-MUNDO'), 'BAR DO FIM DO MUNDO');
assert.equal(deslugTitleLine('VOLUME-1-LIVRO-DO-MESTRE'), 'VOLUME 1 LIVRO DO MESTRE');
assert.equal(deslugTitleLine('HOMEM-ARANHA-ANO-1'), 'HOMEM ARANHA ANO 1');
assert.equal(deslugTitleLine('TRILOGIA-DO-ANO-DO-ESCARAVELHO'),
  'TRILOGIA DO ANO DO ESCARAVELHO');
assert.equal(deslugTitleLine('ISO-IEC-IEEE-29119'), 'ISO-IEC-IEEE-29119');
assert.equal(deslugTitleLine('PCI-SIG-PCIE-6'), 'PCI-SIG-PCIE-6');
assert.equal(deslugTitleLine('PCI-SIG-PCIE-REV'), 'PCI-SIG-PCIE-REV');
assert.equal(deslugTitleLine('GUARDA-CHUVA'), 'GUARDA-CHUVA');

// Overlay: quebra de parágrafo não colapsa em espaço — vira linha
// em branco entre os parágrafos, mesmo com um bloco só.
assert.deepEqual(wrapText('Titulo um\n\nSecao dois texto', 80),
  ['Titulo um', '', 'Secao dois texto']);
const items = [{ text: 'Original', x: 50, y: 50, width: 400, height: 60, fontSize: 11 }];
const plan = planOverlayPage({ width: 595, height: 842, items },
  'Titulo um\n\nSecao dois texto');
assert.ok(plan.boxes[0].lines.includes(''),
  JSON.stringify(plan.boxes[0].lines));
assert.ok(plan.boxes[0].lines.indexOf('Titulo um') <
  plan.boxes[0].lines.indexOf('Secao dois texto'));

// Métricas raw/ocrClean: remoção antes da tradução aparece no log,
// sem texto do livro; status não diz OK calado.
const noisy = planOverlayPage({ width: 595, height: 842, items: [
  { text: 'Texto bom da pagina', x: 50, y: 50, width: 400, height: 30, fontSize: 11 },
  { text: '~I I II 1 1 1 111 I I II', x: 50, y: 100, width: 400, height: 12, fontSize: 11 }] },
  'Texto traduzido');
assert.ok(noisy.metrics.stageCharCounts.rawExtracted >
  noisy.metrics.stageCharCounts.afterOcrClean,
  JSON.stringify(noisy.metrics));
assert.ok(noisy.metrics.ocrRemovedChars > 0);
assert.notEqual(noisy.metrics.status, 'OK');
assert.ok(!JSON.stringify(noisy.metrics).includes('Texto'));
assert.equal(overlayStageMetrics({ rawExtracted: 100, afterOcrClean: 100,
  translated: 90, blocksParsed: 90, rendered: 90, overflowChars: 0 }).status, 'OK');

console.log('contraexemplos 1.1.177: pipe assimetrico fica, slug curto/numero vira titulo, paragrafo nao colapsa, raw/ocrClean no log');
// D7: deslug/slug idempotente, ano preservado
for (const c of ['HISTORIA-DO-BRASIL-1500','GEORGE-ORWELL-1984','TRILOGIA-DO-ANO-DO-ESCARAVELHO','ISO-IEC-IEEE-29119','Dom Casmurro — 2024'])
  assert.equal(deslugTitleLine(deslugTitleLine(c)), deslugTitleLine(c), c);
assert.equal(deslugTitleLine('HISTORIA-DO-BRASIL-1500'), 'HISTORIA DO BRASIL 1500');
