// Patch externo G31-G33 auditado: detector/IR/firewall/gates.
// Sugerido nao e provado: G33 mobile segue bloqueado sem campo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarContratoQwen, snapshotGeometria, aplicarDecisaoContextualQwen } from '../assets/manga-page-pipeline.js';
import { detectarLatex, normalizarPropostaLatexIA, validarLatexSeguro, renderizarConteudoLatex, escapeTextoLatex, conteudoDaRegiaoLatex } from '../assets/latex-ir.js';
import { gerarTexDeterministico } from '../assets/latex-pr1-pr2.js';
import { gerarLatexManga } from '../assets/latex-export.js';
import { avaliarG31, avaliarG32, avaliarG33, avaliarG34, avaliarG35, avaliarPortaoProducao } from '../assets/gates-g31-g33.js';

const regs = [{ id_regiao: 'p1-r1', bbox: { x0: 10, y0: 20, x1: 110, y1: 70 }, lineBoxes: [{ x0: 10, y0: 20, x1: 110, y1: 40 }] }];
const geo = snapshotGeometria(regs);
const q = { id_regiao: 'p1-r1', status: 'ok', kind: 'dialogue', confidence: .98, latex: '\\frac{a}{b}', mathKind: 'math', latexConfidence: .97, source: 'qwen-local', provenance: 'qwen-local' };
assert.equal(validarContratoQwen(q, regs).aceito, true);
assert.equal(validarContratoQwen({ ...q, bbox: { x0: 0 } }, regs).aceito, false, 'Qwen nao manda geometria');
assert.equal(validarContratoQwen({ ...q, mathKind: 'geometria' }, regs).aceito, false);
assert.equal(validarContratoQwen({ ...q, latexConfidence: 2 }, regs).aceito, false);
const aplicado = aplicarDecisaoContextualQwen(regs, [q]);
assert.equal(snapshotGeometria(aplicado.regioes), geo, 'geometria congelada');
assert.equal(aplicado.regioes[0].latexIR.kind, 'math');
assert.equal(aplicado.regioes[0].latexIR.latex, '\\frac{a}{b}');

const ir = normalizarPropostaLatexIA(q, { page: 1, original: 'a/b' });
assert.equal(ir.kind, 'math'); assert.equal(ir.original, 'a/b');
assert.equal(validarLatexSeguro(ir.latex).ok, true);
assert.equal(validarLatexSeguro('\\input{evil}').ok, false);
assert.equal(validarLatexSeguro('\\write18{evil}').ok, false);
assert.equal(validarLatexSeguro('\\href{https://x}{y}').ok, false, 'fora da allowlist');
assert.equal(validarLatexSeguro('\\frac{a}{b').ok, false, 'chaves');
assert.equal(normalizarPropostaLatexIA({ latex: '\\input{evil}' }).kind, 'text');
assert.equal(conteudoDaRegiaoLatex({ latexIR: { kind: 'math', valid: true, latex: '\\input{evil}' }, traducao: 'oi' }), 'oi', 'IR forjado revalidado');

assert.equal(detectarLatex('preço $10 e $20').isLatex, false, 'preco nao e matematica');
assert.equal(renderizarConteudoLatex('preço $10 e $20'), 'preço \\$10 e \\$20');
assert.equal(detectarLatex('x = 10').kind, 'incerto');
assert.equal(detectarLatex('x = 10').isLatex, false);
assert.match(renderizarConteudoLatex('A área é \\(x^2+y^2\\)'), /\\\(x\^2\+y\^2\\\)/);
assert.match(renderizarConteudoLatex('vale \\frac{a}{b} fim'), /\\\(\\frac\{a\}\{b\}\\\)/);
assert.equal(escapeTextoLatex('a\\b {c}'), 'a\\textbackslash{}b \\{c\\}', 'escape nao quebra o proprio comando');

