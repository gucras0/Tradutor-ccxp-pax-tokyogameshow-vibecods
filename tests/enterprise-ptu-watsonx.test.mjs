import assert from 'node:assert/strict';
import fs from 'node:fs';
import { enterprisePlan, batchJsonl, parseBatchResults, consensusInspector, expertReport } from '../assets/api.js?v=1.1.155';
import { stripProviderHint, detectProvider, watsonEndpoint, WATSON_REGIONS } from '../assets/providers.js?v=1.1.155';
import { cleanForm } from '../assets/basico.js?v=1.1.155';

// Sem enterprise: teto de varejo intacto.
assert.deepEqual(enterprisePlan({ keys: 1 }), { cap: 4, concurrency: 4, aimdCap: 4, aimdStart: 2 });
assert.equal(enterprisePlan({ keys: 9, concurrency: 99 }).concurrency, 12); // 1.1.140 teto multi-chave
// Enterprise opt-in: teto 16, AIMD começa 4; vazão é da conta, não prometida.
assert.deepEqual(enterprisePlan({ enterprise: true, keys: 1 }), { cap: 16, concurrency: 8, aimdCap: 16, aimdStart: 8 });
assert.equal(enterprisePlan({ enterprise: true, keys: 4 }).concurrency, 16);
assert.equal(enterprisePlan({ enterprise: true, keys: 1, concurrency: 99 }).concurrency, 16);

// Sharding watsonx: região por chave, pool distribui entre regiões.
assert.ok(WATSON_REGIONS.includes('eu-de') && WATSON_REGIONS.includes('jp-tok'));
assert.equal(watsonEndpoint('eu-de'), 'https://eu-de.ml.cloud.ibm.com');
assert.equal(watsonEndpoint('xx-zz'), 'https://us-south.ml.cloud.ibm.com');
const eu = stripProviderHint('watson:eu-de:CHAVE1');
assert.equal(eu.provider, 'watson'); assert.equal(eu.key, 'CHAVE1');
assert.equal(eu.endpoint, 'https://eu-de.ml.cloud.ibm.com');
assert.equal(stripProviderHint('watsonx:jp-tok:CHAVE2').endpoint, 'https://jp-tok.ml.cloud.ibm.com');
assert.equal(detectProvider('watson:eu-de:CHAVE1'), 'watson');
assert.equal(stripProviderHint('watson:CHAVE3').key, 'CHAVE3'); // sem região: us-south padrão do provedor

// Batch JSONL: só parte que falta, custom_id parte-N, volta parseada.
const project = { glossary: [], parts: [{ source: 'Primeira página.', translation: 'First page.' }, { source: 'Segunda página.' }, { source: 'Terceira página.' }] };
const jsonl = batchJsonl(project, { model: 'ibm/granite-3-3-8b-instruct', targetLanguage: 'inglês' });
const lines = jsonl.trim().split('\n').map(l => JSON.parse(l));
assert.equal(lines.length, project.parts.length - 1);
assert.ok(lines.every(l => /^parte-\d+$/.test(l.custom_id) && l.method === 'POST' && l.body.model.includes('granite')));
const back = parseBatchResults([
  JSON.stringify({ custom_id: 'parte-2', response: { body: { choices: [{ message: { content: 'Second page.' } }] } } }),
  'linha quebrada', JSON.stringify({ custom_id: 'parte-1', text: 'First page.' })
].join('\n'));
assert.deepEqual(back, [{ part: 1, text: 'First page.' }, { part: 2, text: 'Second page.' }]);

// Tela: checkbox desligado por padrão, formulário guarda, auditoria registra.
const index = fs.readFileSync('index.html', 'utf8');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(index.includes('id="enterprise"') && !index.includes('id="enterprise" type="checkbox" checked'));
assert.ok(index.includes('a vazão é a da sua conta'), 'sem promessa de vazão');
assert.equal(cleanForm({ enterprise: true }).enterprise, true);
assert.ok(basico.includes("enterprise: !!enterprise") && basico.includes('enterprisePtu'));
assert.ok(!basico.includes('lote-batch.jsonl'), 'batchJsonl fora das saídas 1.1.82');
// Inspetor: placar + outlier, eleito é o medoide.
const insp = consensusInspector([
  'Rescisão por justa causa conforme Artigo 40 do Código do Trabalho.',
  'Rescisão por justa causa com base no Artigo 40 do Código do Trabalho.',
  'Liberação de negócios por regra número quarenta qualquer.']);
assert.notEqual(insp.chosenIndex, 2);
assert.equal(insp.candidates[insp.chosenIndex].chosen, true);
assert.equal(insp.candidates[2].outlier, true);
// Laudo: método, hashes, métricas, limite TPIC dito.
const laudo = expertReport({ geradoEm: '2026-12-09', provedor: 'watson', modelo: 'ibm/granite-3-3-8b-instruct',
  linguas: ['português brasileiro'], termosGlossario: 43, falhas: [],
  metadados: { versao: '1.1.23', modo: 'juramentado', notas: ['x'] },
  entradas: [{ nome: 'original.pdf', bytes: 10, sha256: 'a'.repeat(64) }],
  saidas: [{ nome: 'traduzido.pdf', bytes: 12, sha256: 'b'.repeat(64) }],
  metricas: { parts: 3, attempted: 3, firstPassRate: 100, repairCalls: 0, wallMs: 900, criticalParts: 1, narrativeParts: 2 } });
assert.ok(laudo.includes('a'.repeat(64)) && laudo.includes('Cadeia de custódia'));
assert.ok(laudo.includes('não é certidão') && laudo.includes('validar.html'));
assert.ok(basico.includes('laudo-pericial.md'));
// Página pública de validação: local, sem envio, aceita #verify.
const validar = fs.readFileSync('validar.html', 'utf8');
assert.ok(validar.includes('sha256Hex') && validar.includes('file.slice(') && validar.includes("params.get('verify')"), 'hash incremental em blocos (Q-001), sem ler arquivo inteiro');
assert.ok(!validar.includes('fetch('), 'validação não envia nada');
assert.ok(index.includes('validar.html'));
assert.ok(fs.readFileSync('sw.js', 'utf8').includes('validar.html'), 'offline no shell completo');
console.log('enterprise-ptu-watsonx OK');
