import assert from 'node:assert';
import { compararHipoteses, validarRevisao } from '../assets/nllb-qwen-cascata.js';
import { manifestoPreservacao, validarManifestoPreservacao, proximoEventoCustodia } from '../assets/integridade-local.js';
import { rotaLingua } from '../assets/rota-linguas.js';

// Fenda dupla classica: hipoteses comparadas, divergencia critica
// vai para revisao humana; digitos orientais contam igual.
const ok = compararHipoteses({ fonte:'Em 03/04/2026, Ana levou ۱۲ caixas.',
  nllb:'On 03/04/2026, Ana took 12 boxes.', qwen:'On 03/04/2026, Ana took 12 boxes.' });
assert.equal(ok.concorda, true); assert.equal(ok.acao, 'seguir');
const div = compararHipoteses({ fonte:'Em 03/04/2026, Ana levou 12 caixas.',
  nllb:'On 03/04/2026, Ana took 12 boxes.', qwen:'On 04/03/2026, Ana took 21 boxes.' });
assert.equal(div.concorda, false); assert.equal(div.acao, 'revisao-humana');
assert.ok(div.divergencias.some(d=>d.tipo==='data'));
assert.ok(div.divergencias.some(d=>d.tipo==='numero'));
assert.equal(validarRevisao('۱۲','12','12','urdu').ok, true, 'digito oriental nao e numero perdido');
assert.equal(rotaLingua('sindi').rtl, true);
assert.equal(rotaLingua('sindhi').rtl, true);
assert.equal(rotaLingua('balúchi').rtl, true);

// Preservacao: original imutavel por hash, derivado separado,
// custodia encadeada, sem nome de arquivo/pessoa no manifesto.
const H='a'.repeat(64), H2='b'.repeat(64);
const m = manifestoPreservacao({ original:{bytes:10,sha256:H,capturadoEm:'2026-12-25T11:13:00-03:00',fonte:'captura-local',versaoApp:'1.2.60'},
  derivados:[{tipo:'traducao-ia',sha256:H2,baseSha256:H,motor:'nllb+qwen',modelo:'local',versao:'1.2.60',criadoEm:'2026-12-25T11:14:00-03:00'}],
  redacao:'declarada', acesso:'local-restrito' });
assert.equal(validarManifestoPreservacao(m).ok, true);
assert.equal(JSON.stringify(m).includes('nomeArquivo'), false);
const e1 = await proximoEventoCustodia(null,{acao:'captura',ator:'pseudonimo',em:'2026-12-25T11:13:00-03:00',sha256:H});
const e2 = await proximoEventoCustodia(e1,{acao:'traducao-ia',ator:'motor-local',em:'2026-12-25T11:14:00-03:00',sha256:H2});
assert.equal(e2.prevHash, e1.hash); assert.match(e2.hash,/^[0-9a-f]{64}$/);
assert.equal(validarManifestoPreservacao({...m,derivados:[{tipo:'traducao-ia',sha256:H2,baseSha256:'c'.repeat(64)}]}).ok,false);
console.log('fenda-preservacao-1286: concordancia, RTL, manifesto e custodia');
