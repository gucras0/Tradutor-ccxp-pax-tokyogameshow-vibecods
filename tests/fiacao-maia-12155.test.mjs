// Maia: rede balao chamada 1x/pagina, flag por regiao, erro
// nomeado se nao chamada, contagem visivel; fila contador mesmo
// objeto concluidas/total/etapa. Remover fiacao quebra o teste.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aplicarRedeBalaoPagina } from '../assets/manga-balao-rede.js';
import { estadoContadorFila } from '../assets/manga-fila-leve.js';

let chamadas = 0;
const regioes = [{ bbox: { x0: 0, y0: 0, x1: 10, y1: 10 } }, { bbox: { x0: 20, y0: 0, x1: 30, y1: 10 } }];
const r = await aplicarRedeBalaoPagina(regioes, { data: new Uint8ClampedArray(4), width: 1, height: 1 },
  () => { chamadas++; return [{ tipo: 'balao_recuperado', x: 40, y: 0, width: 5, height: 5,
    bbox: { x: 40, y: 0, width: 5, height: 5 } }]; },
  async () => ({ text: 'oi', origem: 'teste', escalaUsada: 2 }));
assert.equal(chamadas, 1, 'rede chamada uma vez por pagina');
assert.ok(regioes.every(b => b.redeBalaoAplicada === true), 'flag por regiao');
assert.equal(r.detectados, 2); assert.equal(r.aplicados, 3); assert.equal(r.recuperados, 1);
await assert.rejects(aplicarRedeBalaoPagina([], null, null), /ERR_REDE_BALAO_NAO_CHAMADA/);
const estado = { concluidas: 0, total: 0, etapa: '' };
const mesmo = estadoContadorFila(estado, { concluidas: 3, total: 50, etapa: 'upscale-chegada' });
assert.equal(mesmo, estado, 'mesmo objeto de estado');
assert.deepEqual([estado.concluidas, estado.total, estado.etapa], [3, 50, 'upscale-chegada']);
const manga = readFileSync('assets/manga.js', 'utf8');
assert.match(manga, /aplicarRedeBalaoPagina/, 'fiacao no manga.js');
assert.match(manga, /rede-balao pagina=/, 'contagem visivel no relatorio');
console.log('fiacao-maia-12155: ok');
