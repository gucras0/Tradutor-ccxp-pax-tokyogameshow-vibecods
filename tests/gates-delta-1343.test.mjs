// SPDX-License-Identifier: AGPL-3.0-only
// Delta 5 modulos externos (26/12/2026): carimbos anti-evidencia-velha,
// config de decisoes null fail-closed, escopo lab/device, ordem de
// publicacao como ENTRADA, temperatura sem metodo bloqueia.
// Fixtures sinteticas: teste verde prova o cadeado, nao o campo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarLedgerGates } from '../assets/gates-g31-g33.js';
import { decisoes, limiares } from '../assets/config-decisoes.js';

const LIM = { ...limiares, pagesEsperadas: 1, overflowMax: 0,
  whitelistJapones: [],
  qcMax: Object.fromEntries(Object.keys(limiares.qcMax).map(k => [k, 0])) };
const DEC = { ...decisoes, mapaGates: 'v88-g34-publicacao-g35-campo',
  motorG32: 'wasm-fixture', ordemPublicacao: 'ORDEM-SINTETICA' };
const SHA = 'SHA-FIXTURE', IN = 'INPUT-FIXTURE';
const base = { codeSha: SHA, inputHash: IN, limiaresUsados: LIM };
const mk = (lim = LIM, dec = DEC) =>
  criarLedgerGates({ codeSha: SHA, inputHash: IN, limiares: lim, decisoes: dec });
const comL = (ev, L) => ({ ...ev, limiaresUsados: L });

const EV31 = { ...base, qwenAccepted: true, geometriaAlteradaPorIA: false,
  irValid: true, latexUnsafe: false, provenanceMissing: false };
const EV32 = { ...base, scope: 'device', texOk: true, pdfBytes: 1234,
  paginasEntrada: 1, paginasPdf: 1, overflow: false, fontMissing: false };
const EV33 = { ...base, preflightOk: true, rasterQcOk: true, bleedOk: true,
  trimBleedBoxOk: true, mobileField: true,
  qc: { whitelist: [], ...Object.fromEntries(Object.keys(LIM.qcMax).map(k => [k, 0])) } };
const EV34 = { ...base, actionsOk: true, pagesOk: true, commitSha: 'abc',
  actionsSha: 'abc', pagesSha: 'abc', versaoEsperada: '1.2.93',
  versaoRemota: '1.2.93' };
const EV35 = { ...base, aparelhoNomeado: true, campoFrio: true,
  paginaLimpa: true, palavraGustavo: true, device: 'Moto G15',
  temperature: 'NOT_MEASURED', battery: 80, pages: 1, success: 1,
  failed: 0, overflow: 0, japanese_residue: 0 };

const ate = (l, n) => {
  const evs = [EV31, EV32, EV33, EV34, EV35];
  for (let i = 0; i < n; i++) assert.equal(l.pass('G3' + (i + 1), evs[i]).ok, true, 'G3' + (i + 1));
};

// config real: preenchida pela ordem do Gustavo 26/12/2026
// ("nao bloqueei nada"), congelada; pagesEsperadas por documento.
assert.equal(decisoes.mapaGates, 'g34-publicacao-verificada-g35-campo-palavra');
assert.equal(decisoes.motorG32, 'wasm-texlyre-busytex-xelatex');
assert.match(decisoes.ordemPublicacao, /nao bloqueei nada/);
assert.equal(limiares.pagesEsperadas, null);
assert.deepEqual([...limiares.whitelistJapones], ['onomatopeia-legenda-numerada-rodape']);
assert.ok(Object.values(limiares.qcMax).every(v => v === 0 || v === 2));
assert.throws(() => { decisoes.mapaGates = 'x'; });

