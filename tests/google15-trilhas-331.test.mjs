// Google 15 (SWARM-GOOGLE-15) trilhas A-H: mocks sem fichinha.
// A expansao nomeada; D pre-voo de espaco do modelo local;
// E guarani grafema; G split sem vazamento por grupo duplicado.
import assert from 'node:assert/strict';
import { exactLayoutDocumentScore, hyphenationPoints }
  from '../assets/layout.js';
import { prepararTradutorLocal } from '../assets/modelo-local.js';
import { importTrainingSet, validateLeaveOneGroupOut }
  from '../assets/triagem-ml.js';

// A: traducao expandida em caixa pequena nao some nem encolhe
// abaixo do piso: divergencia nomeada, score nao exato.
const box = { x: 40, y: 40, width: 180, height: 28, fontSize: 12 };
const page = { width: 595, height: 842, columns: 1,
  originalColumns: 1, images: [], figures: [],
  blocks: [{ type: 'paragraph', box,
    text: ('texto traduzido bem mais longo que o original '.repeat(8)).trim() }] };
const score = exactLayoutDocumentScore({ pages: [page] }, {}, [page]);
assert.equal(score.exact, false);
assert.ok(score.divergences.some(d => /excedente|continuação|metrica/.test(d)),
  score.divergences.join(' | '));

// D: origem compartilhada (Tradutor+Sala): sem espaco medido
// suficiente, modelo local nao baixa e nada carrega.
Object.defineProperty(globalThis, 'navigator', { configurable: true,
  value: { gpu: { requestAdapter: async () =>
    ({ features: new Set(['shader-f16']) }) },
    storage: { estimate: async () => ({ usage: 990, quota: 1000 }),
      persisted: async () => false } } });
let carregou = false;
const clienteFake = { modeloCarregado: null,
  async temCache() { return false; },
  async carregar() { carregou = true; } };
await assert.rejects(() => prepararTradutorLocal({
  localModelId: 'smollm2-360m', localConfirmed: true,
  localClient: clienteFake }), /[Ee]spaço insuficiente/);
assert.equal(carregou, false, 'sem espaco nao baixa modelo');

// E: puso saltillo e g+til combinante nunca sao ponto de quebra.
for (const w of ['ojepe\uA78Ca', 'g\u0303uarani', 'ñe\u0303e']) {
  const pts = hyphenationPoints(w, 'guarani');
  for (const p of pts) {
    assert.ok(!/[\u0300-\u036f\uA78C]/.test(w[p] || ''),
      `quebra dentro de grafema em ${JSON.stringify(w)}@${p}`);
    assert.ok(w[p - 1] !== '\uA78C', 'quebra logo apos puso');
  }
}

// G: duplicatas identicas nao inflam validacao: grupo sai inteiro.
const mk = (label, diag) => ({ label, reviewed: true, diag });
const dup = ex => [ex, { ...ex }];
const treino = importTrainingSet({ schema: 1, examples: [
  // 3 grupos distintos por rotulo, cada um duplicado: 12 exemplos,
  // 6 grupos. LOO comum contaria 12; agrupado conta 6.
  ...dup(mk('waiting-capacity',
    'DIAG: p=2|pts=1/4|cch=0|hyd=0|mis=0|r429=3|code=ERR_PARTIAL_SESSION')),
  ...dup(mk('waiting-capacity',
    'DIAG: p=12|pts=2/6|cch=0|hyd=0|mis=0|r429=3|code=ERR_PARTIAL_SESSION')),
  ...dup(mk('waiting-capacity',
    'DIAG: p=90|pts=6/6|cch=0|hyd=0|mis=1|r429=3|code=ERR_PARTIAL_SESSION')),
  ...dup(mk('sudden-death',
    'DIAG: p=2|pts=0/4|cch=0|hyd=0|mis=0|code=ERR_SUDDEN_DEATH')),
  ...dup(mk('sudden-death',
    'DIAG: p=12|pts=2/6|cch=0|hyd=0|mis=0|code=ERR_SUDDEN_DEATH')),
  ...dup(mk('sudden-death',
    'DIAG: p=90|pts=6/6|cch=0|hyd=0|mis=1|code=ERR_SUDDEN_DEATH')),
] });
const grouped = validateLeaveOneGroupOut(treino);
assert.equal(grouped.groups, 6, 'duplicata e um grupo so');
assert.equal(grouped.total, 6);
assert.equal(grouped.leakage, 0);
console.log('google15 trilhas ok');
