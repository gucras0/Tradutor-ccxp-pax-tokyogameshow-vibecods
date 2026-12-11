// Benchmark agregado da página da Sala: opt-in no cliente, esquema
// fechado no Worker, nenhum campo livre/pessoal atravessa.
import assert from 'node:assert';
import { sanitizeStatEvent, statCounterKeys, summarizeStats } from '../assets/estatisticas.js';
const ev = sanitizeStatEvent({ event:'benchmark-pagina', site:'sala', protocol_id:'campo-v1', schema_version:1, consent_version:1, acao:'clicou-ticket', faixaTempo:'1-5min', versao:'labs71', dia:'2026-12-11', nome:'x', chave:'sk-x', conversa:'oi', ip:'1.2.3.4' });
assert.deepEqual(ev, { event:'benchmark-pagina', dia:'2026-12-11', site:'sala', protocol_id:'campo-v1', schema_version:1, consent_version:1, acao:'clicou-ticket', faixaTempo:'1-5min', versao:'labs71' });
assert.ok(statCounterKeys(ev).includes('site:sala:bench:acao:clicou-ticket'));
assert.ok(statCounterKeys(ev).includes('site:sala:bench:tempo:1-5min'));
assert.ok(statCounterKeys(ev).includes('site:sala:bench:versao:labs71'));
assert.equal(sanitizeStatEvent({ event:'benchmark-pagina', site:'tradutor', acao:'clicou-ticket' }), null);
assert.equal(sanitizeStatEvent({ event:'benchmark-pagina', site:'sala', acao:'texto livre' }), null);
const stats = summarizeStats({ 'site:sala:bench:acao:clicou-ticket':3, 'site:sala:bench:tempo:1-5min':2, 'site:sala:bench:versao:labs71':3, 'site:sala:bench:dia:2026-12-11:clicou-ticket':3 });
assert.equal(stats.porSite.sala.benchmark.acoes['clicou-ticket'], 3);
assert.equal(stats.porSite.sala.benchmark.tempos['1-5min'], 2);
assert.equal(stats.porSite.sala.benchmark.porDia['2026-12-11']['clicou-ticket'], 3);
console.log('benchmark-pagina-sala OK');
