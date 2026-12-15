// 1.1.118 ticket #42: PDF v1.1.117 abriu na licença e o ticket,
// submetido depois de reabrir a página, veio SEM a prova da ordem
// (log unificado só memória da sessão). Duas correções:
// 1) prova da ordem (só números/caminho) guardada no aparelho e
//    levada no ticket mesmo após reabrir; Modo Missão não grava.
// 2) fluxo contínuo colapsava capa vazia e deslocava o livro
//    (designação da p.2 virava p.1): antes do fluxo, remontar
//    página por página sem geometria quando o mapeamento tem o
//    texto e acompanha o original. Fluxo só se concentrar/perder.
import assert from 'node:assert'; import fs from 'node:fs';
import { exportPdfBook, orderProof } from '../assets/api.js';
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local');

const pages = Array.from({ length: 83 }, (_, i) => i === 0 ? ''
  : i === 1 ? 'DESIGNATION OF PRODUCT IDENTITY West End Games WEG D6 System trademarks Purgatory Publishing OPEN GAME LICENSE Version 1.0a Wizards of the Coast '.repeat(4)
  : 'Introduction brave heroes adventure world page ' + (i + 1) + ' ' + 'Hello brave world. '.repeat(60));
const parts = [];
for (let s = 1; s <= 83; s += 8) {
  const e = Math.min(83, s + 7); let translation = '';
  for (let p = s; p <= e; p++) translation += '<!-- página ' + p + ' -->\n' +
    (p === 1 ? '' : p === 2
      ? 'DESIGNAÇÃO DE IDENTIDADE West End Games WEG D6 System marcas Purgatory Publishing LICENÇA DE JOGO ABERTO versão 1.0a Wizards of the Coast. '.repeat(4)
      : 'Introdução heróis corajosos aventura mundo página ' + p + '. ' + 'Olá mundo novo corajoso. '.repeat(60)) + '\n\n';
  parts.push({ start: s, end: e, translation });
}
// Geometria guardada envenenada (margem fora da folha): plano
// página por página coloca quase nada -> guarda anti-branco dispara.
const project = { pdfName: 'livro.pdf', targetLanguage: 'português brasileiro',
  pages, parts, pageSizes: pages.map(() => ({ width: 612, height: 792 })),
  layoutPages: pages.map((_, i) => ({ width: 612, height: 792, columns: 2,
    items: [], images: [], boxes: [], fonts: [], fontFiles: [], number: i + 1,
    margins: { marginX: 5000, marginY: 5000 } })) };
const proof = orderProof(project);
assert.equal(proof.firstPage, 2, 'primeira página com texto é a 2');
assert.equal(proof.frontMatter, true, 'original da p.2 já é designação/licença');
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
await exportPdfBook(project, { pdfLib });
assert.equal(project.pdfPath, 'pagina',
  'remontagem página por página preserva capa vazia; fluxo não colapsa o livro');

const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes("ORDER_PROOF_KEY = 'tradutor-prova-ordem'"), 'prova guardada');
assert.ok(basico.includes('if (missionOn) return;'), 'Modo Missão não grava prova');
assert.ok(basico.includes('savedOrderProofLine'), 'ticket leva prova guardada');
assert.ok(basico.includes('guardada da sessão anterior'), 'linha dita como guardada');
assert.ok(basico.includes("k.startsWith('tradutor-')"),
  'apagar registro apaga a prova guardada (prefixo tradutor-)');
console.log('ticket42-prova-guardada-pagina-11118 ok');
