import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rolarExplosivo, rolarTraco, rolarDano, criarBaralhoAcao,
  comprarCartaAcao, textoResultadoTraco, criarToken, moverToken,
  revelarNevoa, gerarFicha, derivadosFicha,
  ATRIBUTOS_FICHA, resultadoDano,
  ordenarIniciativa } from '../assets/vtt-dados.js';

// Pagina VTT no site (26/12): Gustavo pediu o VTT no GitHub/site e
// aplicativo no celular. GitHub Pages e estatico: nao roda o servidor
// Django/Python do Gravewright. A pagina e a mesa leve de dados que
// roda no celular (PWA) + caminho honesto para o Gravewright.
const seq = valores => { let i = 0; return () => valores[i++]; };

// Dado explosivo (As): maximo rola de novo e soma.
assert.deepEqual(rolarExplosivo(6, seq([6, 6, 3])),
  { lados: 6, rolagens: [6, 6, 3], total: 15, ases: 2 });
assert.deepEqual(rolarExplosivo(8, seq([5])),
  { lados: 8, rolagens: [5], total: 5, ases: 0 });
assert.throws(() => rolarExplosivo(7), /dado-invalido/);

// Traco Carta Selvagem: dado do traco + Dado Selvagem d6, vale o maior,
// alvo 4, cada 4 acima e uma Ampliacao.
const sucesso = rolarTraco({ lados: 8, modificador: 0, alvo: 4,
  cartaSelvagem: true }, seq([8, 2, 3]));
assert.equal(sucesso.traco.total, 10);
assert.equal(sucesso.selvagem.total, 3);
assert.equal(sucesso.total, 10);
assert.equal(sucesso.sucesso, true);
assert.equal(sucesso.ampliacoes, 1);
assert.match(textoResultadoTraco(sucesso), /Sucesso com 1 Amplia/);

const falha = rolarTraco({ lados: 6, modificador: -2, alvo: 4,
  cartaSelvagem: true }, seq([3, 5]));
assert.equal(falha.total, 3);
assert.equal(falha.sucesso, false);
assert.equal(falha.ampliacoes, 0);

const extra = rolarTraco({ lados: 10, modificador: 1, alvo: 4,
  cartaSelvagem: false }, seq([9]));
assert.equal(extra.selvagem, null);
assert.equal(extra.total, 10);
assert.equal(extra.ampliacoes, 1);

// Dano soma dados explosivos, sem Dado Selvagem.
const dano = rolarDano({ dados: [8, 6], modificador: 2 }, seq([8, 4, 6, 1]));
assert.equal(dano.total, 8 + 4 + 6 + 1 + 2);
assert.equal(dano.dados.length, 2);

// Baralho de acao: 54 cartas (52 + 2 curingas), compra sem repetir.
const baralho = criarBaralhoAcao(seq(Array.from({ length: 60 }, () => 0.5)));
assert.equal(baralho.length, 54);
assert.equal(baralho.filter(c => c.curinga).length, 2);
const compra = comprarCartaAcao(baralho);
assert.equal(compra.restantes.length, 53);
assert.ok(compra.carta.nome);

// Pagina PWA no celular: manifesto, instalacao, offline, links e
// honestidade sobre o servidor (Pages nao roda Django).
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const vtt = read('mesa-livre.html'); // só Mesa Livre é a mesa; vtt.html redireciona
assert.match(vtt, /manifest\.webmanifest/);
assert.match(vtt, /assets\/vtt-dados\.js\?v=1\.2\.130/);
assert.match(vtt, /tela inicial/i);
assert.match(vtt, /GitHub Pages/);
assert.match(vtt, /Django/);
assert.match(vtt, /gravewright\.com/);
assert.match(read('assets/gravewright-hand.js'), /github\.com\/Gravewright\/gravewright/);
assert.match(vtt, /sem texto do livro/i);
assert.match(vtt, /v1\.2\.130/);
assert.match(read('index.html'), /href="mesa-livre\.html\?v=1.2.132"/);
assert.doesNotMatch(read('index.html'), /href="vtt\.html"/);
assert.match(read('vtt.html'), /url=mesa-livre\.html/);
assert.match(read('sw.js'), /'mesa-livre\.html'/);
assert.match(read('sw.js'), /'vtt-dados'/);
assert.match(read('licencas-js.html'), /assets\/vtt-dados\.js/);
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.shortcuts.length, 1,
  'atalho PWA unico segue Traduzir; mesa entra pelo rodape');