const page = { pagina: 1, origW: 1000, origH: 1400, artePath: 'p001-arte.png', detectados: 1, descartados: [], regioes: [{ id: 'r1', tipo: 'fala', ordem: 1, bbox: { x0: 100, y0: 100, x1: 500, y1: 250 }, textoOriginal: 'a/b', traducao: '\\frac{a}{b}', fonte: 'Comic Neue', tamanhoBp: 14 }] };
assert.match(gerarTexDeterministico([page]), /\\\(\\frac\{a\}\{b\}\\\)/);
const manga = gerarLatexManga([{ bubbles: [{ id: 1, type: 'fala', bbox: { x0: .1, y0: .1, x1: .5, y1: .3 }, translation: 'área \\(x^2\\)' }] }]);
assert.match(manga, /\\\(x\^2\\\)/);
assert.ok(!manga.includes('textbackslash'), 'export nao destroi matematica');

const g31 = avaliarG31({ qwenAccepted: true, irValid: true, geometriaAlteradaPorIA: false, latexUnsafe: false, provenanceMissing: false });
const g32 = avaliarG32({ g31, texOk: true, pdfBytes: 100, paginasEntrada: 1, paginasPdf: 1, overflow: false, fontMissing: false });
const g33 = avaliarG33({ g32, preflightOk: true, rasterQcOk: true, bleedOk: true, trimBleedBoxOk: true, mobileField: false });
assert.equal(g31.pronto, true); assert.equal(g32.pronto, true); assert.equal(g33.pronto, false);
assert.ok(g33.bloqueios.includes('g33-mobile-nao-provado'));
assert.equal(avaliarPortaoProducao({ g31, g32, g33 }).pronto, false, 'portao injetado nao e confiado');
assert.equal(avaliarG32({ g31, texOk: true }).pronto, false, 'sem PDF medido nao passa');
assert.equal(avaliarG31({ qwenAccepted: true, irValid: true }).pronto, false, 'sem evidencia nao passa');
assert.equal(avaliarG33({ g32 }).pronto, false);
const g33ok = avaliarG33({ g32, preflightOk: true, rasterQcOk: true, bleedOk: true, trimBleedBoxOk: true, mobileField: true });
assert.equal(avaliarG34({ g33: g33ok }).pronto, false, 'Actions/Pages sem prova nao passa');
const g34 = avaliarG34({ g33: g33ok, actionsOk: true, pagesOk: true, commitSha: 'abc', actionsSha: 'abc', pagesSha: 'abc', versaoEsperada: '1.2.96', versaoRemota: '1.2.96' });
assert.equal(g34.pronto, true);
assert.equal(avaliarG34({ g33: g33ok, actionsOk: true, pagesOk: true, commitSha: 'abc', actionsSha: 'abc', pagesSha: 'xyz', versaoEsperada: '1.2.96', versaoRemota: '1.2.96' }).pronto, false, 'SHA divergente bloqueia');
assert.equal(avaliarG35({ g34 }).pronto, false, 'campo/decisao pendentes bloqueiam');
const g35 = avaliarG35({ g34, aparelhoNomeado: true, campoFrio: true, paginaLimpa: true, palavraGustavo: true });
assert.equal(g35.pronto, true);
// cadeia completa so da evidencia crua, nunca de portao injetado
assert.equal(avaliarPortaoProducao({
  qwenAccepted: true, irValid: true, geometriaAlteradaPorIA: false,
  latexUnsafe: false, provenanceMissing: false,
  texOk: true, pdfBytes: 100, paginasEntrada: 1, paginasPdf: 1,
  overflow: false, fontMissing: false,
  preflightOk: true, rasterQcOk: true, bleedOk: true,
  trimBleedBoxOk: true, mobileField: true,
  actionsOk: true, pagesOk: true, commitSha: 'abc',
  actionsSha: 'abc', pagesSha: 'abc',
  versaoEsperada: '1.2.96', versaoRemota: '1.2.96',
  aparelhoNomeado: true, campoFrio: true, paginaLimpa: true,
  palavraGustavo: true }).pronto, true);

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.ok(sw.includes("'latex-ir'") && sw.includes("'gates-g31-g33'"), 'SW precache modulos novos');
const lic = readFileSync(new URL('../licencas-js.html', import.meta.url), 'utf8');
assert.ok(lic.includes('assets/latex-ir.js') && lic.includes('assets/gates-g31-g33.js'));
console.log('g31-g33-latex-ir-1342 ok; G33 mobile bloqueado sem campo');
