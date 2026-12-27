// SPDX-License-Identifier: AGPL-3.0-only
// Motor falso: prova ligacao e erro nomeado, nao prova G15 nem download.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { criarAdaptadorTexlyre } from '../assets/latex-texlyre.js';
import { CANDIDATOS_MOTOR_LATEX, compileLatexSandbox, fixtureSandboxUmaPagina } from '../assets/latex-engine-guard.js';

let pedido = null, sucesso = true;
class PdfFalso { async compile(o) { pedido = o; return { success: sucesso, pdf: new Uint8Array([37,80,68,70]), log: sucesso ? '' : 'erro' }; } }
const adapter = criarAdaptadorTexlyre({ PdfLatex: PdfFalso, runner: {}, arquivos: [] });
const base = { tex: fixtureSandboxUmaPagina().tex, engine: 'pdflatex', adapter,
  motor: { id: 'texlyre-busytex', licenca: 'AGPL-3.0', bytesTotal: 1000 }, usuarioConfirmouBytes: true };
assert.equal((await compileLatexSandbox(base)).ok, true, 'pdfTeX primeiro liga');
assert.equal(pedido.shellEscape, false);
sucesso = false;
const falha = await compileLatexSandbox(base);
assert.equal(falha.ok, false);
assert.equal(falha.erro, 'LATEX_COMPILE_FAILED', 'falha nomeada, sem fallback silencioso');
assert.equal(falha.alternativa, 'pacote-tex-zip');
assert.throws(() => criarAdaptadorTexlyre({ runner: {} }), /LATEX_ENGINE_UNAVAILABLE/);
const candidato = CANDIDATOS_MOTOR_LATEX.find(c => c.id === 'texlyre-busytex');
assert.deepEqual(candidato.motores, ['pdflatex','xelatex','lualatex']);
assert.match(candidato.observacao, /licenca.*pacote.*fonte/i);
const forja = readFileSync(new URL('../forja.html', import.meta.url), 'utf8');
assert.match(forja, /upscale na chegada em seis paginas sem travar nem esquentar: qual modulo e qual medida\? \(atual\)/);
assert.doesNotMatch(forja, /compilador LaTeX real no Moto G15 — qual motor livre/);
console.log('texlyre-compilador-1369 ok');
