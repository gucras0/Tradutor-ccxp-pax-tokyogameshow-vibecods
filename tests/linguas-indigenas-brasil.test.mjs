import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  BRAZIL_INDIGENOUS_LANGUAGES, BRAZIL_INDIGENOUS_CENSUS,
  indigenousBrazilSupport, isBrazilIndigenous
} from '../assets/linguas-indigenas-brasil.js';
import {
  WORLD_LANGUAGES, searchLanguages, freeLanguage, promptLanguageName, multiReport
} from '../assets/multilingue.js';

// Catálogo brasileiro embutido: subconjunto honesto, códigos ISO 639-3
// conferidos contra o TSV local; Censo 2022 contou 295 línguas — o
// embutido não finge ser as 295 (ISO inteiro preguiçoso + campo livre).
assert.equal(BRAZIL_INDIGENOUS_CENSUS.languages, 295);
assert.equal(BRAZIL_INDIGENOUS_CENSUS.ethnicities, 391);
assert.ok(BRAZIL_INDIGENOUS_LANGUAGES.length >= 80,
  `catálogo indígena brasileiro embutido: ${BRAZIL_INDIGENOUS_LANGUAGES.length}`);
assert.equal(new Set(BRAZIL_INDIGENOUS_LANGUAGES.map(l => l.code)).size,
  BRAZIL_INDIGENOUS_LANGUAGES.length, 'sem código duplicado');
const tsv = readFileSync(new URL('../assets/data/iso639-3-mundo.tsv', import.meta.url), 'utf8');
const isoCodes = new Set(tsv.split('\n').map(l => l.split('\t')[0]));
for (const l of BRAZIL_INDIGENOUS_LANGUAGES) {
  assert.ok(isoCodes.has(l.code), `${l.code} fora do ISO 639-3 local`);
  assert.equal(l.indigenousBrazil, true);
  assert.equal(l.speakerReviewRequired, true, `${l.code}: revisão de falante é obrigatória no rótulo`);
  assert.ok(WORLD_LANGUAGES.some(w => w.code === l.code), `${l.code} selecionável no catálogo`);
}
assert.equal(new Set(WORLD_LANGUAGES.map(l => l.code)).size, WORLD_LANGUAGES.length);

// Kayapó do cacique Raoni: nome próprio, código e busca por apelido.
const kayapo = searchLanguages('kayapo')[0];
assert.equal(kayapo.code, 'txu');
assert.match(kayapo.ptName, /mebêngôkre/i);
assert.equal(searchLanguages('mebengokre')[0].code, 'txu');
assert.equal(searchLanguages('caiapó')[0].code, 'txu');
assert.equal(searchLanguages('raoni')[0].code, 'txu');
assert.equal(freeLanguage('kayapó').code, 'txu');
assert.equal(freeLanguage('mebêngôkre').code, 'txu');
assert.match(promptLanguageName(kayapo), /txu/);

// Maiores do Censo e famílias diversas acháveis sem acento.
for (const [q, code] of [['tikuna', 'tca'], ['guajajara', 'gub'], ['kaingang', 'kgp'],
  ['yanomami', 'wca'], ['huni kuin', 'cbs'], ['tukano', 'tuo'], ['baniwa', 'bwi'],
  ['xavante', 'xav'], ['munduruku', 'myu'], ['macuxi', 'mbc'], ['wapichana', 'wap'],
  ['terena', 'ter'], ['kisedje', 'suy'], ['yudja', 'jur'], ['kokama', 'cod']])
  assert.ok(searchLanguages(q).some(l => l.code === code), `${q} -> ${code}`);

// Honestidade: catálogo/busca/prompt não é qualidade provada; NLLB
// local só tem guarani (grn) desta lista, o resto é IA da pessoa +
// glossário/referência + revisão de falante.
const sup = indigenousBrazilSupport('txu');
assert.equal(sup.speakerReviewRequired, true);
assert.equal(sup.nllbLocal, false);
assert.match(sup.note, /falante/);
assert.equal(indigenousBrazilSupport('grn').nllbLocal, true);
assert.equal(indigenousBrazilSupport('en'), null);
assert.ok(isBrazilIndigenous('txu') && !isBrazilIndigenous('en'));
const report = multiReport({ bookName: 'livro', rows: [{ lang: kayapo, status: 'pronta' }] });
assert.match(report, /revisão de falante/);
console.log(`linguas-indigenas-brasil ok — ${BRAZIL_INDIGENOUS_LANGUAGES.length} embutidas, catálogo ${WORLD_LANGUAGES.length}, Kayapó txu achável, revisão de falante nomeada`);
