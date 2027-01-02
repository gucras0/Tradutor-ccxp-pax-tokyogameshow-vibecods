import assert from 'node:assert/strict';
import { buildTicket } from '../assets/basico.js';
import { classificacaoTicket } from '../assets/sensores-ticket.js';

// Mega patch tickets: grupos repetidos viram classificação factual
// no corpo (fato/estado/interpretação/prova faltante), sem fechar
// ticket, sem inventar causa, sem transformar estado em defeito.
const casos = [
  ['STATE_CLEAN', /estado limpo/i, /defeito não provado/i],
  ['STATE_USER_STOPPED', /parada da pessoa/i, /não é morte súbita/i],
  ['STATE_GUARDADO_RETOMAR', /retomada/i, /causa.*não medida/i],
  ['ERR_SUDDEN_DEATH', /interrupção/i, /causa.*não medida/i],
  ['ERR_UNTRANSLATED_COPY', /tradução idêntica/i, /needs_review/i],
  ['ERR_STALE_CACHE', /cache velho/i, /não usar.*silenciosamente|descartar/i],
  ['ERR_SCAN_NO_OCR', /OCR/i, /não medido|reprodu/i],
  ['NO_PROOF', /sem prova/i, /reprodu/i],
];
for (const [code, grupo, prova] of casos) {
  const t = classificacaoTicket('DIAG: v=x|code=' + code, {});
  assert.match(t, new RegExp('código: ' + code), code);
  assert.match(t, grupo, code);
  assert.match(t, prova, code);
  assert.match(t, /Prova faltante:/, code);
}
// Quota: sinal medido entra como fato, escopo não se inventa.
const q = classificacaoTicket('DIAG: code=ERR_PARTIAL_SESSION',
  { sinais: { erros429: 3, quotaExcedida: 1 } });
assert.match(q, /sessão parcial/i);
assert.match(q, /429=3/);
assert.match(q, /checkpoint/i);
// Código desconhecido/lixo não vira diagnóstico inventado.
const x = classificacaoTicket('DIAG: code=<script>', {});
assert.match(x, /não classificado/i);
assert.ok(!x.includes('<script>'));
// Ligado no buildTicket real, uma vez só, sem placeholder.
const t = buildTicket({ version: '1.2.167',
  stage: 'Guardado (não está rodando): tradução interrompida na página 43 de 55; aperte Retomar.',
  sensores: { contexto: { estadoGuardado: 'incompleto' },
    progresso: { paginas: 55, partesTotal: 55, partesProntas: 42 } } });
assert.equal((t.body.match(/Classificação automática/g) || []).length, 1);
assert.match(t.body, /STATE_GUARDADO_RETOMAR/);
assert.ok(!t.body.includes('(descreva aqui'));
console.log('ticket-classificacao-grupos-167 ok');
