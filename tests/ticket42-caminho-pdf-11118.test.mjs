// Ticket #42 (1.1.118): a prova da ordem simula a montagem página por
// página; o PDF pode sair pelo fluxo contínuo anti-branco e a página 1
// do PDF ser outra. Agora exportPdfBook grava o caminho realmente usado
// e a licença na primeira/última página do documento RENDERIZADO.
// Prova: PDF real (pdf-lib), um caso que força o fluxo, um que não força
// e um de matéria inicial verdadeira. Livro inventado, sem dado real.
import assert from 'node:assert'; import fs from 'node:fs';
import { exportPdfBook } from '../assets/api.js';
import { createUnifiedLog, unifiedLogText } from '../assets/terminal.js';

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local pra prova real');

const N = 83;
const OGL = 'LICENÇA DE JOGO ABERTO Versão 1.0a Designação de Identidade do Produto. ';
const bodyFor = (p, frontLicense) =>
  (p === 1 && !frontLicense) ? 'INTRODUÇÃO ao sistema de dados. ' + 'Texto de abertura do livro. '.repeat(30)
  : (p === 1 && frontLicense) || p >= 81 ? OGL + 'Conteúdo de Jogo Aberto. '.repeat(30)
  : 'Regras da página ' + p + '. ' + 'Texto das regras do jogo. '.repeat(30);
const originalFor = (p, frontLicense) =>
  (p === 1 && !frontLicense) ? 'INTRODUCTION to the dice system. ' + 'Opening text of the book. '.repeat(30)
  : (p === 1 && frontLicense) || p >= 81 ? 'OPEN GAME LICENSE Version 1.0a Designation of Product Identity. ' + 'Open Game Content. '.repeat(30)
  : 'Rules of page ' + p + '. ' + 'Game rules text. '.repeat(30);

const build = ({ frontLicense = false, markers = 'absolutos' } = {}) => {
  const pages = Array.from({ length: N }, (_, i) => originalFor(i + 1, frontLicense));
  const parts = [];
  for (let s = 1; s <= N; s += 8) {
    const e = Math.min(N, s + 7);
    let translation = '';
    for (let p = s; p <= e; p++)
      translation += (markers === 'so-no-fim' && p !== N ? '' : `<!-- página ${p} -->\n`) +
        bodyFor(p, frontLicense) + '\n\n';
    if (markers === 'so-no-fim') translation = '<!-- página 83 -->\n' + translation.replace(/<!-- página 83 -->\n/, '');
    parts.push({ start: s, end: e, translation, source: '' });
  }
  const size = { width: 612, height: 792 };
  return { pdfName: 'livro-inventado.pdf', targetLanguage: 'português brasileiro', pages, parts,
    pageSizes: pages.map(() => size),
    layoutPages: pages.map((_, i) => ({ ...size, columns: 2, items: [], images: [],
      boxes: [], fonts: [], fontFiles: [], number: i + 1 })) };
};

// 1) NÃO força o fluxo: marcador em toda página -> caminho 'pagina'
{
  const project = build();
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  await exportPdfBook(project, { pdfLib });
  const got = project.pdfReal;
  assert.ok(got, 'pdfReal gravado'); assert.strictEqual(project.pdfPath, 'pagina', 'pdfPath segue string');
  assert.strictEqual(got.path, 'pagina', 'caminho página por página: ' + JSON.stringify(got));
  assert.strictEqual(got.why, '');
  assert.strictEqual(got.pages, N);
  assert.strictEqual(got.firstPage, 1);
  assert.strictEqual(got.firstLicense, false, 'p.1 do PDF é introdução');
  assert.strictEqual(got.lastLicense, true, 'licença no fim do PDF');
}

// 2) FORÇA o fluxo: marcador só na última página (print do Gustavo)
{
  const project = build({ markers: 'so-no-fim' });
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  await exportPdfBook(project, { pdfLib });
  const got = project.pdfReal;
  assert.strictEqual(got.path, 'fluxo', 'caminho fluxo contínuo: ' + JSON.stringify(got));
  assert.ok(['texto-perdido', 'nao-coube', 'paginas-vazias', 'concentrado'].includes(got.why), 'motivo: ' + got.why); assert.strictEqual(project.pdfPath, 'fluxo');
  assert.strictEqual(got.firstPage, 1);
  assert.strictEqual(got.firstLicense, false,
    'fluxo contínuo começa na parte 1 (introdução), não na licença');
}

