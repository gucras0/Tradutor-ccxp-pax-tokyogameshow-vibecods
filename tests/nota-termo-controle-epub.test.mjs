// 1.1.7 — resposta da IA do Google conferida: ela não leu o código
// (inventário quase tudo "não"), então os dois pontos foram auditados
// aqui: caractere de controle do PDF no EPUB e nota de termo sem
// equivalente. Os dois eram reais.
import assert from 'node:assert';
import { createDocument, parseMarkdownBlocks } from '../assets/layout.js';
import { escapeXml, exportEpub } from '../assets/exportar.js';
import { buildPrompt, buildFixPrompt, englishResidueIssues } from '../assets/api.js';

// escapeXml tira inválido em XML 1.0 e mantém tab/quebra/acento.
assert.equal(escapeXml('a\u0000b\u0007c\u000Bd\u000Ce\u001Ff\uFFFEg\uFFFFh'), 'abcdefgh');
assert.equal(escapeXml('a\tb\nc coração <&>'), 'a\tb\nc coração &lt;&amp;&gt;');
assert.equal(escapeXml('solto \uD800 fim'), 'solto  fim', 'surrogate solto fora');
assert.equal(escapeXml('par \uD83D\uDE00 ok'), 'par \uD83D\uDE00 ok', 'par válido fica');

// EPUB com controle no título e no corpo: nenhum byte inválido sai.
const doc = createDocument({ kind: 'livro', title: 'Livro\u0001 Teste', pages: [
  { width: 486, height: 747, number: 1, columns: 1, images: [],
    blocks: parseMarkdownBlocks('# Capítulo\u0002 Um\n\nTexto com controle\u0007 e fumble [N. do T.: sem equivalente consagrado; falha crítica].') } ] });
const epubText = new TextDecoder().decode(exportEpub(doc, { language: 'pt-BR' }));
assert.ok(epubText.includes('Livro Teste') && epubText.includes('Capítulo Um') && epubText.includes('controle e fumble'), 'texto do EPUB sem caractere de controle');
assert.ok(epubText.includes('[N. do T.: sem equivalente consagrado; falha crítica]'), 'nota identificada no EPUB');

// Prompt: nota inline identificada, sem inventar, sem rodapé.
const prompt = buildPrompt({ source: '<!-- página 1 -->\nOn a fumble, drop the weapon.' }, [], {});
assert.ok(prompt.includes('[N. do T.: sem equivalente consagrado'), 'prompt pede nota identificada');
assert.ok(prompt.includes('sem rodapé'), 'nota inline, diagramação intacta');
const fix = buildFixPrompt({ source: 'fumble', translation: 'fumble [N. do T.: falha crítica]' }, ['x'], [], {});
assert.ok(fix.includes('Nota [N. do T.: ...]'), 'correção preserva a nota');

// Resíduo: palavra inglesa dentro da nota não é resíduo; fora, é.
assert.deepEqual(englishResidueIssues('Ele sofreu fumble [N. do T.: the worst roll].', 'português brasileiro'), []);
assert.ok(englishResidueIssues('the weapon caiu.', 'português brasileiro').length, 'resíduo real continua acusado');

console.log('ok nota-termo-controle-epub');
