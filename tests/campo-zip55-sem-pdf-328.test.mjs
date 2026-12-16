// Campo ZIP55/ZIP56 (livro com foto, v1.1.327): ZIP sem PDF, todos os
// formatos barrados com "parte(s) suspeita(s): 1", reparo pendente
// 1, repairCalls=1 e fetch de reparo falho — mas a Pedra Roseta
// mostra tradução certa: "O rio estava livre e a estrada estava
// fechada pela chuva" + "Maria abriu a porta azul...".
// Causa lida no código: antonymIssues conta polos no saco inteiro.
// Original: open+opened (a=2) e closed (b=1). Tradução: fechada
// (b=1); "abriu" e "livre" não estavam na lista do polo aberto
// (a=0). A cláusula de maioria (a>b no original e b>a na tradução)
// acusava inversão mesmo sem oposto sobrando (b da tradução é o
// closed do original, explicado). Inversão de verdade é polo
// sumido COM oposto sobrando (LIC-278 ZIP36: 1 aberto + 1 fechado
// virando 2 fechados). Aviso "conferir" de nome (CHAPTER ONE
// traduzido) segue não-crítico e não barra (LIC-117/293).
import assert from 'node:assert/strict';
import { antonymIssues, qaTranslation, repairWorthy } from '../assets/api.js';
import { evidenceBlocksExport } from '../assets/gate.js';

const src = ['CHAPTER ONE',
  'The river was open and the road was closed by the rain.',
  'Figure 1. The blue door by the river at dawn.',
  'Maria opened the blue door and saw the green field beyond the old stone wall.',
  'The village slept under a quiet sky while the river sang below.'].join('\n');
const dst = ['CAPÍTULO UM',
  'O rio estava livre e a estrada estava fechada pela chuva.',
  'Figura 1. A porta azul junto ao rio ao amanhecer.',
  'Maria abriu a porta azul e viu o campo verde além da velha parede de pedra.',
  'A aldeia dormia sob um céu tranquilo enquanto o rio cantava abaixo.'].join('\n');

// O caso do campo não é inversão: nenhum antônimo acusado.
assert.deepEqual(antonymIssues(src, dst), []);
// QA da parte: só aviso conferir de nome traduzido, nada crítico,
// nada elegível a reparo (reparo gasto à toa foi o beco do ZIP55).
const qa = qaTranslation(
  { start: 1, end: 1, source: src,
    translation: '<!-- página 1 -->\n' + dst,
    targetLanguage: 'português brasileiro' },
  [], { targetLanguage: 'português brasileiro', sourceLanguage: 'inglês' });
assert.ok(qa.issues.length > 0, qa); // aviso de nome continua relatado
assert.ok(qa.issues.every(i => /conferir/.test(i)), qa.issues);
assert.equal(repairWorthy(qa.issues), false, qa.issues);
// Evidência só com esses avisos não barra a exportação (LIC-293).
assert.equal(evidenceBlocksExport({ evidence: {
  status: 'suspect',
  reasons: qa.issues.map(i => `QA: ${i}`),
  qa: { ok: false, issues: qa.issues } } }), false);

// Inversão de verdade segue acusando (não enfraquecer o gate):
// aberto+fechado virando 2 fechados (ZIP36) e aberto virando fechada.
assert.ok(antonymIssues(
  'The blue door is open. The green door is closed.',
  'A porta azul está fechada. A porta verde está fechada.')
  .some(i => /antônimo/.test(i)));
assert.ok(antonymIssues('The door is open.', 'A porta está fechada.')
  .some(i => /antônimo/.test(i)));
assert.ok(antonymIssues('The door is closed.', 'A porta está aberta.')
  .some(i => /antônimo/.test(i)));
// Certo com os dois polos não acusa.
assert.deepEqual(antonymIssues(
  'The blue door is open. The green door is closed.',
  'A porta azul está aberta. A porta verde está fechada.'), []);

console.log('campo-zip55-sem-pdf-328 ok');
