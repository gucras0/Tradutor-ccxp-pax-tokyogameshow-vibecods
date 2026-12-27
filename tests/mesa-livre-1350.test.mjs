import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const mesa = read('mesa-livre.html');
assert.match(mesa, /<title>Mesa Livre/);
assert.match(mesa, /Rolar traço/);
assert.match(mesa, /Carta Selvagem/);
assert.match(mesa, /Explosão P/);
assert.match(mesa, /material de fã gratuito, sem afiliação e sem texto de livro/);
assert.match(mesa, /v1\.2\.102/);
for (const trecho of ['viewport-fit=cover','env(safe-area-inset-bottom)','id="bTela"','Tela cheia','min-height:62px','min-height:54px','requestAnimationFrame','Math.min(devicePixelRatio||1,1.5)','ultimoToque','oncontextmenu'])
  assert.match(mesa, new RegExp(trecho.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
assert.ok(mesa.indexOf('<footer') < mesa.indexOf('<nav id="abas"'), 'abas embaixo, por último');
assert.match(mesa, /data-p="sw"/);
assert.match(mesa, /id="dTraco"/);
assert.match(mesa, /id="dDano"/);
assert.doesNotMatch(mesa, /https?:\/\//);
assert.doesNotMatch(mesa, /eval\(|innerHTML|fetch\(|WebSocket/);
assert.match(read('index.html'), /href="mesa-livre\.html"/);
assert.match(read('vtt.html'), /mesa-livre\.html/);
assert.doesNotMatch(read('index.html'), /href="vtt\.html"/);
assert.doesNotMatch(mesa, /href="vtt\.html"/);
for (const trecho of ['Escudo do Mestre','Oráculo solo','Gerar ficha','Importar texto','Névoa','Desenhar','Régua','Meu PDF','Música da banda','gravewright-drawing','vtt-dados','data-p="regras"'])
  assert.match(mesa, new RegExp(trecho.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
assert.match(read('sw.js'), /'mesa-livre\.html'/);
assert.equal(read('versao.txt').trim(), '1.2.102');
console.log('mesa-livre-1350 ok');
