import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { previewTail, previewSplitRecent, previewReduce, previewRegion,
  PREVIEW_MAX_PANES } from '../assets/basico.js';

// Cauda limitada, comentários de página fora.
assert.equal(previewTail('<!-- página 3 -->\n  olá   mundo '), 'olá mundo');
assert.ok(previewTail('x'.repeat(5000)).length <= 901);
assert.ok(previewTail('x'.repeat(5000)).startsWith('…'));

// Destaque = últimas palavras, sem partir no meio quando há espaço.
const split = previewSplitRecent('uma duas três quatro cinco seis sete oito nove dez', 900, 20);
assert.equal(split.head + split.recent, 'uma duas três quatro cinco seis sete oito nove dez');
assert.ok(split.recent.length <= 26 && !split.recent.startsWith(' '));

// Painéis: start -> token (streaming) -> done; quem trabalha sem chave.
let panes = previewReduce([], { type: 'start', part: 1, total: 9, language: 'inglês',
  start: 3, end: 5, source: 'Original text here' });
assert.equal(panes[0].status, 'traduzindo');
panes = previewReduce(panes, { type: 'token', part: 1, total: 9, language: 'inglês',
  text: 'Texto chegando', provider: 'gemini', model: 'm', poolIndex: 1 });
assert.equal(panes[0].text, 'Texto chegando');
assert.equal(panes[0].streamed, true);
assert.equal(panes[0].poolIndex, 1);
assert.ok(!JSON.stringify(panes).includes('apiKey'));
panes = previewReduce(panes, { type: 'done', part: 1, total: 9, language: 'inglês',
  translation: 'Texto pronto' });
assert.equal(panes[0].status, 'pronto');
assert.equal(panes[0].text, 'Texto pronto');

// Teto de painéis: pronto antigo sai, ativos ficam.
for (let i = 2; i <= 8; i++)
  panes = previewReduce(panes, { type: 'start', part: i, total: 9, language: 'inglês' });
assert.equal(panes.length, PREVIEW_MAX_PANES);
assert.ok(panes.every(p => p.status === 'traduzindo'));

// Parar marca quem estava trabalhando, pronto continua pronto.
panes = previewReduce(panes, { type: 'stop' });
assert.ok(panes.every(p => p.status === 'parado'));

// Região: casamento com trecho = união dos itens casados (exact);
// sem casamento = bloco inteiro, exact=false; sem itens = null.
const layout = { width: 600, height: 800, items: [
  { text: 'Hello brave world', x: 60, y: 80, width: 300, height: 20 },
  { text: 'other line entirely', x: 60, y: 700, width: 300, height: 20 } ] };
const exact = previewRegion(layout, 'Hello brave world and more');
assert.equal(exact.exact, true);
assert.equal(Math.round(exact.left), 10);
assert.equal(Math.round(exact.top), 10);
const whole = previewRegion(layout, 'nada casa aqui');
assert.equal(whole.exact, false);
assert.ok(whole.height >= 80);
assert.equal(previewRegion(null, 'x'), null);
assert.equal(previewRegion({ width: 600, height: 800, items: [] }, 'x'), null);

// Fiação: quadro abaixo do progresso, textContent (sem innerHTML com
// texto do livro), notranslate, aria-live off, teto de canvas.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /\$\('progresso'\)\.after\(frame\)/);
assert.match(basico, /IA editando em tempo real/);
assert.match(basico, /frame\.hidden=false; \/\/ visível desde a abertura/);
assert.match(basico, /toggle\.checked=true; \/\/ sempre ligada/);
assert.ok(!basico.includes("localStorage.getItem('tradutor-previa')"), 'off antigo não esconde o produto');
assert.match(basico, /showWaiting\(\) \{ frame\.hidden = false; toggle\.checked = true;/);
assert.match(basico, /aria-live', 'off'/);
assert.match(basico, /maxSide = 1200/);
const ui = basico.slice(basico.indexOf("Quadro \"máquina virtual\""));
assert.ok(!ui.slice(0, ui.indexOf('const renderOutputs')).includes('innerHTML'),
  'prévia não usa innerHTML');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, /poolIndex: ownKey\?\.poolIndex/);
assert.ok(!/onToken\(\{[^}]*apiKey/.test(api), 'onToken nunca leva a chave');

console.log('previa-vm ok');
