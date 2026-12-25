// Capsula externa v1.2.60 (22:56): Qwen 0/356 nao pode desaparecer
// do diagnostico. Linha GRUPO_LOCAL do relatorio/ZIP nomeia motor,
// estado, processados/total, erro, retry e checkpoint explicitamente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('GRUPO_LOCAL nomeia motor estado processados erro retry checkpoint', () => {
  const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  const linha = src.split('\n').find(l => l.includes('GRUPO_LOCAL pagina='));
  assert.ok(linha, 'linha GRUPO_LOCAL existe');
  for (const campo of ['motor=', 'estado=', 'processados=', 'erro=', 'retry=', 'checkpoint='])
    assert.ok(linha.includes(campo), 'falta ' + campo);
  assert.match(linha, /MORTO/);
});
