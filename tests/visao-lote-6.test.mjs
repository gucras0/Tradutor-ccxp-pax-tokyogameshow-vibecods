import assert from 'node:assert/strict';
import { detectMangaBatchWithVlm, PAGINAS_POR_PEDIDO } from '../assets/vlm-layout.js';
assert.equal(PAGINAS_POR_PEDIDO, 6);
const fala = { text: 'こんにちは', translation: 'Olá', type: 'fala', box_2d: [100, 100, 200, 200], order: 1, confidence: 0.95 };
let pedidos = 0, imagens = 0;
const fetchImpl = async (_url, init) => {
  pedidos++;
  const parts = JSON.parse(init.body).contents[0].parts;
  imagens = parts.filter(p => p.inlineData).length;
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ pages: [
    { page: 1, bubbles: [fala] }, { page: 2, bubbles: [], noText: true }, { page: 99, bubbles: [fala] }] }) }] } }] }) };
};
const paginas = [1, 2, 3, 4, 5, 6].map(n => ({ pageNumber: n, base64: 'AAAA', width: 600, height: 900 }));
const out = await detectMangaBatchWithVlm(paginas, { provider: 'gemini', apiKey: 'chave-de-teste' }, { fetchImpl, llmFeedback: false });
assert.equal(pedidos, 1);
assert.equal(imagens, 6);
assert.deepEqual([...out.keys()], [1, 2]);
assert.equal(out.get(1).bubbles[0].translation, 'Olá');
assert.equal(out.get(2).noText, true);
console.log('ok visao em lote de 6');
