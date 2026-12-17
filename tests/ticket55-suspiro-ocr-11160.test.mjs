// Ticket #55 (23:46, íntegro): print 23:45 mostrava OCR local
// "página inteira 9 de 14 (página 188)", aba reabriu e o ticket veio
// prepare 0/0, version=?, DIAG NO_PROOF, prova guardada duplicada.
// Causas: flush apagava a versão; breathFromStage não reconhecia a
// etapa do scan nem "página inteira X de Y"; partsDone/symptom liam
// {version, idx:num} mas o registro real é {v, idx:'9/14', index};
// buildTicket duplicava linhas de prova/ocr já presentes na cauda.
import assert from 'node:assert/strict';
import { createLastBreath, parseLastBreath } from '../assets/terminal.js';
import { breathStageInfo, partsDoneForTicket, symptomCode, buildTicket }
  from '../assets/basico.js';

// flush preserva versão (heartbeat roda a cada 5s na rodada)
const store = {};
const storage = { getItem: k => store[k] || null,
  setItem: (k, v) => { store[k] = v; }, removeItem: k => delete store[k] };
const breath = createLastBreath({ storage, version: '1.1.160', runId: 'r55' });
breath.mark('extract', 9, 14, { force: true });
breath.flush();
const rec = parseLastBreath(store['tradutor-ultimo-suspiro']);
assert.equal(rec.v, '1.1.160', 'flush não apaga a versão');
assert.equal(rec.step, 'extract');
assert.equal(rec.idx, '9/14');

// etapa real do print/ticket #55
assert.deepEqual(
  breathStageInfo('Lendo página escaneada neste aparelho…',
    'página inteira 9 de 14 (64% do scan, página 188) · página pronta fica guardada'),
  { step: 'extract', index: 9, total: 14 });
assert.deepEqual(
  breathStageInfo('Livro escaneado detectado — lendo as páginas automaticamente…',
    '14 página(s) sem texto ou com camada parcial; lendo 1ª página neste aparelho'),
  { step: 'extract', index: 0, total: 0 });
assert.equal(breathStageInfo('Traduzindo…', '288 páginas').step, 'translate');

// formato real do registro conta partes e classifica
assert.equal(partsDoneForTicket({ lastBreath: rec }), 9);
assert.equal(symptomCode({}, { version: '1.1.160', lastBreath: rec }),
  'ERR_SUDDEN_DEATH');
// Varredura 17/12/2026: página nova com suspiro antigo não é stale;
// a morte súbita continua nomeada (falso positivo corrigido).
assert.equal(symptomCode({}, { version: '1.1.176', lastBreath: rec }),
  'ERR_SUDDEN_DEATH');
assert.equal(symptomCode({}, { version: '1.1.150', lastBreath: rec }),
  'ERR_STALE_CACHE');
assert.equal(symptomCode({}), 'NO_PROOF');

// prova guardada não duplica no corpo do ticket
const proof = 'prova da ordem (guardada da sessão anterior, v1.1.147): pages=22 ready=5';
const t = buildTicket({ version: '1.1.160', lastBreath: rec,
  unifiedLog: [proof, '[23:46:40] último suspiro: extract 9/14'].join('\n') });
assert.equal(t.body.split('\n').filter(l => l.includes('prova da ordem')).length, 1);
assert.ok(t.body.includes('code=ERR_SUDDEN_DEATH'));
assert.ok(t.body.includes('step=extract idx=9/14'));
assert.ok(t.body.includes('version=1.1.160'));
console.log('ticket55: suspiro OCR, versão, DIAG e prova sem duplicar ok');