// 3) Matéria inicial verdadeira: original da p.1 é licença -> PDF real
//    tem licença na p.1 e o original confirma (não é defeito)
{
  const project = build({ frontLicense: true });
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  await exportPdfBook(project, { pdfLib });
  const got = project.pdfReal;
  assert.strictEqual(got.firstLicense, true, 'p.1 do PDF é licença (matéria inicial)');
  const { orderProof } = await import('../assets/diagrama.js');
  const proof = orderProof(project);
  assert.strictEqual(proof.frontMatter, true, 'prova diz matéria inicial');
  assert.strictEqual(proof.suspect, false);
}

// 4) Log: linha 'info' existente leva caminho e números do PDF real
const { pdfPathReport } = await import('../assets/diagrama.js');
const log = createUnifiedLog();
const rep0 = pdfPathReport({ path: 'fluxo', why: 'paginas-vazias', pages: 83, firstPage: 1, firstLicense: false, lastLicense: true });
log.push('info', rep0.log);
const line = unifiedLogText(log, 'pt');
for (const frag of ['caminho do PDF: fluxo (paginas-vazias)', 'páginas=83',
  'pdfFirstPage=1', 'pdfFirstLicense=0', 'pdfLastLicense=1'])
  assert.ok(line.includes(frag), 'log sem ' + frag + ': ' + line);

// 5) Tela: texto vem de pdfPathReport (fora da carga inicial); aviso no fluxo
const flowRep = pdfPathReport({ path: 'fluxo', why: 'paginas-vazias', pages: 83, firstPage: 1, firstLicense: false, lastLicense: true });
assert.ok(flowRep.text.includes('A prova da ordem acima NÃO vale para este PDF'), 'aviso do fluxo');
assert.ok(flowRep.text.includes('fluxo contínuo (paginas-vazias)'));
const pageRep = pdfPathReport({ path: 'pagina', why: '', pages: 83, firstPage: 1, firstLicense: true, lastLicense: false });
assert.ok(!pageRep.text.includes('NÃO vale'), 'sem aviso quando é página por página');
assert.ok(pageRep.text.includes('ela é licença/designação'));
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('api.showPdfPath?.(project.pdfReal, logUnified)'), 'fiação no clique de gerar');
// showPdfPath sem navegador: só loga (e não quebra)
const logged = []; (await import('../assets/diagrama.js')).showPdfPath(
  { path: 'pagina', why: '', pages: 83, firstPage: 1, firstLicense: false, lastLicense: true }, (k, d) => logged.push([k, d]));
assert.strictEqual(logged.length, 1); assert.strictEqual(logged[0][0], 'info');
assert.ok(logged[0][1].what.includes('caminho do PDF: pagina'));
const apiSrc = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(apiSrc.includes('export { applyPreTranslations, orderProof, conferirOrdemPaginas, partPageMarkers, pdfPathReport, showPdfPath, proofText }'), 'api reexporta');

// 6) Adaptado ao contrato 1.1.118 local: números do PDF real entram
// no order-proof guardado e prova nao-gerado não apaga a do PDF.
assert.ok(basico.includes("'pdfPages','pdfFirstPage','pdfFirstLicense','pdfLastLicense'"), 'campos guardados');
assert.ok(basico.includes("nao-gerado não apaga prova de PDF já gerado"), 'nao-gerado não apaga prova do PDF');
const terminal = fs.readFileSync('assets/terminal.js', 'utf8');
assert.ok(terminal.includes("'pdfPages','pdfFirstPage','pdfFirstLicense','pdfLastLicense'"), 'allowlist log');
log.push('order-proof', { what: 'PDF saiu pelo fluxo contínuo', pages: 83, ready: 11, parts: 11,
  pdfPath: 'fluxo', pdfPages: 83, pdfFirstPage: 2, pdfFirstLicense: 1, pdfLastLicense: 1 });
const proofLine = unifiedLogText(log, 'pt');
for (const frag of ['pdfPath=fluxo', 'pdfPages=83', 'pdfFirstPage=2', 'pdfFirstLicense=1', 'pdfLastLicense=1'])
  assert.ok(proofLine.includes(frag), 'order-proof sem ' + frag + ': ' + proofLine);

console.log('ticket42-caminho-pdf-11118: caminho do PDF real gravado (página e fluxo), matéria inicial, log e aviso — ok');
