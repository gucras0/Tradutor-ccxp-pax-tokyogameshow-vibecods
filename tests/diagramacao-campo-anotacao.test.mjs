import assert from 'node:assert/strict';
import { cleanTranslationText, exportMarkdown } from '../assets/api.js';

// Campo 14/12/2026 v1.1.253: PDF/EPUB/HTML/TMX saíram com anotação
// de reparo impressa: "(Pe rokẽ hũ / hovy...) -> *Pe rokẽ hovy
// ojepe'a.*" Diagramação/exportação limpa local, sem gastar
// fichinha da pessoa: a correção já paga substitui a frase anterior.
const campo = "Maitei ko yvy ape ári. Pe rokẽ hũ koty pegua ojepe'a. (Pe rokẽ hũ / hovy...) -> *Pe rokẽ hovy ojepe'a.*";
assert.equal(cleanTranslationText(campo),
  "Maitei ko yvy ape ári. Pe rokẽ hovy ojepe'a.",
  'anotação de reparo não imprime; correção substitui a frase');
// Parêntese legítimo do livro fica.
assert.equal(cleanTranslationText('Ele saiu (cedo) para a aldeia.'),
  'Ele saiu (cedo) para a aldeia.');
// Seta legítima sem anotação entre parênteses fica.
assert.equal(cleanTranslationText('A -> B é o caminho.'), 'A -> B é o caminho.');
// Exportação do guardado limpa sem retraduzir.
assert.ok(!exportMarkdown({ parts: [{ translation: campo, start: 1 }] }).includes('->'),
  'exportação do guardado sem anotação');
console.log('diagramacao-campo-anotacao ok');