// ordem da cadeia e carimbos
assert.match(mk().pass('G32', EV32).reason, /PRE_REQUISITO_ABERTO:G31/);
assert.equal(mk().pass('G31', { ...EV31, codeSha: 'VELHO' }).reason, 'SHA_DIVERGENTE');
assert.equal(mk().pass('G31', { ...EV31, inputHash: 'VELHO' }).reason, 'INPUT_DIVERGENTE');
assert.equal(mk().pass('G31',
  { ...EV31, limiaresUsados: { ...LIM, overflowMax: 99 } }).reason, 'LIMIARES_POS_HOC');
assert.equal(mk().pass('G99', EV31).reason, 'GATE_DESCONHECIDO');

// limiar null sintetico fail-closed: G31 passa, G32/G33 nao
// (config real foi preenchida pela ordem do Gustavo 26/12/2026)
{
  const NULOS = { pagesEsperadas: null, overflowMax: null,
    whitelistJapones: null,
    qcMax: Object.fromEntries(Object.keys(limiares.qcMax).map(k => [k, null])) };
  const l = mk(NULOS, DEC);
  assert.equal(l.pass('G31', comL(EV31, NULOS)).ok, true);
  assert.match(l.pass('G32', comL(EV32, NULOS)).reason, /LIMIARES_NAO_PRE_REGISTRADOS/);
  const LIM2 = { ...LIM, qcMax: NULOS.qcMax };
  const l2 = mk(LIM2, DEC);
  assert.equal(l2.pass('G31', comL(EV31, LIM2)).ok, true);
  assert.equal(l2.pass('G32', comL(EV32, LIM2)).ok, true);
  assert.match(l2.pass('G33', comL(EV33, LIM2)).reason, /LIMIARES_NAO_PRE_REGISTRADOS/);
  assert.equal(l2.pronto(), false);
}

// escopo: lab compila mas nao alimenta arte final/campo
{
  const l = mk(); l.pass('G31', EV31);
  assert.equal(l.pass('G32', { ...EV32, scope: 'lab' }).ok, true);
  assert.equal(l.pass('G33', EV33).reason, 'G32_ESCOPO_LAB_NAO_VALE_CAMPO');
  const l2 = mk(); l2.pass('G31', EV31);
  assert.equal(l2.pass('G32', { ...EV32, scope: undefined }).reason, 'ESCOPO_INVALIDO');
}

// ordem de publicacao e ENTRADA do G34; ledger nao publica
{
  const l = mk(LIM, { ...DEC, ordemPublicacao: null });
  ate(l, 3);
  assert.equal(l.pass('G34', EV34).reason, 'ORDEM_DE_PUBLICACAO_AUSENTE');
  assert.equal(typeof mk().publish, 'undefined');
  assert.equal(typeof mk().publicar, 'undefined');
}

// campo: temperatura sem metodo, contagem, aparelho
{
  const l = mk(); ate(l, 4);
  assert.equal(l.pass('G35', { ...EV35, temperature: 41 }).reason,
    'TEMPERATURA_SEM_METODO');
  assert.equal(l.pass('G35', { ...EV35, success: 2 }).reason,
    'CONTAGEM_INCONSISTENTE');
  assert.equal(l.pass('G35', { ...EV35, device: 'desktop' }).reason,
    'DEVICE_ERRADO');
  assert.equal(l.pass('G35', EV35).ok, true);
  assert.equal(l.pronto(), true);
  assert.deepEqual(l.status(),
    { G31: 'PASS', G32: 'PASS', G33: 'PASS', G34: 'PASS', G35: 'PASS' });
}

// whitelist divergente bloqueia G33
{
  const l = mk(); ate(l, 2);
  assert.equal(l.pass('G33',
    { ...EV33, qc: { ...EV33.qc, whitelist: ['sfx'] } }).reason,
    'WHITELIST_DIVERGENTE');
}

// SW + licencas com o modulo novo
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.ok(sw.includes("'config-decisoes'"), 'SW MODULES config-decisoes');
const lic = readFileSync(new URL('../licencas-js.html', import.meta.url), 'utf8');
assert.ok(lic.includes('assets/config-decisoes.js'), 'licencas config-decisoes');

console.log('gates-delta-1343: ok');
