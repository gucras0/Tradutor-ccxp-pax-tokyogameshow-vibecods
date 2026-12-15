import assert from 'node:assert/strict';
const { automateTranslation, countKeyCall, createProject, setTranslation, rosettaMarkdown } =
  await import('../assets/api.js');

// LIC-172: quem responde e quem repara contam na conta da chave.
// Campo v1.1.256: NVIDIA despachou e falhou (calls=1), Gemini
// respondeu e reparou, mas aparecia calls=0.
assert.equal(typeof countKeyCall, 'function', 'countKeyCall existe');
const stats = [{ calls: 0 }, { calls: 2 }];
assert.equal(countKeyCall(stats, 1), true);
assert.equal(stats[1].calls, 3);
assert.equal(countKeyCall(stats, -1), false);
assert.equal(countKeyCall(null, 0), false);

const src35 = 'Hello world. The blue door is open.';
const gn = "<!-- página 1 -->\nMaitei mundora. Pe oga rokẽ hovy ojepe'a.";
let geminiCalls = 0;
const fetchImpl = async (url) => {
  if (String(url).includes('nvidia')) throw new TypeError('Failed to fetch');
  geminiCalls++;
  const text = geminiCalls === 1 ? `<!-- página 1 -->\n${src35}` : gn;
  return { ok: true, status: 200, headers: { get: () => 'application/json' },
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
      usageMetadata: { totalTokenCount: 10 } }) };
};
const project = { parts: [{ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${src35}`, translation: '', status: 'pendente' }],
  pages: [src35], glossary: [], targetLanguage: 'guarani', suspectParts: [] };
await automateTranslation(project, { provider: 'nvidia', apiKey: 'n1',
  keyPool: [{ provider: 'nvidia', apiKey: 'n1' }, { provider: 'gemini', apiKey: 'g1' }],
  targetLanguage: 'guarani', fetchImpl, sleepImpl: async () => {} });
const byProvider = Object.fromEntries(project.metrics.keyStats.map(s => [s.provider, s.calls]));
assert.ok(byProvider.nvidia >= 1, `nvidia despachou: ${JSON.stringify(byProvider)}`);
assert.ok(byProvider.gemini >= 2,
  `gemini respondeu+reparou tem que contar >=2: ${JSON.stringify(byProvider)} fetches=${geminiCalls}`);

// Carimbo da Roseta barrada também no fim (ideia do patch LIC-167):
// quem abre o arquivo pelo fim também vê que não é pronta.
const barrado = createProject({ pages: [src35] });
setTranslation(barrado, 0, src35);
barrado.targetLanguage = 'inglês';
barrado.suspectParts = [1]; barrado.pendingRepair = [1];
barrado.verifyFix = { ok: false }; barrado.gateComplete = { complete: false };
const roseta = rosettaMarkdown(barrado, { targetLanguage: 'inglês' });
assert.ok(roseta.startsWith('# PARCIAL / SUSPEITA'));
assert.ok(roseta.trimEnd().endsWith('não é tradução pronta.'),
  'carimbo repetido no fim da Roseta barrada');

console.log('terminar-lista-172 ok', byProvider);
