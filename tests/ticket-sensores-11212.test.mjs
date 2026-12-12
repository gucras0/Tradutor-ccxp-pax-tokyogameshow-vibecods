import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coletarSensores, sensoresHumano, sinaisDoLog, TICKET_CATEGORIAS }
  from '../assets/sensores-ticket.js';
import { buildTicket, ticketIssueUrl } from '../assets/basico.js';

const nav = { language: 'pt-BR', deviceMemory: 4, hardwareConcurrency: 8,
  onLine: true, connection: { effectiveType: '4g', saveData: false },
  getBattery: async () => ({ level: .12, charging: false }),
  storage: { estimate: async () => ({ usage: 50e6, quota: 1e9 }),
    persisted: async () => true } };
const win = { innerWidth: 390, innerHeight: 800,
  matchMedia: q => ({ matches: q.includes('standalone') }) };
const sensores = await coletarSensores({ versao: '1.1.213', categoria: 'calor',
  gravarLog: false, progresso: { paginas: 301, partesProntas: 88, partesTotal: 88 },
  sinais: sinaisDoLog('auto-pausa ocr-timeout 429 cors QuotaExceededError'),
  nav, win, doc: { documentElement: { lang: 'pt-BR' } } });
assert.equal(sensores.display, 'pwa');
assert.equal(sensores.memoria, '4gb');
assert.equal(sensores.bateria.faixa, '0-15');
assert.equal(sensores.storage.persistido, 'sim');
assert.equal(sensores.pressao, 'nao-suportado'); // sem fingir temperatura
assert.ok(TICKET_CATEGORIAS.length >= 8);
const humano = sensoresHumano(sensores, { links: ['raiz', 'nucleo'] });
assert.match(humano, /Respostas dos sensores/);
assert.match(humano, /Só humano decide/);
assert.doesNotMatch(humano, /Mozilla|user-agent|192\.168/);

const t = buildTicket({ version: '1.1.213', stage: 'Parado', sensores,
  categoria: 'calor', gravarLog: false,
  unifiedLog: 'segredo livro.pdf sk-teste123456789', events: [{ t: 0, type: 'click' }] });
assert.match(t.body, /SENSORES: v=1\.1\.213/);
assert.match(t.body, /Categoria escolhida: Aparelho quente/);
assert.match(t.body, /gravar log da sessão: não/);
assert.doesNotMatch(t.body, /segredo|livro\.pdf|sk-teste/); // não gravar = sem log
assert.match(decodeURIComponent(ticketIssueUrl(t)), /SENSORES/);

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8')
  + readFileSync(new URL('../assets/sensores-ticket.js', import.meta.url), 'utf8');
for (const id of ['ticket-categoria', 'ticket-gravar-log', 'ticket-previa', 'ticket-enviar'])
  assert.ok(basico.includes(id), 'UI simples sem ' + id);
assert.match(basico, /coletarSensores/);
console.log('ticket-sensores-11212 ok');
