// SPDX-License-Identifier: AGPL-3.0-only
// Motor FALSO: prova so a ligacao, nao prova que o texlyre compila.
import assert from 'node:assert';
import { criarAdaptadorTexlyre } from '../assets/latex-texlyre.js';
import { compileLatexSandbox, fixtureSandboxUmaPagina } from '../assets/latex-engine-guard.js';
let pedido = null, sucesso = true;
class Falso { async compile(o) { pedido = o; return { success: sucesso, pdf: new Uint8Array([37, 80, 68, 70]), log: '' }; } }
const adapter = criarAdaptadorTexlyre({ XeLatex: Falso, runner: {}, arquivos: [{ path: 'p001-arte.png', content: 'x' }] });
const base = { tex: fixtureSandboxUmaPagina().tex, engine: 'xelatex', adapter,
  motor: { id: 'texlyre-busytex', licenca: 'AGPL-3.0', bytesTotal: 1000 }, usuarioConfirmouBytes: true };
const ok = await compileLatexSandbox(base);
assert.equal(ok.ok, true); assert.equal(ok.pronto, false);
assert.equal(pedido.shellEscape, false); assert.equal(pedido.additionalFiles.length, 1);
sucesso = false;
assert.equal((await compileLatexSandbox(base)).ok, false, 'falha do motor nao vira PDF');
assert.throws(() => criarAdaptadorTexlyre({}), /LATEX_ENGINE_UNAVAILABLE/);
console.log('latex-texlyre-adaptador ok');
