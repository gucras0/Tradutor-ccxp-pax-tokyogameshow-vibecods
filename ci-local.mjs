// CI local = mesmo roteiro do workflow do GitHub, rodável na mão:
//   node ci-local.mjs
// 1) sintaxe de todo assets/*.js  2) 23 testes do qualidade.js
// 3) suíte inteira  4) versão única (index x assets)  5) CSP mínima.
// Sai com código != 0 se qualquer etapa falhar. Sem dependência.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const run = (label, args) => {
  console.log('\n== ' + label + ' ==');
  execFileSync(process.execPath, args, { stdio: 'inherit' });
};
let failed = 0;
const step = (label, fn) => { try { fn(); console.log('ok: ' + label); } catch (e) { failed++; console.error('FALHOU: ' + label + ' — ' + (e.message || e)); } };

step('sintaxe assets/*.js', () => {
  for (const f of readdirSync('assets').filter(f => f.endsWith('.js')))
    execFileSync(process.execPath, ['--check', 'assets/' + f], { stdio: 'pipe' });
});
step('qualidade.js: 23 testes', () => run('node --test tests/qualidade.test.mjs', ['--test', 'tests/qualidade.test.mjs']));
step('suíte inteira', () => {
  for (const f of readdirSync('tests').filter(f => f.endsWith('.test.mjs')).sort())
    execFileSync(process.execPath, ['tests/' + f], { stdio: 'pipe' });
});
step('versão única index x assets', () => {
  const index = readFileSync('index.html', 'utf8');
  const m = index.match(/\?v=(labs\d+)/);
  if (!m) throw new Error('index sem ?v=labsN');
  const v = m[1];
  for (const dir of ['assets', '.']) {
    for (const f of readdirSync(dir)) {
      if (!/\.(js|html)$/.test(f)) continue;
      const text = readFileSync(dir + '/' + f, 'utf8');
      const other = [...text.matchAll(/\?v=(labs\d+)/g)].map(x => x[1]).filter(x => x !== v);
      if (other.length) throw new Error(`${dir}/${f} cita ${other[0]}, index é ${v}`);
    }
  }
});
step('CSP mínima do navegador', () => {
  const index = readFileSync('index.html', 'utf8');
  for (const need of ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "'wasm-unsafe-eval'", 'worker-src'])
    if (!index.includes(need)) throw new Error('CSP sem ' + need);
});
step('workflow presente (sobe pela interface do GitHub)', () => {
  if (!existsSync('.github/workflows/ci.yml')) console.log('  aviso: .github/workflows/ci.yml ausente localmente');
});
console.log(failed ? `\nCI local: ${failed} etapa(s) falharam.` : '\nCI local: tudo verde.');
process.exit(failed ? 1 : 0);
