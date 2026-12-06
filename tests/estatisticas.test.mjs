// Estatísticas: saneamento, contadores, resumo e painel (SAMPLE).
import assert from 'node:assert';
import { sanitizeStatEvent, statCounterKeys, recordStatEvent, readStats, summarizeStats, statsPanelHtml, statsSummaryText, worldMapHtml } from '../assets/estatisticas.js';

// Evento válido passa; lixo e campos proibidos são descartados.
const ev = sanitizeStatEvent({ event: 'comecou', tipo: 'livro', origem: 'Inglês', destino: 'Português brasileiro', aparelho: 'celular', ip: '1.2.3.4', nome: 'Fulano', chave: 'segredo', conteudo: 'texto do livro' }, 'BR');
assert.deepEqual(ev, { event: 'comecou', tipo: 'livro', aparelho: 'celular', origem: 'ingles', destino: 'portugues-brasileiro', pais: 'BR' });
assert.equal(sanitizeStatEvent({ event: 'hack' }), null);
assert.equal(sanitizeStatEvent({ event: 'visita', tipo: 'x', formato: 'exe' }, 'XX').pais, undefined);
assert.equal(sanitizeStatEvent({ event: 'exportou', formato: 'PDF' }).formato, 'pdf');

const keys = statCounterKeys(ev, new Date('2026-12-06T12:00:00Z'));
assert.ok(keys.includes('ev:comecou') && keys.includes('dia:2026-12-06:comecou'));
assert.ok(keys.includes('tipo:livro:comecou') && keys.includes('par:ingles>portugues-brasileiro'));
assert.ok(!keys.some(k => /1\.2\.3|Fulano|segredo/.test(k)));

// KV falso em memória.
const store = new Map();
const kv = {
  async get(k) { return store.get(k) ?? null; },
  async put(k, v) { store.set(k, v); },
  async list() { return { keys: [...store.keys()].map(name => ({ name })), list_complete: true }; }
};
await recordStatEvent(kv, sanitizeStatEvent({ event: 'visita', aparelho: 'celular' }, 'BR'));
await recordStatEvent(kv, ev);
await recordStatEvent(kv, sanitizeStatEvent({ event: 'terminou', tipo: 'livro' }));
await recordStatEvent(kv, sanitizeStatEvent({ event: 'exportou', tipo: 'livro', formato: 'pdf' }));
await recordStatEvent(kv, sanitizeStatEvent({ event: 'erro', tipo: 'manga', etapa: 'ocr' }));

const stats = await readStats(kv);
assert.equal(stats.eventos.visita, 1);
assert.equal(stats.taxaConclusao, 100);
assert.equal(stats.formatos.pdf, 1);
assert.equal(stats.errosPorEtapa.ocr, 1);
assert.equal(stats.paises.BR, 1);
assert.equal(stats.aparelhos.celular, 1);
assert.equal(summarizeStats({}).taxaConclusao, null);

const html = statsPanelHtml(stats);
assert.match(html, /<title>Estatísticas/);
assert.match(statsPanelHtml(stats, 'en'), /<title>Statistics/);
assert.match(html, /taxa de conclusão/);
assert.ok(!html.includes('1.2.3.4'));
assert.deepEqual(stats.funil.map(f => f.etapa), ['visita', 'tipo', 'comecou', 'terminou', 'exportou']);
assert.ok(Object.keys(stats.porSemana).length >= 1);
const sumula = statsSummaryText(stats, true);
assert.match(sumula, /# Súmula de estatísticas/);
assert.match(sumula, /Funil/);
assert.match(statsSummaryText(stats, false), /Por semana/);
assert.equal(sanitizeStatEvent({ event: 'api', rota: 'qa' }).rota, 'qa');
assert.equal(sanitizeStatEvent({ event: 'api', rota: 'hack' }).rota, undefined);
const mapa = worldMapHtml({ BR: 10, JP: 2 });
assert.match(mapa, /Mapa-múndi/);
assert.match(mapa, /BR 10/);
assert.ok(!/https?:\/\//.test(mapa), 'mapa sem CDN');
console.log('estatisticas.test.mjs OK');
