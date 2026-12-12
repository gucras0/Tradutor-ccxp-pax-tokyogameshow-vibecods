import assert from 'node:assert/strict';
import { liveEta, estimateTokens, formatTokens } from '../assets/basico.js';
import { untranslatedIssues, classifyIdenticalPart } from '../assets/api.js';
import { coletarSensores, sensoresHumano } from '../assets/sensores-ticket.js';

// Escala: 49/88 e 88/88 na mesma faixa de tokens (sem 143 tokens
// virando 500 mil no reparo): fração é partes prontas, não barra.
const total = estimateTokens(900000, 1, { parts: 88 }).total;
const a = liveEta({ startedAt: 0, now: 1000, done: 49, totalParts: 88, totalTokens: total });
const b = liveEta({ startedAt: 0, now: 1000, done: 88, totalParts: 88, totalTokens: total });
assert.ok(a.spent[0] > 100000, 'gasto 49/88 em escala real: ' + a.spent);
assert.ok(b.spent[0] >= a.spent[0] && b.remaining[1] === 0);
assert.match(formatTokens(a.spent[0]), /mil|milhões/);

// Ficha/tabela/nomes idêntica não bloqueia; texto real idêntico é suspeito.
const ficha = Array.from({ length: 30 }, (_, i) =>
  `STR ${10 + i} DEX ${12 + i} CON 14 | HP ${20 + i} | AC 15 | Init +${i}`).join('\n');
assert.equal(classifyIdenticalPart(ficha), 'ficha-tabela-nomes');
assert.deepEqual(untranslatedIssues(ficha, ficha, 'português brasileiro', 'inglês'), []);
const texto = ('The dragon flew over the burning village while the brave ' +
  'knights prepared their swords for the final battle at dawn. ').repeat(6);
assert.equal(classifyIdenticalPart(texto), 'texto-real');
assert.ok(untranslatedIssues(texto, texto, 'português brasileiro', 'inglês').length);

// Ticket captura etapa/voo/reparo/estimativa/provedor/modelo/suspeita.
const s = await coletarSensores({ versao: '1.1.214',
  progresso: { partesProntas: 88, partesTotal: 88, partesVoo: 1,
    reparoAtual: 1, reparoTotal: 12, partesSuspeitas: 1,
    estimativaMin: total[0], estimativaMax: total[1] },
  contexto: { etapa: 'reparo', provedor: 'gemini', modelo: 'gemini-3.5-flash-lite' },
  nav: {}, win: {}, doc: {} });
const humano = sensoresHumano(s);
assert.match(humano, /reparoAtual 1/);
assert.match(humano, /partesSuspeitas 1/);
assert.match(humano, /provedor gemini/);
assert.match(humano, /unidade tokens/);
console.log('campo-estimativa-identica-11212 ok');
