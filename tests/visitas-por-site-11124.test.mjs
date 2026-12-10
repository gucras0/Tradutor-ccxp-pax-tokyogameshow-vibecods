// Contador de visitas por site: mesmo Worker, contadores separados,
// visita de outro site não polui o funil do Tradutor, sem dado pessoal.
import assert from 'node:assert';
import { sanitizeStatEvent, statCounterKeys, summarizeStats } from '../assets/estatisticas.js';
const sala = sanitizeStatEvent({ event: 'visita', site: 'sala', dia: '2026-12-10', aparelho: 'celular', ip: '1.2.3.4', nome: 'x' });
assert.equal(sala.site, 'sala'); assert.ok(!('ip' in sala) && !('nome' in sala));
assert.deepEqual(statCounterKeys(sala).sort(), ['site:sala:dia:2026-12-10', 'site:sala:visita']);
const trad = sanitizeStatEvent({ event: 'visita', site: 'tradutor', dia: '2026-12-10' });
assert.ok(statCounterKeys(trad).includes('ev:visita'));
assert.ok(statCounterKeys(trad).includes('site:tradutor:visita'));
assert.equal(sanitizeStatEvent({ event: 'visita', site: 'site-inventado' }).site, undefined);
const stats = summarizeStats({ 'ev:visita': 340, 'site:sala:visita': 7, 'site:sala:dia:2026-12-10': 7, 'site:carrodogolpe:visita': 3 });
assert.equal(stats.porSite.tradutor.visitas, 340); // histórico conta
assert.equal(stats.porSite.sala.visitas, 7);
assert.equal(stats.porSite.carrodogolpe.visitas, 3);
assert.equal(stats.porSite['fix-my-code'].visitas, 0);
console.log('visitas-por-site-11124 OK');