// Outros VTT JS adaptados por ideia (sem copiar codigo): mapa com
// token que anda e nevoa que revela, como Dungeon Revealer (ISC) e
// Dungeon Club (MIT) fazem no navegador.
const token = criarToken('Heroi', 0.5, 0.5);
assert.equal(token.nome, 'Heroi');
assert.deepEqual(moverToken(token, 2, -1), { ...token, x: 1, y: 0 });
assert.deepEqual(moverToken(token, 0.25, 0.75), { ...token, x: 0.25, y: 0.75 });
const nevoa = revelarNevoa([], 0.5, 0.5, 0.1);
assert.equal(nevoa.length, 1);
assert.equal(revelarNevoa(nevoa, 0.2, 0.2, 0.1).length, 2);
assert.match(vtt, /Névoa/);
assert.match(vtt, /id="c"/);
assert.match(vtt, /gravewright-hand\.js/);
assert.match(vtt, /fanLayout/);
assert.match(vtt, /Foundry VTT e Owlbear Rodeo são fechados/);
assert.match(vtt, /Termux/);

// Fichas: gerador de personagem para a mesa, rolar direto da ficha.
const ficha = gerarFicha(() => 0.5, 'Teste');
assert.equal(ficha.nome, 'Teste');
assert.deepEqual(Object.keys(ficha.atributos), ATRIBUTOS_FICHA);
for (const dado of Object.values(ficha.atributos))
  assert.ok([4, 6, 8, 10, 12].includes(dado), String(dado));
assert.ok(ficha.pericias.length >= 4);
for (const p of ficha.pericias)
  assert.ok([4, 6, 8, 10, 12].includes(p.dado), p.nome);
const derivados = derivadosFicha({ atributos: { Agilidade: 6,
  'Astúcia': 6, 'Espírito': 8, 'Força': 8, Vigor: 10 },
  pericias: [{ nome: 'Lutar', dado: 8 }] });
assert.equal(derivados.parada, 6);
assert.equal(derivados.resistencia, 7);
assert.equal(derivados.movimentacao, 6);
assert.match(vtt, /id="rGerar"/);
assert.match(vtt, /Fichas salvas/);

const critica = rolarTraco({ lados: 8, cartaSelvagem: true }, seq([1, 1]));
assert.equal(critica.falhaCritica, true);
assert.match(textoResultadoTraco(critica), /Falha crítica/);

assert.equal(resultadoDano(6, 7).efeito, 'sem-efeito');
assert.equal(resultadoDano(9, 7).efeito, 'abalado');
assert.equal(resultadoDano(15, 7).ferimentos, 2);
assert.deepEqual(ordenarIniciativa([
  { nome: 'A', carta: { ordem: 12, naipe: 'Paus' } },
  { nome: 'B', carta: { ordem: 13, naipe: '' } },
]).map(c => c.nome), ['B', 'A']);
assert.match(vtt, /Escudo do Mestre/);
assert.match(vtt, /sem texto de livro/);
assert.match(vtt, /Música da banda/);
console.log('vtt-pwa-celular-1349 ok');

// v1.2.132: explicacao do que um Virtual Tabletop precisa, mesinha
// que guarda estado, musica de verdade (player da banda), nomes
// escapados e 404 nao: pagina e links internos existem.
assert.match(vtt, /a mesa do site/);
assert.match(vtt, /createMusic/);
assert.match(vtt, /assets\/musica\.js\?v=1\.2\.130/);
assert.match(vtt, /id="bSalvar"/);
assert.match(vtt, /id="bAbrir"/);
assert.match(vtt, /pointermove/);
assert.doesNotMatch(vtt, /Apoiar a banda no Patreon/);

// v1.2.132: codigo JS pronto copiado do Gravewright (GPL-3.0, credito)
import { fanLayout, fanPose } from '../assets/gravewright-hand.js';
assert.equal(fanLayout(1, 320).width, 130);
assert.ok(fanLayout(6, 320).overlap < 0);
assert.equal(fanPose(0, 3).rotation, -7);
assert.match(read('assets/gravewright-hand.js'), /Copiado verbatim de Gravewright/);
assert.match(read('licencas-js.html'), /gravewright-hand/);
console.log('gravewright-hand copiado ok');
import { oraculoDestino, testarCena, penalidadePerseguicao, importarFichaTexto } from '../assets/vtt-dados.js';
assert.equal(oraculoDestino({caos:5,chance:0}, () => 50).resposta, 'SIM');
assert.equal(testarCena(5, () => 3).cena, 'alterada');
assert.equal(penalidadePerseguicao(1,4), -6);
assert.equal(importarFichaTexto('Ana\nAgilidade d8 Lutar d10').pericias[0].dado, 10);
assert.match(read('mesa-livre.html'), /Oráculo solo e subsistemas/);
console.log('oraculo subsistemas ok');

