// Ticket #131 (campo v1.1.332, CBZ 52 páginas): etapa ficou em
// "Lendo os balões (OCR)…" sem página pronta, sem sinal de vida e sem
// limite/recuperação no caminho do mangá. O OCR de PDF já tinha
// timeout + recriação do worker; o mangá chamava recognize direto,
// ampliava a página para 2600px e repetia balão fraco sem teto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createMangaOcrSession,
  mangaOcrTargetWidth,
  withProgressHeartbeat,
} from '../assets/manga.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');

// Celular fraco não amplia página de mangá para 2600px.
assert.equal(mangaOcrTargetWidth('Mozilla/5.0 (Linux; Android 14)', 4), 1152); // ticket #136: base fraca menor
assert.equal(mangaOcrTargetWidth('Mozilla/5.0 (X11; Linux x86_64)', 4), 1152);
assert.ok(mangaOcrTargetWidth('Mozilla/5.0 (X11; Linux x86_64)', 8) <= 2200);

// Sinal de vida enquanto uma página demora: progresso não fica mudo.
{
  const ticks = [];
  const value = await withProgressHeartbeat(
    () => new Promise(resolve => setTimeout(() => resolve('ok'), 55)),
    { intervalMs: 10, onTick: elapsedMs => ticks.push(elapsedMs) });
  assert.equal(value, 'ok');
  assert.ok(ticks.length >= 2, `heartbeat emitiu ${ticks.length} sinais`);
  assert.ok(ticks.every((ms, i) => i === 0 || ms >= ticks[i - 1]));
}

// Timeout numa página encerra o worker travado, recria outro e a
// página seguinte reconhece: recuperação sem derrubar o capítulo.
{
  let created = 0, terminated = 0;
  const parameters = [];
  const session = createMangaOcrSession({
    timeoutMs: 20,
    retryTimeoutMs: 20,
    createWorker: async () => {
      created++;
      const id = created;
      return {
        setParameters: async params => { parameters.push([id, params.tessedit_pageseg_mode]); },
        recognize: async () => id === 1
          ? new Promise(() => {}) // worker travado do ticket
          : { data: { text: '次のページ', lines: [] } },
        terminate: async () => { terminated++; },
      };
    },
  });
  await assert.rejects(session.recognize({}), error => error.code === 'ocr-timeout');
  assert.equal(terminated, 1, 'worker travado encerrado');
  assert.equal(created, 1, 'ticket133: recriação não é aguardada no timeout');
  const data = await session.recognize({});
  assert.equal(created, 2, 'worker recriado na página seguinte');
  assert.equal(data.text, '次のページ');
  assert.ok(parameters.some(([id, mode]) => id === 2 && mode === '11'),
    'worker recriado volta ao modo de balões');
  await session.terminate();
}

// Fiação do caminho real: progresso detalhado, cache por página para
// Retomar sem re-OCR, teto de segunda passada e falha de página que
// não derruba o capítulo inteiro.
assert.match(manga, /withProgressHeartbeat/);
assert.match(manga, /ocrPageCache/);
assert.match(manga, /MAX_WEAK_BUBBLE_RETRIES/);
assert.match(manga, /ocrFailures/);
assert.doesNotMatch(manga, /await worker\.recognize\(pre\.canvas\)/);
assert.match(basico, /ocrPageCache/);
assert.match(basico, /p\.detail/);

console.log('ticket131: CBZ OCR com heartbeat, timeout, worker recriado e Retomar por página');
