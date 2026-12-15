import assert from 'node:assert/strict';
import { cleanTranslationText, exportMarkdown } from '../assets/api.js';

// Campo 14/12/2026 v1.1.257: PDF/EPUB/HTML/Roseta saíram com
// alternativas do reparo impressas: "Pe rokẽ hũ (he'õva) / Pe rokẽ
// hovy oikeha ojepe'a. (Pe rokẽ hovy ojepe'a)." Diagramação limpa
// local, sem fichinha: fica só a frase final já paga.
const campo = "Maitei ko yvy ape ári. Pe rokẽ hũ (he'õva) / Pe rokẽ hovy oikeha ojepe'a. (Pe rokẽ hovy ojepe'a).";
assert.equal(cleanTranslationText(campo),
  "Maitei ko yvy ape ári. Pe rokẽ hovy ojepe'a.",
  'alternativas não imprimem; frase final substitui a frase com barra');
// Parêntese legítimo fica.
assert.equal(cleanTranslationText('Ele saiu (cedo) para a aldeia.'),
  'Ele saiu (cedo) para a aldeia.');
// Barra legítima sem frase final repetida fica.
assert.equal(cleanTranslationText('Ataque / defesa: escolha um.'),
  'Ataque / defesa: escolha um.');
// Parêntese final com conteúdo novo (nota) fica.
assert.equal(cleanTranslationText('Ele saiu / voltou cedo. (Nota do autor sobre a aldeia.)'),
  'Ele saiu / voltou cedo. (Nota do autor sobre a aldeia.)');
// Exportação do guardado limpa sem retraduzir.
assert.ok(!exportMarkdown({ parts: [{ translation: campo, start: 1 }] }).includes(' / '),
  'exportação do guardado sem alternativas');
console.log('diagramacao-alternativas-174 ok');