// Funcoes dos PDFs em nomes/numeros, sem transcricao de livro:
import { danoComPA, absorcao, custoPoder, estagioPorAvancos,
  batalhaEmMassa, MODIFICADORES_COMBATE, ESTADOS_MESA } from '../assets/vtt-dados.js';
assert.equal(danoComPA({ dano: 13, resistencia: 5, armadura: 4, pa: 2 }).ferimentos, 1);
assert.equal(danoComPA({ dano: 8, resistencia: 5, armadura: 4, pa: 9 }).armaduraEfetiva, 0);
assert.equal(absorcao({ ferimentos: 2, sucesso: true, ampliacoes: 1 }).restantes, 0);
assert.equal(custoPoder({ base: 2, modificadores: 1, pontos: 10 }).sobra, 7);
assert.equal(estagioPorAvancos(9).nome, 'Veterano');
assert.equal(batalhaEmMassa({ diferenca: 9 }).b, 7);
assert.ok(MODIFICADORES_COMBATE.length >= 15 && ESTADOS_MESA.length >= 8);
assert.match(read('mesa-livre.html'), /Escudo do Mestre/);
assert.match(read('mesa-livre.html'), /sem transcrever livro/);
console.log('regras numeros pdfs ok');

// v1.2.132: codigo JavaScript pronto copiado dos repositorios nomeados.
// swade-initiative-tracker (GPL-3.0): baralho, embaralhar e ordem.
// Antes o As valia menos que o Rei na ordem guardada; agora a ordem
// e a do codigo copiado (Curinga preto > vermelho > As > Rei).
import { generateAllCardIds, getCardScore, fisherYatesShuffle }
  from '../assets/swade-initiative-tracker-cartas.js';
import { ampliacoesDaMacro } from '../assets/lipefl-ampliacao-calc.js';
assert.equal(generateAllCardIds().length, 54);
assert.equal(new Set(generateAllCardIds()).size, 54);
assert.ok(getCardScore('JK-B') > getCardScore('JK-R'));
assert.ok(getCardScore('AS') > getCardScore('KS'));
assert.ok(getCardScore('KS') > getCardScore('KH'));
assert.deepEqual(fisherYatesShuffle([1, 2, 3], () => 0), [2, 3, 1]);
assert.equal(ampliacoesDaMacro(12, 4), 2);
const baralhoNovo = criarBaralhoAcao(() => 0.999);
assert.equal(baralhoNovo.length, 54);
assert.equal(baralhoNovo[0].nome, 'Ás de Espadas');
assert.deepEqual(ordenarIniciativa([
  { nome: 'Rei', carta: { id: 'KS' } },
  { nome: 'As', carta: { id: 'AS' } },
  { nome: 'Curinga', carta: { id: 'JK-B' } },
]).map(c => c.nome), ['Curinga', 'As', 'Rei']);
assert.match(read('assets/swade-initiative-tracker-cartas.js'),
  /Copiado de twistymaze\/swade-initiative-tracker/);
assert.match(read('assets/lipefl-ampliacao-calc.js'), /lipefl\/Macros-Swade-Foundry/);
assert.match(read('mesa-livre.html'), /swade-initiative-tracker/);
assert.match(read('licencas-js.html'), /swade-initiative-tracker-cartas/);
assert.match(read('sw.js'), /swade-initiative-tracker-cartas/);
console.log('codigo pronto copiado ok');

import { bounds, hit } from '../assets/gravewright-drawing.js';
assert.ok(bounds({points:[{x:0,y:0},{x:10,y:10}],width:2,kind:'line'}).width>10);
assert.equal(hit({points:[{x:0,y:0},{x:10,y:0}],width:2,kind:'line'}, {x:5,y:0}, 2), true);
assert.match(read('assets/gravewright-drawing.js'), /Copiado verbatim de Gravewright/);
console.log('gravewright-drawing copiado ok');
