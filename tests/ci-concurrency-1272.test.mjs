import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';

// CI 24/12 19:12: print do Gustavo, run failed main 114b18a.
// Causa: publicacao coordenada v1.2.55 em snapshot de 4 partes;
// cada parte dispara CI numa arvore intermediaria incompleta e a
// parte 3/4 falhou, embora o commit final 8211250 tenha passado
// CI (run 98) e Pages (run 1549) no mesmo commit. Correcao sem
// enfraquecer nada: concurrency por ref cancela o CI do commit
// substituido; o commit final continua rodando a suite inteira.
test('ci cancela run substituido, final roda inteiro', () => {
  const wf = readFileSync(new URL('../.github/workflows/ci.yml',
    import.meta.url), 'utf8');
  assert.match(wf, /concurrency:\s*\n\s*group: ci-\$\{\{ github\.ref \}\}/);
  assert.match(wf, /cancel-in-progress: true/);
  assert.match(wf, /push:\s*\n\s*branches: \[main\]/);
  assert.ok(wf.includes('node ci-local.mjs'));
  assert.match(wf, /permissions:\s*\n\s*contents: read/);
});
