// Externa aprofundada v167: licencas ORT/WebLLM/Real-ESRGAN,
// download revoke curto demais, identidade checkpoint x appVersion.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { downloadOnDemand } from '../assets/basico.js';
import { mangaDrawnPageIdentity, mangaDrawnCheckpointValido }
  from '../assets/checkpoint-desenho.js';
import { UPSCALE_IA } from '../assets/upscale-ia.js';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// 1. Creditos completos: o que o codigo carrega consta com versao.
const lic = ler('THIRD-PARTY-LICENSES.md');
assert.match(lic, /Real-ESRGAN animevideov3[^\n]*BSD-3-Clause/,
  'Real-ESRGAN creditado BSD-3');
assert.match(lic, /ONNX Runtime Web 1\.25\.1[^\n]*MIT/,
  'ORT 1.25.1 creditado MIT');
assert.match(lic, /WebLLM[^\n]*0\.2\.89/, 'WebLLM 0.2.89 creditado');
assert.match(lic, /WebLLM[^\n]*0\.2\.79/, 'WebLLM 0.2.79 continua');
assert.match(UPSCALE_IA.licenca, /ONNX Runtime Web 1\.25\.1 MIT/,
  'upscale nomeia ORT real, nao generico');

// 2. Revoke de download: nunca 4s; piso 60s, cresce com bytes, teto.
async function prazoRevoke(bytes) {
  let ms = null;
  const r = await downloadOnDemand(
    { name: 'x.txt', type: 'text/plain', data: new Uint8Array(bytes).fill(97) },
    { createUrl: () => 'blob:fake', revokeUrl: () => {}, trigger: () => {},
      yieldFn: async () => {}, schedule: (fn, m) => { ms = m; } });
  assert.equal(r.bytes, bytes);
  return ms;
}
assert.ok(await prazoRevoke(80) >= 60000, 'download pequeno piso 60s');
const grande = await prazoRevoke(60 * 1024 * 1024);
assert.ok(grande > 60000 && grande <= 600000,
  'download grande espera mais, com teto: ' + grande);
for (const f of ['assets/basico.js', 'assets/app.js', 'assets/link-manga.js'])
  assert.doesNotMatch(ler(f), /revokeObjectURL\([^)]*\), ?4000\)/,
    f + ' sem revoke de 4s em download');

// 3. Identidade desenho: appVersion nao invalida checkpoint valido;
//    pipeline/engineRev/conteudo continuam mandando. Legado recente
//    (hash com versao antiga) migra; legado velho demais redesenha.
const page = { name: 'p43.jpg', size: 12345 };
const bubbles = [{ text: 'JP', translation: 'PT', type: 'fala',
  bbox: { x0: 1, y0: 2, x1: 30, y1: 40 } }];
const id166 = mangaDrawnPageIdentity(page, bubbles, { appVersion: '1.2.166' });
const id168 = mangaDrawnPageIdentity(page, bubbles, { appVersion: '1.2.169' });
assert.equal(id166.hash, id168.hash,
  'mesmo desenho, versao do app diferente = mesma identidade');
const qcPass = { qcExecutado: true, untranslated: 0, qcFinalResiduo: 0,
  detectorPosRemocao: 0, foraMascaraAlterados: 0, coberturaMascara: true,
  residuoJapones: 0, redeBalaoReleitura: 'ligada', japonesAvaliado: true,
  gate: 'PASS' };
const hitLegado = hash => ({ schema: 2, qc: qcPass,
  identity: { hash, pipelineVersion: id168.pipelineVersion,
    engineRev: id168.engineRev, page: id168.page },
  data: new Uint8Array([1]), width: 10, height: 10,
  bubbles: [{}], reportPage: [] });
assert.ok(id166.hashComVersao && id166.hashComVersao !== id166.hash,
  'hash legado com versao nomeado');
assert.equal(mangaDrawnCheckpointValido(
  hitLegado(id166.hashComVersao), id168, 1), true,
  'checkpoint v166 reaproveita na v168 sem redesenhar');
const idOutra = mangaDrawnPageIdentity(page,
  [{ ...bubbles[0], translation: 'OUTRA' }], { appVersion: '1.2.166' });
assert.equal(mangaDrawnCheckpointValido(
  hitLegado(idOutra.hashComVersao), id168, 1), false,
  'traducao diferente nao reaproveita nem legado');
const id140 = mangaDrawnPageIdentity(page, bubbles, { appVersion: '1.2.140' });
assert.equal(mangaDrawnCheckpointValido(
  hitLegado(id140.hashComVersao), id168, 1), false,
  'legado fora da janela de migracao redesenha (seguro)');
assert.equal(mangaDrawnCheckpointValido(hitLegado(id168.hash), id168, 1), true);
console.log('externa-aprofundada-168 ok');
