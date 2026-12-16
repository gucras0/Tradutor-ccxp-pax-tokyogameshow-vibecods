// Ticket #133 (campo v1.1.334, CBZ 52 páginas): 70s em
// "Lendo os balões (OCR)…" sem página pronta. Causas no caminho real:
// carregar o motor esperava até 90s, setParameters não tinha limite e,
// após o timeout de 60s do recognize, a recriação do worker ainda era
// aguardada antes de a página falhar e o capítulo seguir.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createMangaOcrSession,
  makeOcrWorker,
} from '../assets/manga.js';
import { stageDedupeKey } from '../assets/basico.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');

// Timeout do recognize solta a página na hora: recriar o worker é da
// próxima página, dentro do orçamento dela — não soma espera aqui.
{
  let created = 0, terminated = 0;
  const session = createMangaOcrSession({
    timeoutMs: 25,
    retryTimeoutMs: 25,
    workerTimeoutMs: 500,
    createWorker: async () => {
      created++;
      const id = created;
      if (id === 2) await new Promise(r => setTimeout(r, 200)); // recriação lenta
      return {
        setParameters: async () => {},
        recognize: async () => id === 1
          ? new Promise(() => {})
          : { data: { text: 'ok', lines: [] } },
        terminate: async () => { terminated++; },
      };
    },
  });
  const t0 = Date.now();
  await assert.rejects(session.recognize({}), e => e.code === 'ocr-timeout');
  assert.ok(Date.now() - t0 < 150,
    `timeout soltou em ${Date.now() - t0}ms sem esperar recriação`);
  assert.equal(terminated, 1, 'worker travado encerrado');
  // Próxima página recria dentro do próprio orçamento e reconhece.
  const data = await session.recognize({});
  assert.equal(data.text, 'ok');
  await session.terminate();
}

// setParameters travado não prende o carregamento do motor.
{
  let terminated = 0;
  const t0 = Date.now();
  await assert.rejects(
    makeOcrWorker(async () => ({
      setParameters: () => new Promise(() => {}),
      recognize: async () => ({ data: {} }),
      terminate: async () => { terminated++; },
    }), null, 30),
    e => e.code === 'ocr-timeout');
  assert.ok(Date.now() - t0 < 200, 'setParameters com limite real');
  assert.equal(terminated, 1, 'worker que não configurou é encerrado');
}

// Sinal de vida entra no log em faixas de 30s (antes o dedupe apagava
// todo tick depois do primeiro e o ticket parecia mudo por 70s).
{
  const stage = 'Lendo os balões (OCR) — página 1 de 52…';
  const a = stageDedupeKey(stage, 'lendo os balões · página 1 de 52 · 5s nesta etapa');
  const b = stageDedupeKey(stage, 'lendo os balões · página 1 de 52 · 25s nesta etapa');
  const c = stageDedupeKey(stage, 'lendo os balões · página 1 de 52 · 35s nesta etapa');
  assert.equal(a, b, 'mesma faixa de 30s não spamma o log');
  assert.notEqual(b, c, 'faixa nova de 30s registra sinal de vida');
}

// Fiação: etapa mostra página/total, motor e preprocesso têm limite,
// segunda passada tem teto por balão.
assert.match(basico, /página \$\{p\.page\} de \$\{p\.total\}/);
assert.match(manga, /workerTimeoutMs/);
assert.match(manga, /withOcrTimeout\(preprocessCanvasAsync/);
assert.match(manga, /withOcrTimeout\(retryWeakBubble/);

console.log('ticket133: timeout real solta a página, motor limitado e sinal de vida no log');
