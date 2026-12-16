// Revisão externa 4 (labs63): 6 achados conferidos no código real.
// 1 língua livre em escrita não-latina sem (código) não some mais;
// 2 divisória/relatório do PDF único preservam WinAnsi (acento);
// 3 Mais opções não fecha a cada re-render; 4 cancelar seletor de
// arquivo não quebra nem derruba o vídeo; ondrop valida índice;
// 5 basico.js que falha mostra erro em #erro; 6 .file ancora o input.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freeLanguage, hashLang, winAnsiSafe, winAnsiReadable, buildSinglePdf, promptLanguageName, pdfFileName }
  from '../assets/multilingue.js';

const app = readFileSync('assets/app.js', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
const index = readFileSync('index.html', 'utf8');
const boot = readFileSync('assets/boot.js', 'utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

// --- 1: escrita não-latina sem (código): hash determinístico ---
const nko = freeLanguage('ߒߞߏ');
assert.ok(nko, 'língua não-latina não retorna null silencioso');
assert.equal(nko.free, true);
assert.match(nko.code, /^x-[a-z0-9]+$/, 'código ASCII curto');
assert.equal(freeLanguage('ߒߞߏ').code, nko.code, 'mesmo nome, mesmo código');
assert.equal(hashLang('ߒߞߏ'), nko.code);
assert.notEqual(freeLanguage('ꦧꦱꦗꦮ').code, nko.code, 'nome diferente, código diferente');
assert.match(promptLanguageName(nko), /ߒߞߏ \(x-[a-z0-9]+\)/, 'nome legível + âncora no prompt');
assert.match(pdfFileName('livro.pdf', nko), /^livro-x-[a-z0-9]+\.pdf$/, 'nome de arquivo ASCII');
assert.equal(freeLanguage('língua do povo X (xyz)').code, 'xyz', '(código) continua mandando');
assert.equal(freeLanguage('guarani').code, 'gn', 'catálogo continua mandando');
assert.equal(freeLanguage('   '), null, 'vazio continua null');

// --- 2: WinAnsi preservado, troca tipográfica, sem ????? ---
assert.equal(winAnsiSafe('português — “citação” · 3 × 4…'), 'português - "citação" · 3 x 4...');
assert.equal(winAnsiSafe('ação, coração, ñandú, açúcar'), 'ação, coração, ñandú, açúcar', 'acento fica');
assert.equal(winAnsiSafe('meia–risca e ‘aspas’'), "meia-risca e 'aspas'");
assert.equal(winAnsiReadable('português'), true);
assert.equal(winAnsiReadable('ߒߞߏ'), false, 'nome não-latino não é legível em WinAnsi');
assert.equal(winAnsiReadable('日本語'), false);

// PDF único de verdade, se o pdf-lib estiver no /tmp (mesmo padrão
// de pdf-unico-leve.test.mjs): divisória com acento não quebra, e
// nome não-latino sem fonte que cubra ancora no código.
let pdfLib = null; try { pdfLib = await import('/tmp/pdf-lib.esm.min.js'); } catch {}
if (pdfLib) {
  const mk = async label => {
    const d = await pdfLib.PDFDocument.create();
    const f = await d.embedFont(pdfLib.StandardFonts.Helvetica);
    d.addPage([595, 842]).drawText(label, { x: 50, y: 800, size: 14, font: f });
    return d.save();
  };
  const done = [
    { item: { lang: { code: 'pt-BR', ptName: 'português brasileiro' } }, result: { pdfBytes: await mk('pt'), delivery: { status: 'VERIFIED' } } },
    { item: { lang: { code: nko.code, ptName: 'ߒߞߏ' } }, result: { pdfBytes: await mk('nko'), delivery: { status: 'VERIFIED' } } }
  ];
  const single = await buildSinglePdf(pdfLib,
    { bookName: 'Meu Livro — edição ×2.pdf', done, report: '# Relatório\nlíngua: português · estimativa × gasto' });
  const back = await pdfLib.PDFDocument.load(single.bytes);
  assert.equal(back.getPageCount(), 2 * 2 + 1, 'divisória+página por língua + relatório');
  assert.deepEqual(single.anchoredDividers, [nko.code], 'sem fonte que cubra, âncora é o código (dito, não ?????)');
  assert.ok(back.catalog.get(pdfLib.PDFName.of('Outlines')), 'marcadores no catálogo');
  // fontkit/fonte quebrados não derrubam o PDF único: ancora no código
  const broken = await buildSinglePdf(pdfLib, { bookName: 'livro.pdf', done, report: 'x',
    fontkit: { create: () => ({ characterSet: [] }) },
    unicodeFonts: { bold: new Uint8Array([1, 2, 3]), regular: new Uint8Array([4, 5, 6]) } });
  assert.deepEqual(broken.anchoredDividers, [nko.code], 'fonte inválida cai pra âncora, sem quebrar');
}

// --- 3: Mais opções preserva open em state (incl. renderUploads) ---
assert.match(app, /moreOpen:\{\}/, 'estado do aberto/fechado existe');
assert.match(app, /d\.open=!!state\.moreOpen\?\.\[label\]/, 'recriar restaura o open');
assert.match(app, /d\.ontoggle=\(\)=>\{\(state\.moreOpen\?\?=\{\}\)\[label\]=d\.open\}/, 'toggle grava em state');
assert.match(app, /const uploadsMore=moreOptions\('Mais opções: biblioteca, privacidade e acessibilidade'\)/,
  'o Mais opções de renderUploads usa o mesmo moreOptions');
// basico.js 1.1.106: details dinâmicos recolhem telemetria/formatos;
// o de formatos preserva open ao recriar (não fecha na cara da pessoa)
assert.ok(basico.includes('formatos.open = !!formatosAbertos'),
  'details de formatos preserva open ao recriar');

// --- 4: cancelar seletor não quebra; ondrop valida ---
assert.ok(!app.includes('files[0]'), 'nenhum files[0] sem guarda sobrou em app.js');
for (const input of ['importInput', 'ocrInput', 'subInput', 'whisperInput', 'videoInput', 'audioInput', 'memImport', 'interopImport'])
  assert.match(app, new RegExp(input + '\\.files\\?\\.\\[0\\];if\\(!file\\)return'),
    input + ' guarda antes de usar');
const video = app.slice(app.indexOf('videoInput.onchange'));
assert.ok(video.indexOf('if(!file)return') < video.indexOf('revokeObjectURL'),
  'vídeo: guarda antes de revoke/remove (cancelar não derruba o atual)');
assert.match(app, /Number\.isInteger\(from\)\|\|from<0\|\|from>=review\.bubbles\.length/,
  'ondrop valida inteiro e faixa (NaN não apaga balão)');
// basico.js já espalhava files com guarda de vazio
assert.match(basico, /\[\.\.\.\(\$\('livro'\)\.files \|\| \[\]\)\]/, 'basico livro: cancelar = lista vazia');
assert.match(basico, /\[\.\.\.\(\$\('carga'\)\.files \|\| \[\]\)\]/, 'basico carga: cancelar = lista vazia');
assert.ok(!basico.includes('ondrop'), 'basico sem ondrop');

// --- 5: basico.js falhando mostra erro, primeira tela é HTML puro ---
assert.ok(index.includes('assets/boot.js?v=' + V) && boot.includes("import('./basico.js?v=' + version"),
  'carrega via boot externo + import().catch');
assert.match(boot, /getElementById\('erro'\)/, 'erro vai pra #erro');
assert.ok(boot.includes('Não carregou o tradutor'), 'mensagem legível, botão não morre calado');
assert.ok(index.indexOf('id="traduzir"') < index.indexOf('assets/boot.js'),
  'formulário HTML vem antes do script (visível sem JS)');

// --- 6: .file ancora o input absoluto ---
assert.match(index, /\.file\{position:relative;/, '.file com position:relative');
assert.match(index, /\.file input\{position:absolute;/, 'input continua absoluto dentro dela');

console.log('revisao-externa4.test OK');
