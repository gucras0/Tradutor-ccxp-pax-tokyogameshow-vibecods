import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cascataNllbQwen, planoAlternanciaCascata,
  planoContextoRevisaoQwen, promptRevisaoQwen }
  from '../assets/nllb-qwen-cascata.js';

test('alternancia valida papel sem fingir residente', () => {
  assert.deepEqual(planoAlternanciaCascata({ motor:'nllb', modo:'rascunho' }),
    { motorAtivo:'nllb', modo:'rascunho', unicoMotor:true,
      residente:null, proximo:'descarregar-aguardado' });
  assert.throws(() => planoAlternanciaCascata({ motor:'qwen', modo:'rascunho' }),
    /motor-incompativel/);
});

test('contexto 512 tokens estimados sem amputar fonte/rascunho', () => {
  const fonte = 'あ'.repeat(900), rascunho = 'texto '.repeat(200);
  const prompt = promptRevisaoQwen({ fonte, rascunho });
  assert.ok(prompt.includes(fonte) && prompt.includes(rascunho));
  const plano = planoContextoRevisaoQwen({ fonte, rascunho, glossario:'x' });
  assert.equal(plano.cabe, false);
  assert.equal(plano.tokensMedidos, null);
  assert.equal(plano.motivo, 'contexto-estourado-sem-corte');
});

test('contexto estourado nao chama Qwen e mantem rascunho', async () => {
  let qwen = 0;
  const r = await cascataNllbQwen({ fonte:'あ'.repeat(900),
    rascunhar: async () => 'rascunho guardado',
    descarregarRascunho: async () => ({ confirmado:true }),
    revisar: async () => { qwen++; return 'nao'; } });
  assert.equal(qwen, 0);
  assert.equal(r.texto, 'rascunho guardado');
  assert.equal(r.quemTrabalhou, 'nllb-rascunho-fallback-contexto-estourado-sem-corte');
});

test('unload NLLB nao confirmado nao sobe Qwen junto', async () => {
  let qwen = 0;
  const r = await cascataNllbQwen({ fonte:'彼は来た。',
    rascunhar: async () => 'Ele veio.',
    descarregarRascunho: async () => ({ confirmado:false, erro:'dispose-falhou' }),
    revisar: async () => { qwen++; return 'Ele chegou.'; } });
  assert.equal(qwen, 0);
  assert.equal(r.texto, 'Ele veio.');
  assert.match(r.quemTrabalhou, /descarregar-nllb-nao-confirmado/);
});

test('diario registra integradora 2-4', async () => {
  const d = await readFile(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.match(d, /Integradora níveis 2–4/);
});
