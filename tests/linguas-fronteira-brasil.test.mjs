import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  BRAZIL_BORDER_LANGUAGES, BRAZIL_BORDER_NEIGHBORS,
  borderBrazilSupport, isBrazilBorder
} from '../assets/linguas-fronteira-brasil.js';
import {
  WORLD_LANGUAGES, searchLanguages, freeLanguage, promptLanguageName, multiReport
} from '../assets/multilingue.js';

// Fronteira do Brasil: 10 vizinhos, oficiais/crioulos/sinais e
// indígenas/regionais transfronteiriças embutidas; inventário
// completo dos vizinhos NÃO fingido (ISO inteiro + campo livre).
assert.deepEqual(BRAZIL_BORDER_NEIGHBORS, [
  'Guiana Francesa', 'Suriname', 'Guiana', 'Venezuela', 'Colômbia',
  'Peru', 'Bolívia', 'Paraguai', 'Argentina', 'Uruguai'
]);
assert.ok(BRAZIL_BORDER_LANGUAGES.length >= 100,
  `línguas da fronteira embutidas: ${BRAZIL_BORDER_LANGUAGES.length}`);
assert.equal(new Set(BRAZIL_BORDER_LANGUAGES.map(l => l.code)).size,
  BRAZIL_BORDER_LANGUAGES.length, 'sem código duplicado');
for (const neighbor of BRAZIL_BORDER_NEIGHBORS)
  assert.ok(BRAZIL_BORDER_LANGUAGES.some(l => l.countries.includes(neighbor)),
    `${neighbor} representado`);
const tsv = readFileSync(new URL('../assets/data/iso639-3-mundo.tsv', import.meta.url), 'utf8');
const isoCodes = new Set(tsv.split('\n').map(l => l.split('\t')[0]));
for (const l of BRAZIL_BORDER_LANGUAGES) {
  assert.ok(l.code.length === 2 || isoCodes.has(l.code), `${l.code} fora do ISO local`);
  assert.equal(l.borderBrazil, true);
  assert.equal(l.speakerReviewRequired, true, `${l.code}: revisão de falante nomeada`);
  assert.ok(WORLD_LANGUAGES.some(w => w.code === l.code && w.borderBrazil),
    `${l.code} selecionável com metadado de fronteira`);
}
assert.equal(WORLD_LANGUAGES.length, 604);
assert.equal(new Set(WORLD_LANGUAGES.map(l => l.code)).size, WORLD_LANGUAGES.length);

// Busca por língua, país e fronteira, sem acento.
for (const [q, code] of [['sranan', 'srn'], ['saramacano', 'srm'], ['ndyuka', 'djk'],
  ['wayuu', 'guc'], ['warao', 'wba'], ['shipibo', 'shp'], ['awajun', 'agr'],
  ['ayoreo', 'ayo'], ['nivacle', 'cag'], ['wichi', 'mzh'], ['toba qom', 'tob'],
  ['plautdietsch', 'pdt'], ['sinais uruguai', 'ugy'], ['suriname', 'srn'],
  ['paraguai', 'ayo'], ['bolivia', 'quh'], ['fronteira', 'srn']])
  assert.ok(searchLanguages(q).some(l => l.code === code), `${q} -> ${code}`);
assert.equal(freeLanguage('sranan tongo').code, 'srn');
assert.match(promptLanguageName(searchLanguages('sranan')[0]), /srn/);

// Honestidade: catálogo/busca/prompt não é qualidade provada.
const sup = borderBrazilSupport('srn');
assert.equal(sup.speakerReviewRequired, true);
assert.deepEqual(sup.countries, ['Suriname']);
assert.match(sup.note, /falante/);
assert.equal(borderBrazilSupport('ja'), null);
assert.ok(isBrazilBorder('ayo') && !isBrazilBorder('ja'));
const report = multiReport({ bookName: 'livro', rows: [{ lang: searchLanguages('ayoreo')[0], status: 'pronta' }] });
assert.match(report, /fronteira do Brasil/);
assert.match(report, /revisão de falante/);
console.log(`linguas-fronteira-brasil ok — ${BRAZIL_BORDER_LANGUAGES.length} da fronteira, catálogo ${WORLD_LANGUAGES.length}, 10 vizinhos, revisão de falante nomeada`);
