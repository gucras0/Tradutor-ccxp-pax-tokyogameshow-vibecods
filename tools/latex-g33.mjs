// SPDX-License-Identifier: AGPL-3.0-only
// G33 parcial, para computador: compila com XeLaTeX (2x), rasteriza e
// aplica o gate. O que nao e medido aparece como nao medido.
// Uso: node tools/latex-g33.mjs pasta/main.tex paginasEsperadas
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, basename, join, resolve } from 'node:path';
import { auditarLogFontesOverflow } from '../assets/latex-pr1-pr2.js';
import { avaliarGateQcPdfLatex } from '../assets/latex-gates.js';

const [arq, esperadasTxt] = process.argv.slice(2);
const esperadas = Number(esperadasTxt);
if (!arq || !Number.isInteger(esperadas) || esperadas < 1) {
  console.error('uso: node tools/latex-g33.mjs pasta/main.tex paginasEsperadas'); process.exit(2);
}
const cwd = dirname(resolve(arq)), nome = basename(arq, '.tex');
const falhar = m => { console.log(JSON.stringify({ pronto: false, erro: m }, null, 2)); process.exit(1); };
rmSync(join(cwd, nome + '.pdf'), { force: true });
for (let i = 0; i < 2; i++) {
  try {
    execFileSync('xelatex', ['-interaction=nonstopmode', '-halt-on-error', '-no-shell-escape', basename(arq)],
      { cwd, stdio: 'ignore', timeout: 120000 });
  } catch { falhar(`compilacao-falhou: ver ${join(cwd, nome + '.log')}`); }
}
const log = auditarLogFontesOverflow(readFileSync(join(cwd, nome + '.log'), 'utf8'));
for (const f of readdirSync(cwd)) if (/^g33-\d+\.png$/.test(f)) rmSync(join(cwd, f));
execFileSync('pdftoppm', ['-png', '-r', '150', nome + '.pdf', 'g33'], { cwd });
const metricas = readdirSync(cwd).filter(f => /^g33-\d+\.png$/.test(f)).sort().map(f => ({
  pagina: Number(f.match(/\d+(?=\.png)/)[0]),
  sha256: createHash('sha256').update(readFileSync(join(cwd, f))).digest('hex'),
}));
const gate = avaliarGateQcPdfLatex({ paginasEntrada: esperadas, paginasPdf: metricas.length, metricasPorPagina: metricas });
console.log(JSON.stringify({ ...gate, pronto: gate.pronto && log.ok, log,
  naoMedido: ['residuo japones', 'caixa branca', 'balao vazio', 'texto cortado ou fora',
    'sobreposicao', 'duplicacao', 'cobertura', 'traduzidos'] }, null, 2));
