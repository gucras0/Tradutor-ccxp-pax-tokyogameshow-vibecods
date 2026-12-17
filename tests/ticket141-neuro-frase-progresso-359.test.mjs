import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fillMissingLocally } from '../assets/basico.js';
import { nllbDownloadProgressText, splitNeuralChunks } from '../assets/local-ia.js';

// Ticket #141 (campo v1.1.357): livro escaneado 287 páginas, 75
// partes, etapa "Neurotradução neural" parada sem progresso e sem
// nenhuma parte pronta. Causas no código:
// 1) parte de até 16.000 caracteres ia INTEIRA para o NLLB, modelo
//    de frase (~512 tokens): truncava/demorava e traduzia mal.
// 2) download do modelo (~600 MB) sem progress_callback: silêncio.
// 3) barra voltava de 45% (scan) para 20% e título não mudava.

// Fatiamento por frase: nenhum trecho acima do teto, marcador de
// página preservado e fora da tradução, parágrafos preservados.
const frase = 'A porta azul estava aberta e o vento entrava pela sala inteira. ';
const source = '<!-- página 1 -->\n' + frase.repeat(12) + '\n\n' +
  frase.repeat(12) + '\n\n<!-- página 2 -->\n' + frase.repeat(6);
const chunks = splitNeuralChunks(source);
assert.ok(chunks.length > 3, 'texto longo fatia em vários trechos');
for (const c of chunks)
  if (c.translate) assert.ok(c.text.length <= 420,
    `trecho de ${c.text.length} caracteres passou do teto de frase`);
assert.ok(chunks.some(c => !c.translate && c.text.includes('<!-- página 1 -->')),
  'marcador de página não vai para o modelo');

// Rota real com mock: cada chamada curta, tudo traduzido, marcador
// e quebra de parágrafo sobrevivem, progresso nunca anda para trás.
const calls = [];
const stages = [];
const project = { parts: [{ source, translation: '' }] };
const done = await fillMissingLocally(project, {
  language: 'português brasileiro',
  sourceLanguage: 'inglês',
  requireExplicitSource: true,
  progressBase: 45,
  localTranslate: async (text, src) => {
    calls.push(text);
    assert.equal(src, 'eng_Latn');
    return 'TRADUZIDO(' + text.length + ')';
  },
  onStage: (title, pct, detail) => stages.push({ title, pct, detail }),
});
assert.equal(done, 1);
assert.ok(calls.length > 3, 'modelo chamado por trecho, não parte inteira');
for (const c of calls) assert.ok(c.length <= 420, 'chamada curta p/ NLLB');
assert.ok(!calls.some(c => c.includes('<!--')), 'marcador nunca traduzido');
assert.ok(project.parts[0].translation.includes('<!-- página 1 -->'));
assert.ok(project.parts[0].translation.includes('<!-- página 2 -->'));
assert.ok(project.parts[0].translation.includes('\n\n'),
  'quebra de parágrafo preservada');
const pcts = stages.map(s => s.pct).filter(p => typeof p === 'number');
assert.ok(pcts.every(p => p >= 45), 'barra não volta de 45 para 20: ' + pcts);
assert.ok(pcts.every((p, i) => i === 0 || p >= pcts[i - 1]),
  'progresso monotônico: ' + pcts);
assert.ok(stages.some(s => /trecho \d+ de \d+/.test(s.detail || '')),
  'etapa nomeia trecho atual/total');
assert.ok(stages.every(s => !/Estação Espacial/.test(s.title)),
  'neural explícita não se chama Estação Espacial');

// Download do modelo nomeia MB e % medidos, nunca silêncio.
const txt = nllbDownloadProgressText(new Map([
  ['onnx/model.onnx', { loaded: 300 * 1048576, total: 600 * 1048576 }],
]));
assert.match(txt, /300 MB/);
assert.match(txt, /50%/);
const localIa = readFileSync('assets/local-ia.js', 'utf8');
assert.match(localIa, /progress_callback/,
  'pipeline recebe progress_callback do download');

console.log('ticket141-neuro-frase-progresso-359: ok');
