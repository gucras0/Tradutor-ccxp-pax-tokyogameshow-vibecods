import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const mesa = read('mesa-livre.html');
assert.match(mesa, /<title>Mesa Livre/);
assert.match(mesa, /Rolagem de Característica/);
assert.match(mesa, /Carta Selvagem/);
assert.match(mesa, /Explosão Pequena/);
// termos oficiais PT-BR (nomes e numeros, sem texto de livro)
const dados = read('assets/vtt-dados.js');
for (const termo of ['Consertar','Defesa total (Aparar)',"['Defesa total (Aparar)', 4]",'Alvo Vulnerável','Atacante Distraído','Exausto','Incapacitado','Pontos de Poder','Estágio'])
  assert.ok(dados.includes(termo), termo);
for (const termo of ['Benes +','Absorção (1 Bene)','Dado Selvagem','Ampliações','Movimentação','Penetração de Armadura','Modelo de Cone','Explosão Média','Explosão Grande'])
  assert.ok(mesa.includes(termo), termo);
assert.doesNotMatch(mesa + dados, /Benny|Reparar|prone|ampliação\(ões\)|Rolar traço|\+ Extra/);
assert.match(mesa, /\+ Figurante/);
assert.match(mesa, /Atributo ou Perícia/);
assert.match(mesa, /material de fã gratuito, sem afiliação e sem texto de livro/);
assert.match(mesa, /v1.2.170/);
for (const trecho of ['viewport-fit=cover','env(safe-area-inset-bottom)','id="bTela"','Tela cheia','min-height:62px','min-height:54px','requestAnimationFrame','Math.min(devicePixelRatio||1,1.5)','ultimoToque','oncontextmenu'])
  assert.match(mesa, new RegExp(trecho.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
assert.ok(mesa.indexOf('<footer') < mesa.indexOf('<nav id="abas"'), 'abas embaixo, por último');
assert.match(mesa, /data-p="sw"/);
assert.match(mesa, /id="dTraco"/);
assert.match(mesa, /id="dDano"/);
assert.doesNotMatch(mesa.replace(/https:\/\/(generativelanguage\.googleapis\.com|api\.openai\.com|discord\.com|www\.youtube\.com|www\.google\.com)/g,''), /https?:\/\//); // so gerador externo com chave da pessoa, no toque
assert.doesNotMatch(mesa, /eval\(|innerHTML|WebSocket/);
assert.equal((mesa.match(/fetch\(/g)||[]).length, 3); // versao.txt sem cache + dois geradores externos no toque
assert.match(read('index.html'), /href="mesa-livre\.html\?v=1.2.170"/);
assert.match(read('vtt.html'), /mesa-livre\.html/);
assert.doesNotMatch(read('index.html'), /href="vtt\.html"/);
assert.doesNotMatch(mesa, /href="vtt\.html"/);
for (const trecho of ['Escudo do Mestre','Oráculo solo','Gerar ficha','Importar texto','Névoa','Desenhar','Régua','Meu PDF','Música da banda','gravewright-drawing','vtt-dados','data-p="regras"'])
  assert.match(mesa, new RegExp(trecho.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
assert.match(read('sw.js'), /'mesa-livre\.html'/);
assert.equal(read('versao.txt').trim(), '1.2.170');
console.log('mesa-livre-1350 ok');
