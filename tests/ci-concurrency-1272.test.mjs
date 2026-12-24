import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';

// CI 24/12 19:12: print do Gustavo, run failed main 114b18a.
// Causa: publicacao coordenada v1.2.55 em snapshot de 4 partes;
// cada parte dispara CI numa arvore intermediaria incompleta e a
// parte 3/4 falhou, embora o commit final 8211250 tenha passado
// CI (run 98) e Pages (run 1549) no mesmo commit.
// Correcao em duas vias, sem enfraquecer suite nem qualidade:
// 1) processo: partes intermediarias do snapshot levam [skip ci]
//    na mensagem e so a parte final dispara CI/Pages;
// 2) workflow: concurrency por ref cancela run substituido —
//    pendente porque o GitHub App nao tem permissao workflows
//    (403 conferido); quando entrar, tem que ser esta forma.
test('ci final roda inteiro, intermediario nao dispara', () => {
  const wf = readFileSync(new URL('../.github/workflows/ci.yml',
    import.meta.url), 'utf8');
  assert.match(wf, /push:\s*\n\s*branches: \[main\]/);
  assert.ok(wf.includes('node ci-local.mjs'));
  assert.match(wf, /permissions:\s*\n\s*contents: read/);
  if (wf.includes('concurrency:')) {
    assert.match(wf,
      /concurrency:\s*\n\s*group: ci-\$\{\{ github\.ref \}\}/);
    assert.match(wf, /cancel-in-progress: true/);
  }
  const d = readFileSync(new URL(
    '../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('partes intermediárias levam [skip ci]'));
  assert.ok(d.includes('permissão workflows'));
});
