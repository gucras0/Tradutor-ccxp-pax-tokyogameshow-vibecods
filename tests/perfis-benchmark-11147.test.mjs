import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parsePdfJsonConfig, resolvePdfProfileOptions, savePdfProfileConfig
} from '../assets/perfis-pdf.js';
import { runOpenBenchmark } from '../tools/benchmark-aberto.mjs';

const t0 = performance.now();
const __dirname = dirname(fileURLToPath(import.meta.url));

// auto sem JSON não força nada (padrão atual intacto).
assert.deepEqual(resolvePdfProfileOptions('auto', '').options, {});

// 1) JSON invalido nao quebra o fluxo; chave perigosa fora da whitelist e ignorada.
const bad = parsePdfJsonConfig('{quebrado');
assert.equal(bad.ok, false);
assert.deepEqual(bad.options, {});

const sec = resolvePdfProfileOptions('grafica', JSON.stringify({
  minFontSize: 2, pureBlack: false,
  keepOriginalArt: true, restricted: false, creditFooterMode: 'all'
}));
assert.equal(sec.jsonOk, true);
assert.equal(sec.options.minFontSize, 6);
assert.equal(sec.options.pureBlack, false);
assert.equal('keepOriginalArt' in sec.options, false);
assert.equal('restricted' in sec.options, false);
assert.ok(sec.ignoredKeys.includes('keepOriginalArt') && sec.ignoredKeys.includes('restricted'));

// grafica e booklet separados (discordância da assistente conferida).
assert.equal(resolvePdfProfileOptions('grafica', '').options.bleedMm, 3);
assert.equal(resolvePdfProfileOptions('booklet', '').options.imposition, 'booklet');

// 2) Perfil juramentada-tp traz aviso da Lei 14.195/2021 e liga swornPageNumbers.
const jur = resolvePdfProfileOptions('juramentada-tp', '');
assert.equal(jur.options.swornPageNumbers, true);
assert.ok(jur.notice.includes('14.195/2021'));

// 3) Missao nao grava preferencia em storage.
const mem = { m: new Map(), setItem(k, v) { this.m.set(k, v); }, getItem(k) { return this.m.get(k) || null; } };
assert.equal(savePdfProfileConfig(mem, { profileId: 'digital', rawJson: '{}' }, { mission: true }), false);
assert.equal(savePdfProfileConfig(mem, { profileId: 'digital', rawJson: '{}' }, { mission: false }), true);

// api.js repassa whitelist ao render (patch cru seria no-op fora profile).
const apiSrc = readFileSync(resolve(__dirname, '../assets/api.js'), 'utf8');
assert.ok(apiSrc.includes("for (const k of ['minFontSize','reflow','mirroredMargins','spineGutter','bleedMm','cropMarks','pureBlack','columns','headerText'])"));

// 4) Benchmark aberto deterministico passa nas 4 fixtures sem rede/chave.
const bench = await runOpenBenchmark();
assert.equal(bench.fixtures.length, 4);
for (const row of bench.fixtures) {
  assert.equal(row.qaOk, true, `QA falhou em ${row.id}`);
  assert.equal(row.collisions, 0, `Colisao em ${row.id}`);
  assert.equal(row.preflightErrors, 0, `Erro preflight em ${row.id}`);
  assert.equal(row.englishResidue, 0, `Ingles vazado em ${row.id}`);
}

// 5) Carga inicial KISS intacta: perfis-pdf fora de CORE_ESSENTIAL no sw.js.
const swSrc = readFileSync(resolve(__dirname, '../sw.js'), 'utf8');
const coreBlock = swSrc.slice(swSrc.indexOf('const CORE_ESSENTIAL'), swSrc.indexOf('const CORE ='));
assert.ok(!coreBlock.includes('perfis-pdf'));
assert.ok(swSrc.includes("'perfis-pdf'"));

console.log(`perfis-benchmark-11147 ok (${Math.round(performance.now() - t0)}ms local, nao Android)`);
