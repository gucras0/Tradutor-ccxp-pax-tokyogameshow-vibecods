// LIC-294 campo ZIP48 v1.1.318: entrada foi o traduzidos(47).zip de
// saída; pickZipInnerDocument escolheu a Pedra Roseta .md e retraduziu
// o diagnóstico, gastando fichinha e sem PDF de novo. Saída do próprio
// Tradutor não é documento-fonte: pedra/auditoria/relatorio/arca fora
// da escolha; ZIP só com saídas acusa nomeado, sem gastar.
import assert from 'node:assert/strict';
import { pickZipInnerDocument, isTranslatorOutputZip } from '../assets/tipos.js';
const zip48 = ['fixture-livro-com-foto-pedra-roseta-traduzido.md', 'auditoria.json', 'relatorio.txt'];
assert.equal(pickZipInnerDocument(zip48), null, 'Pedra Roseta nao e fonte');
assert.equal(isTranslatorOutputZip(zip48), true);
assert.equal(pickZipInnerDocument(['livro.pdf', 'auditoria.json', 'x-pedra-roseta.md']), 'livro.pdf');
assert.equal(pickZipInnerDocument(['capitulo.md', 'x-pedra-roseta-traduzido.md', 'relatorio.txt']), 'capitulo.md');
assert.equal(isTranslatorOutputZip(['livro.pdf', 'auditoria.json']), false, 'com PDF fonte nao barra');
assert.equal(isTranslatorOutputZip(['foto.png']), false);
console.log('campo-zip48-saida-reentrada-320 ok');
