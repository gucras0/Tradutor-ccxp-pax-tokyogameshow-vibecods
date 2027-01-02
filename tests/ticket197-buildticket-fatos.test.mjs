import assert from 'node:assert/strict';
import { buildTicket } from '../assets/basico.js';

// Ticket #197: buildTicket deixava tried/happened/expected como
// "(descreva aqui)" mesmo com fatos guardados no sistema (v1.2.167,
// página 43/55, OCR, estado guardado). Fato guardado preenche;
// causa da interrupção NÃO se inventa.
const t = buildTicket({
  version: '1.2.167',
  stage: 'Guardado (não está rodando): tradução interrompida na página 43 de 55; aperte Retomar.',
  ultimaEtapa: 'Lendo os balões (OCR)',
  sensores: { contexto: { estadoGuardado: 'incompleto' },
    progresso: { paginas: 55, partesTotal: 55, partesProntas: 42 } },
});
assert.ok(!t.body.includes('(descreva aqui'), 'sem placeholder vazio');
assert.match(t.body, /retomar a tradução guardada/i);
assert.match(t.body, /página 43 de 55/);
assert.match(t.body, /OCR/);
assert.match(t.body, /causa da interrupção não foi medida/i);
assert.match(t.body, /retomar do checkpoint sem refazer/i);
assert.match(t.body, /Diagnóstico automático/);

// Erro nomeado entra como fato, sem causa inventada além dele.
const e = buildTicket({ version: '1.2.167', stage: 'Traduzindo…',
  error: 'ERR_EXEMPLO_NOMEADO' });
assert.ok(!e.body.includes('(descreva aqui'));
assert.match(e.body, /ERR_EXEMPLO_NOMEADO/);

// Sem evidência nenhuma: diz que não mediu, não finge relato.
const v = buildTicket({ version: '1.2.167' });
assert.ok(!v.body.includes('(descreva aqui'));
assert.match(v.body, /sem etapa\/erro registrados/i);

// Texto da pessoa nunca é sobrescrito pelo automático.
const p = buildTicket({ version: '1.2.167',
  stage: 'Guardado (não está rodando): tradução interrompida na página 43 de 55; aperte Retomar.',
  tried: 'tentei X', happened: 'aconteceu Y', expected: 'esperava Z' });
assert.match(p.body, /tentei X/);
assert.match(p.body, /aconteceu Y/);
assert.match(p.body, /esperava Z/);
console.log('ticket197-buildticket-fatos ok');
