// Frente 0 (missão Jules): CI não mascara falha + README.en honesto.
// Vermelho v1.1.240: suíte parava no 1º teste que falhava (for +
// execFileSync + sort) e README.en:146 dizia Project/Account ID
// "only in this tab", mas a string crua da chave (com o ID dentro)
// é salva no aparelho com "Save keys here" ligado (padrão).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ci = readFileSync(new URL('../ci-local.mjs', import.meta.url), 'utf8');
assert.match(ci, /const falhas = \(await pool/, 'suíte coleta falhas em vez de abortar na primeira');
assert.match(ci, /maxBuffer/, 'pipe com maxBuffer: saída grande não vira ENOBUFS/falha falsa');
assert.match(ci, /arquivo\(s\) falharam/, 'lista todos os arquivos que falharam');
assert.match(ci, /process\.exit\(failed \? 1 : 0\)/, 'exit != 0 preservado');

const en = readFileSync(new URL('../README.en.md', import.meta.url), 'utf8');
assert.ok(!/only in this tab|not stored/.test(en), 'README.en sem promessa falsa de não guardar');
assert.match(en, /Save keys here/, 'README.en nomeia o checkbox real');
assert.match(en, /stored on this device|saved on this device/, 'README.en diz que salva no aparelho');
assert.match(en, /Project ID.*saved|saved.*Project ID/i, 'Project/Account ID salva junto da chave');

// Outros idiomas: frase inglesa não pode vazar; equivalente traduzido
// é NÃO LIDO nesta frente (listado no diário), não afirmado.
for (const f of readdirSync(new URL('..', import.meta.url)).filter(f => /^README\..+\.md$/.test(f))) {
  const t = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.ok(!/only in this tab|it is not stored/.test(t), f + ' com frase inglesa falsa');
}

const wf = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
assert.match(wf, /node-version: '22'/, 'workflow Node 22');
assert.match(wf, /cache: npm/, 'workflow cache npm');
assert.match(wf, /npm ci --ignore-scripts --no-audit --no-fund/, 'workflow npm ci antes do ci-local');
assert.match(wf, /node ci-local\.mjs/, 'workflow roda ci-local');
console.log('ok frente0-ci-readme-11241');
