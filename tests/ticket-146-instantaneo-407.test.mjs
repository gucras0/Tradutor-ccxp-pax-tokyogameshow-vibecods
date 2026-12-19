// Ticket #146 (campo 19/12/2026): OCR de 287 páginas, 35s na etapa
// sem página pronta e sem estado vivo bastante — cliente clicou
// "Não funcionou?". Instantâneo: resposta na hora, progresso vivo
// com relógio/ritmo medido, espera nomeada, ticket na hora.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ocrLiveText, instantAckText, ticketInstantRecord } from '../assets/instantaneo.js';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('OCR lento sem página pronta: relógio vivo, sem-amostra nomeado, espera nomeada', () => {
  const t = ocrLiveText({ phase: 'reconhecendo', page: 1, done: 0, total: 287,
    elapsedMs: 35000, sinceProgressMs: 35000 });
  assert.match(t, /0 de 287/);
  assert.match(t, /35s nesta etapa/);
  assert.match(t, /ritmo sem-amostra/);
  assert.match(t, /espera nomeada/);
  assert.match(t, /Parar/); assert.match(t, /Retomar/); assert.match(t, /ticket/i);
  assert.doesNotMatch(t.replace('Não funcionou? Clique aqui',''), /\?/); // '?' só no nome do botão, nunca como valor
});

test('OCR com amostra: ritmo medido e estimativa rotulada, nunca inventada', () => {
  const t = ocrLiveText({ phase: 'reconhecendo', page: 11, done: 10, total: 287,
    elapsedMs: 120000, sinceProgressMs: 3000 });
  assert.match(t, /10 de 287/);
  assert.match(t, /ritmo medido 5 páginas\/min/);
  assert.match(t, /estimativa pelo ritmo medido/);
  assert.doesNotMatch(t, /espera nomeada/);
});

test('clique responde na hora com estado nomeado', () => {
  assert.match(instantAckText(), /Recebi/);
  assert.match(instantAckText(), /agora/);
  // pintura síncrona antes de qualquer await do clique
  const click = basico.indexOf("$('traduzir').addEventListener('click'");
  const ack = basico.indexOf('instantAckText()', click);
  const firstAwait = basico.indexOf('await sampleContentId', click);
  assert.ok(click > 0 && ack > click && ack < firstAwait, 'ack antes do primeiro await pesado');
});

test('progresso vivo de 1s e ticket visível durante a rodada', () => {
  assert.match(basico, /ocrLiveText\(/);
  assert.match(basico, /setInterval\([\s\S]{0,400}ocrLiveText[\s\S]{0,200}\}, 1000\)/);
  assert.match(basico, /relatar-problema-progresso/);
  assert.match(basico, /ticket-instantaneo-estado/);
  assert.match(basico, /quadro-vivo/); // padrão Google clean-room: quadro vivo/coordenador/verificador/monitor/Stop
  assert.match(basico, /monitor acorda se tudo calar/);
  assert.doesNotMatch(basico, /9h44|9:44am/);
  assert.doesNotMatch(index, /9h44/);
});

test('ticket instantâneo: registro local sanitizado, sem fingir envio', () => {
  const r = ticketInstantRecord({ version: '1.1.407', stage: 'Lendo página escaneada neste aparelho…',
    done: 0, total: 287, at: '2026-12-19T18:11:22Z', key: 'SEGREDO', book: 'livro.pdf' });
  assert.equal(r.estado, 'preparado-neste-aparelho');
  assert.equal(r.version, '1.1.407'); assert.equal(r.total, 287);
  assert.doesNotMatch(JSON.stringify(r), /SEGREDO|livro\.pdf/);
  assert.match(r.texto, /guardado neste aparelho/);
  assert.match(r.texto, /só sai quando você confirmar/);
});

test('módulo instantâneo entra no cache de abertura', () => {
  assert.match(sw, /'instantaneo'/);
  assert.match(sw, /assets\/instantaneo\.js/);
});
