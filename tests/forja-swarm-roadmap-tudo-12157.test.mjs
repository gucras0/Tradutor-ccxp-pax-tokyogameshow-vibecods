import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ITENS = [
  'limite 300 MB', 'ticket curto', 'página 3 de 50', 'rede de balão',
  'fila retoma 3 de 6', 'página limpa', 'OCR visão', 'contexto e glossário',
  'Qwen e NLLB', 'placa de vídeo da pessoa', 'LaTeX', 'EPUB MOBI PDF CBZ',
  'Mesa dois aparelhos', 'checkpoint', 'cache e versão', 'privacidade GPC',
  'licenças', 'classificador', 'seis páginas', 'campo frio',
  'publicação mesmo commit', 'tickets só Gustavo fecha', 'espinha de evidência',
  'arqueogenealogia breakthrough',
];

test('forja e swarm carregam todas as perguntas do roadmap ate terminar', () => {
  assert.equal(read('versao.txt').trim(), '1.2.161');
  for (const pagina of ['forja.html', 'swarm.html']) {
    const html = read(pagina);
    assert.match(html, /v1\.2\.161/, pagina + ' versao');
    assert.match(html, /id="roadmap-todas-perguntas"/, pagina + ' secao visivel');
    assert.match(html, /id="roadmap-copiavel"/, pagina + ' texto copiavel');
    assert.match(html, /TODAS AS PERGUNTAS DO ROADMAP ATÉ TERMINAR O PROJETO/, pagina + ' titulo');
    for (const [i, item] of ITENS.entries())
      assert.ok(html.toLowerCase().includes(item.toLowerCase()), `${pagina} item ${i + 1}: ${item}`);
    for (const trecho of ['campo NÃO PROVADO', 'nenhum ticket fechado', 'aviso oficial nenhum',
      'não limpar dados', 'feito local', 'falta campo', 'Sete vozes', 'hardware',
      'software', 'alternativas', 'árvore ASCII', 'pagina'])
      assert.ok(html.includes(trecho), `${pagina}: ${trecho}`);
    assert.doesNotMatch(html, /sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}/, pagina + ' sem chave');
  }
  for (const pagina of ['forja.html', 'swarm.html']) {
    const html = read(pagina);
    for (const trecho of ['ordem barata', 'Cards de estado', 'perguntas disparadoras',
      'árvore ASCII', 'circuito', 'contratos', 'JavaScript módulos', 'worker',
      'service worker cache', 'IndexedDB', 'OPFS', 'ORT WASM WebGPU', 'canvas tiles',
      'Moto G15 CPU GPU RAM calor bateria rede', 'temperatura null',
      'Qwen sem pixels', 'região nunca apaga', 'Prova local barata',
      'nenhum ticket fechado pela IA', 'Gustavo decide'])
      assert.ok(html.includes(trecho), `${pagina} enriquecido: ${trecho}`);
    assert.doesNotMatch(html, /Gustavo autorizou.*IA.*fechar ticket/i, pagina + ' sem autorizacao falsa');
  }
  const forja = read('forja.html');
  assert.match(forja, /ROADMAP TODAS PERGUNTAS/, 'capsula gerada carrega roadmap inteiro');
});
