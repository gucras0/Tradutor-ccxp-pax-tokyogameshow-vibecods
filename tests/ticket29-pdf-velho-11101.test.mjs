// Ticket #29: PDF gerado na 1.1.99 (06:08Z), ticket aberto na
// 1.1.100 (06:09Z) sem gerar PDF novo — arquivo velho, mesmo nome,
// em inglês. Nome carimbado versão+hora + relatório do overlay no
// log (cobertura aceita/recusada) pra nunca mais ser cego.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stampedPdfName, tryOverlayPdf } from '../assets/basico.js';

const d = new Date(2026, 11, 10, 3, 15, 7);
assert.equal(stampedPdfName('D6 System - Corebook-traduzido.pdf', '1.1.111', d),
  'D6 System - Corebook-traduzido-v1.1.111-20261210-031507.pdf');
assert.notEqual(stampedPdfName('a.pdf', '1.1.111', d),
  stampedPdfName('a.pdf', '1.1.100', d), 'versão muda o nome');

// Relatório sai mesmo no fallback (antes: catch calado, ticket cego)
const reports = [];
const none = await tryOverlayPdf(null,
  { layoutPages: [], parts: [], pages: [] },
  { name: 'livro.pdf', arrayBuffer: async () => new ArrayBuffer(0) },
  { onReport: r => reports.push(r) });
assert.equal(none, null);
assert.deepEqual(reports, [{ kind: 'diagramado-sempre', accepted: false }]);

const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(src.includes('diagramado-sempre'), 'regra nova no log/código');
assert.ok(src.includes('const fileName = stampedPdfName(name)'), 'baixar PDF usa nome carimbado');
assert.ok(src.includes('abre o arquivo novo'), 'etapa final nomeia arquivo novo');
console.log('ticket29: nome carimbado + relatório overlay no log ok');
