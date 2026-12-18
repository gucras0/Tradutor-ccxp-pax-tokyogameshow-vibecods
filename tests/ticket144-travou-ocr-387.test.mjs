// Ticket #144 (v1.1.387): teste frio travou. Log: erro
// "m is not defined" ao ler o arquivo (rota IA Labs) e auto-pausa
// após poucas páginas novas de OCR lento estável (revista densa
// 25-32s/página desde o início, sem degradação) — a tela anunciava
// lote de 60 e pausava na 4ª página dizendo que o ritmo caiu.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { autoPauseDecision, ocrPagesWith } from '../assets/manga.js';

const ok = ms => ({ ms, cached: 0, code: null });
// Ritmo lento estável desde o início não é degradação: 4 páginas
// de 27-32s não pausam (ticket #144 pausou aí).
assert.equal(autoPauseDecision([27083, 32246, 25831, 30000].map(ok)).pause,
  false, 'lento estável nas primeiras páginas não pausa');
// Sustentado por muitas páginas, pausa limpa continua existindo.
assert.equal(autoPauseDecision(Array(12).fill(30000).map(ok)).pause, true,
  'ritmo crítico sustentado pausa');
// Degradação real continua pausando cedo.
assert.equal(autoPauseDecision(
  [2000, 2100, 1900, 2000, 9000, 9500, 10000].map(ok)).pause, true,
  'degradação medida pausa');
// Pausa diz quantas páginas já foram lidas nesta rodada.
{
  let t = 0;
  await assert.rejects(ocrPagesWith(
    Array.from({ length: 20 }, (_, i) => i + 1), {
      now: () => t,
      renderPage: async () => ({ width: 100, height: 100 }),
      recognize: async () => { t += 30000;
        return { text: 'texto da página com letras bastantes', confidence: 90 }; }
    }),
    e => e.code === 'auto-pausa-aparelho' && /12 de 20/.test(e.message),
    'pausa nomeia progresso da rodada');
}
// m is not defined: rota IA Labs usa term, não m solto.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(!basico.includes("const en = m.termLang"),
  'sem m solto na rota IA Labs');
console.log('ticket144 travou OCR: ok');
