// Mesa de dados VTT leve para o celular (v1.2.96, 26/12/2026).
// Rolagens no estilo Carta Selvagem: dado do traco + Dado Selvagem d6,
// dado explode no maximo (As), vale o maior, alvo 4 e cada 4 acima e
// uma Ampliacao; dano soma dados explosivos sem Dado Selvagem;
// iniciativa por carta de acao (baralho de 54 com 2 curingas).
// Mecanica de dado apenas: nenhum texto de livro aqui. O servidor
// completo (Gravewright, Django/Python) nao roda no GitHub Pages,
// que so serve pagina estatica; esta mesa roda inteira no aparelho.
// Codigo JavaScript pronto copiado (credito e licenca nos arquivos):
// baralho/ordem/embaralhar de twistymaze/swade-initiative-tracker
// (GPL-3.0) e conta de Ampliacao da macro de lipefl (MIT).
import { CARDS, generateAllCardIds, getCardScore, isJokerId,
  fisherYatesShuffle } from './swade-initiative-tracker-cartas.js';
import { ampliacoesDaMacro } from './lipefl-ampliacao-calc.js';

export const DADOS_VALIDOS = [4, 6, 8, 10, 12];

const dadoPadrao = lados => 1 + Math.floor(Math.random() * lados);

export function rolarExplosivo(lados, rolar = null) {
  if (!DADOS_VALIDOS.includes(lados))
    throw new Error('dado-invalido: use d4, d6, d8, d10 ou d12');
  const uma = rolar || (() => dadoPadrao(lados));
  const rolagens = [];
  let valor = uma();
  rolagens.push(valor);
  while (valor === lados && rolagens.length < 50) {
    valor = uma();
    rolagens.push(valor);
  }
  return {
    lados,
    rolagens,
    total: rolagens.reduce((s, v) => s + v, 0),
    ases: rolagens.filter(v => v === lados).length,
  };
}

export function rolarTraco({ lados = 6, modificador = 0, alvo = 4,
  cartaSelvagem = true } = {}, rolar = null) {
  const traco = rolarExplosivo(lados, rolar);
  const selvagem = cartaSelvagem ? rolarExplosivo(6, rolar) : null;
  const maior = selvagem ? Math.max(traco.total, selvagem.total)
    : traco.total;
  const total = maior + modificador;
  const sucesso = total >= alvo;
  const ampliacoes = sucesso ? ampliacoesDaMacro(total, alvo) : 0;
  const falhaCritica = Boolean(selvagem &&
    traco.rolagens[0] === 1 && selvagem.rolagens[0] === 1);
  return { traco, selvagem, modificador, alvo, cartaSelvagem,
    total, sucesso, ampliacoes, falhaCritica };
}

export function textoResultadoTraco(r) {
  if (r.falhaCritica) return `Falha crítica (1 nos dois dados, ${r.total})`;
  if (!r.sucesso) return `Falha (${r.total} contra alvo ${r.alvo})`;
  if (r.ampliacoes === 0) return `Sucesso (${r.total})`;
  return `Sucesso com ${r.ampliacoes} Amplia${r.ampliacoes === 1 ? 'ção' : 'ções'} (${r.total})`;
}

export function rolarDano({ dados = [6], modificador = 0 } = {},
  rolar = null) {
  const rolados = dados.map(lados => rolarExplosivo(lados, rolar));
  return {
    dados: rolados,
    modificador,
    total: rolados.reduce((s, d) => s + d.total, 0) + modificador,
  };
}

// Baralho de acao montado com o codigo copiado do
// swade-initiative-tracker: generateAllCardIds gera as 54 cartas,
// fisherYatesShuffle embaralha e getCardScore da a ordem oficial
// (Curinga preto, Curinga vermelho, As a 2, Espadas>Copas>Ouros>Paus).
// Aqui so traduzimos o nome da carta para portugues.
const NAIPE_PT = { S: 'Espadas', H: 'Copas', D: 'Ouros', C: 'Paus' };
const VALOR_PT = { A: 'Ás', K: 'Rei', Q: 'Dama', J: 'Valete' };

export function criarBaralhoAcao(aleatorio = Math.random) {
  const cartas = generateAllCardIds().map(id => {
    const carta = CARDS[id];
    if (isJokerId(id)) return { id,
      nome: carta.jokerColor === 'RED' ? 'Curinga vermelho' : 'Curinga preto',
      naipe: '', valor: 'Curinga', ordem: getCardScore(id), curinga: true };
    const valor = VALOR_PT[carta.rank] || carta.rank;
    const naipe = NAIPE_PT[carta.suit];
    return { id, nome: `${valor} de ${naipe}`, naipe, valor,
      ordem: getCardScore(id), curinga: false };
  });
  return fisherYatesShuffle(cartas, aleatorio);
}

export function comprarCartaAcao(baralho) {
  if (!baralho.length) return { carta: null, restantes: [] };
  const [carta, ...restantes] = baralho;
  return { carta, restantes };
}

// Mapa leve adaptado por ideia de outros VTT de navegador
// (Dungeon Revealer ISC: revelar mapa/nevoa, dados e notas;
// Dungeon Club MIT: mesa amigavel no navegador). Nenhum codigo
// copiado: token e nevoa sao funcoes puras nossas, posicao em
// fracao 0..1 da imagem para caber em qualquer tela de celular.
const fracao = v => Math.max(0, Math.min(1, Number(v) || 0));

export function criarToken(nome, x = 0.5, y = 0.5) {
  return { nome: String(nome || 'Token'), x: fracao(x), y: fracao(y) };
}

export function moverToken(token, x, y) {
  return { ...token, x: fracao(x), y: fracao(y) };
}

export function revelarNevoa(revelados, x, y, raio = 0.08) {
  return [...revelados, { x: fracao(x), y: fracao(y),
    raio: Math.max(0.01, Math.min(0.5, Number(raio) || 0.08)) }];
}

// Fichas da mesa: gerador simples de personagem (atributos comecam
// d4 e sobem degraus; pericias escolhidas da lista curta) e
// derivados. Nomes de atributo/pericia apenas, sem texto de livro;
// a ficha completa quem manda e a mesa com o livro dela.
export const ATRIBUTOS_FICHA = ['Agilidade', 'Astúcia', 'Espírito',
  'Força', 'Vigor'];
export const PERICIAS_FICHA = ['Atirar', 'Atletismo', 'Conhecimento Geral',
  'Dirigir', 'Furtividade', 'Intimidar', 'Lutar', 'Perceber',
  'Persuadir', 'Consertar', 'Sobrevivência', 'Ocultismo'];
const DEGRAUS = [4, 6, 8, 10, 12];

export function gerarFicha(aleatorio = Math.random, nome = '') {
  const atributos = {};
  for (const atributo of ATRIBUTOS_FICHA) atributos[atributo] = 4;
  // 5 degraus de atributo distribuidos ao acaso, teto d12.
  for (let i = 0; i < 5; i++) {
    const atributo = ATRIBUTOS_FICHA[
      Math.min(4, Math.floor(aleatorio() * 5))];
    const atual = DEGRAUS.indexOf(atributos[atributo]);
    if (atual < DEGRAUS.length - 1) atributos[atributo] = DEGRAUS[atual + 1];
  }
  const embaralhadas = [...PERICIAS_FICHA];
  for (let i = embaralhadas.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(aleatorio() * (i + 1)));
    [embaralhadas[i], embaralhadas[j]] = [embaralhadas[j], embaralhadas[i]];
  }
  const pericias = embaralhadas.slice(0, 6).map(nomePericia => ({
    nome: nomePericia, dado: 4 }));
  for (let i = 0; i < 6; i++) { // 12 pontos de pericia: 6x d4 + 6 degraus
    const p = pericias[Math.min(5, Math.floor(aleatorio() * 6))];
    const atual = DEGRAUS.indexOf(p.dado);
    if (atual < 3) p.dado = DEGRAUS[atual + 1];
  }
  return { nome: String(nome || 'Personagem sem nome'),
    atributos, pericias, bennies: 3, ferimentos: 0 };
}

export function derivadosFicha(ficha) {
  const lutar = ficha.pericias.find(p => p.nome === 'Lutar')?.dado || 4;
  return {
    movimentacao: 6,
    parada: 2 + Math.floor(lutar / 2),
    resistencia: 2 + Math.floor((ficha.atributos.Vigor || 4) / 2),
  };
}

// Escudo do Mestre: resumo de mesa em palavras nossas, sem copiar
// livro. Dano contra Resistencia: igual ou maior abala, cada
// Ampliacao vira Ferimento. Iniciativa ordena carta maior primeiro,
// Curinga na frente.
export function resultadoDano(dano, resistencia) {
  const total = Number(dano) || 0;
  const alvo = Number(resistencia) || 0;
  if (total < alvo) return { efeito: 'sem-efeito', ferimentos: 0,
    texto: `Sem efeito (${total} contra Resistência ${alvo})` };
  const ferimentos = Math.floor((total - alvo) / 4);
  return { efeito: ferimentos ? 'ferimento' : 'abalado', ferimentos,
    texto: ferimentos
      ? `Abalado e ${ferimentos} Ferimento${ferimentos === 1 ? '' : 's'} (${total} contra Resistência ${alvo})`
      : `Abalado (${total} contra Resistência ${alvo})` };
}

export function ordenarIniciativa(combatentes) {
  // Ordem do codigo copiado: getCardScore maior primeiro. Carta
  // guardada antiga sem id cai no campo ordem ja salvo.
  const pontos = c => c.carta.id ? getCardScore(c.carta.id)
    : (c.carta.ordem || 0);
  return [...combatentes].sort((a, b) => pontos(b) - pontos(a));
}

// Oraculo solo em palavras proprias (sem copiar tabela de livro):
// pergunta sim/nao com chance e fator de caos 1-9, evento em numero
// duplo, significado acao+tema, cena normal/alterada/interrompida.
export const ACOES_ORACULO = ['proteger','investigar','fugir','negociar','revelar','esconder','atrasar','buscar','resgatar','mudar','ameaçar','abandonar','vigiar','infiltrar','aliar','enganar','convocar','destruir','trair','atacar'];
export const TEMAS_ORACULO = ['aliança','segredo','recurso','inimigo','local','medo','poder','dívida','sinal','armadilha','passado','facção','perigo','relíquia','fronteira','liderança','rota','fama','tecnologia','magia'];
export function oraculoDestino({ caos = 5, chance = 0 } = {}, rolar = null) {
  const c = Math.max(1, Math.min(9, Number(caos) || 5));
  const alvo = Math.max(5, Math.min(95, 50 + (c - 5) * 10 + (Number(chance) || 0) * 10));
  const rolagem = rolar ? rolar() : 1 + Math.floor(Math.random() * 100);
  const sim = rolagem <= alvo;
  const excepcional = sim ? rolagem <= Math.floor(alvo / 5) : rolagem > 100 - Math.floor((100 - alvo) / 5);
  const evento = rolagem % 11 === 0 && rolagem / 11 <= c;
  return { rolagem, alvo, resposta: `${sim ? 'SIM' : 'NÃO'}${excepcional ? ' EXCEPCIONAL' : ''}`, evento };
}
export function significadoOraculo(aleatorio = Math.random) {
  const pega = lista => lista[Math.min(lista.length - 1, Math.floor(aleatorio() * lista.length))];
  return `${pega(ACOES_ORACULO)} + ${pega(TEMAS_ORACULO)}`;
}
export function testarCena(caos = 5, rolar = null) {
  const c = Math.max(1, Math.min(9, Number(caos) || 5));
  const rolagem = rolar ? rolar() : 1 + Math.floor(Math.random() * 10);
  return { rolagem, caos: c, cena: rolagem > c ? 'normal' : (rolagem % 2 ? 'alterada' : 'interrompida') };
}
export function fecharCena(caos, noControle) {
  const c = Math.max(1, Math.min(9, Number(caos) || 5));
  return Math.max(1, Math.min(9, c + (noControle ? -1 : 1)));
}
// Seed deterministica (mulberry32 sobre hash do texto): mesma seed e
// mesmo passo dao a mesma jogada, para conferir e repetir a prova.
export function aleatorioDeSeed(seed) {
  const texto = String(seed ?? 'mesa-livre');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Jogada completa do oraculo: sim/nao + acao+tema + evento, so numeros
// e palavras proprias, nenhum texto de livro, nenhuma imagem.
export function jogadaOraculo({ seed = 'mesa-livre', passo = 0, caos = 5, chance = 0, pergunta = '' } = {}) {
  const aleatorio = aleatorioDeSeed(`${seed}#${Math.max(0, Math.floor(Number(passo) || 0))}`);
  const r = oraculoDestino({ caos, chance }, () => 1 + Math.floor(aleatorio() * 100));
  return { tipo: 'sim-nao', seed: String(seed), passo: Math.max(0, Math.floor(Number(passo) || 0)),
    pergunta: String(pergunta || '').slice(0, 200), caos: Math.max(1, Math.min(9, Number(caos) || 5)),
    rolagem: r.rolagem, alvo: r.alvo, resposta: r.resposta, evento: r.evento,
    significado: significadoOraculo(aleatorio) };
}
// Estado pequeno do oraculo guardado no aparelho: seed, caos, cena e
// historico com teto. Campo de imagem/canvas nunca entra.
export const TETO_HISTORICO_ORACULO = 50;
export function normalizarEstadoOraculo(input) {
  const e = input && typeof input === 'object' ? input : {};
  return { schema: 1,
    seed: typeof e.seed === 'string' && e.seed ? e.seed.slice(0, 64) : 'mesa-livre',
    caos: Math.max(1, Math.min(9, Number(e.caos) || 5)),
    cenaAberta: e.cenaAberta === true,
    passo: Math.max(0, Math.floor(Number(e.passo) || 0)),
    historico: Array.isArray(e.historico) ? e.historico.slice(-TETO_HISTORICO_ORACULO) : [] };
}
export function registrarJogadaOraculo(estado, jogada) {
  const e = normalizarEstadoOraculo(estado);
  const limpa = {};
  for (const [k, v] of Object.entries(jogada && typeof jogada === 'object' ? jogada : {})) {
    if (['src', 'imagem', 'canvas', 'dataUrl'].includes(k)) continue;
    if (typeof v === 'string' && v.startsWith('data:image')) continue;
    limpa[k] = typeof v === 'string' ? v.slice(0, 200) : v;
  }
  return { ...e, passo: e.passo + 1,
    historico: [...e.historico, limpa].slice(-TETO_HISTORICO_ORACULO) };
}
// Sub-sistemas em um clique, resumos proprios:
export function tarefaDramatica({ marcadores = 0, meta = 4, rodadas = 3, carta = null } = {}) {
  const complicacao = carta?.naipe === 'Paus';
  return { marcadores, meta, rodadas, complicacao,
    estado: marcadores >= meta ? 'vitoria' : rodadas <= 0 ? 'falha' : 'andando',
    texto: complicacao ? 'Complicação: -2 neste teste.' : 'Sem complicação.' };
}
export const penalidadePerseguicao = (a, b) => -2 * Math.abs((Number(a) || 0) - (Number(b) || 0));
export function interludio(carta) {
  const temas = { Espadas: 'vitória ou derrota', Copas: 'amor ou empatia',
    Ouros: 'desejo ou ganância', Paus: 'tragédia ou infortúnio' };
  return temas[carta?.naipe] || 'conte algo marcante do personagem';
}
export function tabelaRapida(tipo, rolar = null) {
  const d = lados => rolar ? rolar(lados) : 1 + Math.floor(Math.random() * lados);
  if (tipo === 'reacao') { const r = d(6) + d(6);
    return { rolagem: r, texto: r <= 4 ? 'Hostil' : r <= 8 ? 'Neutro' : r <= 11 ? 'Amigável' : 'Prestativo' }; }
  if (tipo === 'medo') { const r = d(20);
    return { rolagem: r, texto: r <= 8 ? 'Abalado' : r <= 12 ? 'Pânico' : r <= 16 ? 'Fobia menor' : r <= 19 ? 'Fobia maior' : 'Colapso' }; }
  const r = d(6) + d(6);
  return { rolagem: r, texto: r <= 4 ? 'Braço' : r <= 9 ? 'Tronco' : r === 10 ? 'Perna' : 'Cabeça' };
}
// Importador de ficha em texto puro colado pela pessoa (statblock):
export function importarFichaTexto(texto) {
  const s = String(texto || '');
  const dado = nome => { const m = s.match(new RegExp(nome + '\\s*d(4|6|8|10|12)', 'i')); return m ? Number(m[1]) : 4; };
  const nome = (s.split('\n')[0] || 'Personagem').trim().slice(0, 60) || 'Personagem';
  const atributos = {}; for (const a of ATRIBUTOS_FICHA) atributos[a] = dado(a);
  const pericias = PERICIAS_FICHA.filter(p => new RegExp(p + '\\s*d(4|6|8|10|12)', 'i').test(s))
    .map(p => ({ nome: p, dado: dado(p) }));
  return { nome, atributos, pericias, bennies: 3, ferimentos: 0 };
}

// Regras da mesa em numeros, nomes e resumos proprios (sem texto de
// livro): modificadores, estados, dano com PA e absorcao, poderes,
// veiculo, batalha em massa, estagio por avancos.
export const MODIFICADORES_COMBATE = [
  ['Cobertura leve', -2], ['Cobertura média', -4], ['Cobertura pesada', -6],
  ['Cobertura quase total', -8], ['Penumbra', -2], ['Escuridão', -4],
  ['Escuridão total', -6], ['Alcance médio', -2], ['Alcance longo', -4],
  ['Alcance extremo', -8], ['Ações múltiplas: duas', -2], ['Ações múltiplas: três', -4],
  ['Ataque localizado: membros', -2], ['Ataque localizado: cabeça', -4],
  ['Alvo Vulnerável', 2], ['Atacante Distraído', -2], ['Ferimento ou Fadiga, por nível', -1], ['Agrupamento por aliado (máx. +4)', 1],
  ['Defesa total (Aparar)', 4], ['Mirar um turno', 2], ['Curinga na iniciativa', 2],
];
export const ESTADOS_MESA = [
  ['Abalado', 'só se move; Espírito para recuperar'],
  ['Atordoado', 'sem ação e Caído; Vigor para recuperar'],
  ['Distraído', '-2 nos testes até o fim do próximo turno'],
  ['Vulnerável', 'ataques contra ele ganham +2'],
  ['Agarrado', 'preso; teste resistido para soltar'],
  ['Caído', '-2 para atacar, corpo a corpo contra ele +2'],
  ['Fatigado', '-1 nos testes'], ['Exausto', '-2 nos testes'],
  ['Ferimento', '-1 por Ferimento, até 3; depois Incapacitado'],
  ['Incapacitado', 'fora de ação; Vigor para não morrer'],
];
export function danoComPA({ dano = 0, resistencia = 0, armadura = 0, pa = 0 } = {}) {
  const armaduraEfetiva = Math.max(0, (Number(armadura) || 0) - (Number(pa) || 0));
  const alvo = (Number(resistencia) || 0) + armaduraEfetiva;
  const r = resultadoDano(Number(dano) || 0, alvo);
  return { ...r, armaduraEfetiva, alvo,
    texto: `${r.texto} (armadura efetiva ${armaduraEfetiva} depois da PA ${Number(pa) || 0})` };
}
export function absorcao({ ferimentos = 0, sucesso = false, ampliacoes = 0 } = {}) {
  const removidos = sucesso ? 1 + Math.max(0, Number(ampliacoes) || 0) : 0;
  const restantes = Math.max(0, (Number(ferimentos) || 0) - removidos);
  return { removidos: Math.min(removidos, Number(ferimentos) || 0), restantes,
    texto: sucesso ? `Absorveu ${Math.min(removidos, Number(ferimentos) || 0)}; restam ${restantes} Ferimento(s) e sai do Abalado.`
      : `Não absorveu; restam ${restantes} Ferimento(s).` };
}
export function custoPoder({ base = 0, modificadores = 0, pontos = 0 } = {}) {
  const custo = Math.max(0, (Number(base) || 0) + (Number(modificadores) || 0));
  const sobra = (Number(pontos) || 0) - custo;
  return { custo, sobra, pode: sobra >= 0,
    texto: sobra >= 0 ? `Custa ${custo} Pontos de Poder; sobram ${sobra}.` : `Custa ${custo} Pontos de Poder; faltam ${-sobra}.` };
}
export function estagioPorAvancos(avancos = 0) {
  const a = Math.max(0, Number(avancos) || 0);
  const nome = a >= 16 ? 'Lendário' : a >= 12 ? 'Heroico' : a >= 8 ? 'Veterano'
    : a >= 4 ? 'Experiente' : 'Novato';
  return { avancos: a, nome, texto: `${a} Avanço(s): Estágio ${nome}.` };
}
export function batalhaEmMassa({ marcadoresA = 10, marcadoresB = 10, diferenca = 0 } = {}) {
  const d = Number(diferenca) || 0;
  const perdaB = d > 0 ? 1 + Math.floor((d - 1) / 4) : 0;
  const perdaA = d < 0 ? 1 + Math.floor((-d - 1) / 4) : 0;
  return { a: Math.max(0, (Number(marcadoresA) || 0) - perdaA),
    b: Math.max(0, (Number(marcadoresB) || 0) - perdaB),
    texto: d === 0 ? 'Empate: ninguém perde marcador.'
      : `Perde ${Math.max(perdaA, perdaB)} marcador(es) o lado que perdeu por ${Math.abs(d)}.` };
}
export const CAMPOS_VEICULO = ['Tamanho', 'Manobra', 'Velocidade máxima',
  'Resistência', 'Armadura', 'Tripulação', 'Carga', 'Armas'];

// Escudo do Mestre completo: nomes, numeros e resumos proprios,
// sem texto, arte ou tabela copiada de livro.
export const ESCUDO_MESTRE = [
  ['Rolagem', ['Alvo 4 na maioria dos testes', 'Cada 4 acima do alvo: 1 Ampliação',
    'Dado no máximo explode: rola de novo e soma', 'Carta Selvagem rola também o Dado Selvagem d6 e fica com o maior',
    'Falha Crítica: 1 no dado da Característica e 1 no Dado Selvagem', 'Figurante rola só o dado da Característica']],
  ['Combate', ['Corpo a corpo acerta contra o Aparar', 'Distância acerta contra o Alvo 4 com modificadores',
    'Dano igual ou maior que a Resistência: Abalado', 'Cada Ampliação sobre a Resistência: 1 Ferimento',
    'Penetração de Armadura (PA) ignora pontos de armadura', 'Absorção: gastar 1 Bene e rolar Vigor; sucesso tira 1 Ferimento e o Abalado, cada Ampliação tira mais 1']],
  ['Estados', ['Abalado: só se move; Espírito para recuperar', 'Distraído: -2 nos testes até o fim do próximo turno',
    'Vulnerável: ataques contra ele ganham +2', 'Atordoado: sem ação e Caído; Vigor para recuperar',
    'Fatigado -1, Exausto -2 nos testes', 'Ferimento: -1 por Ferimento até 3; depois Incapacitado']],
  ['Iniciativa e Benes', ['Baralho de ação de 54 cartas, maior carta age primeiro',
    'Curinga age quando quiser e ganha +2 nas rolagens da rodada', 'Benes servem para rerrolar, Absorção e sair do Abalado',
    'Carta Selvagem começa com 3 Benes']],
  ['Subsistemas', ['Perseguição: cartas marcam posição; diferença vira penalidade',
    'Tarefa Dramática: juntar marcadores antes de acabarem as rodadas; Paus traz complicação',
    'Interlúdio: o naipe da carta diz o tema da história', 'Batalha em Massa: diferença da rolagem decide baixas e moral',
    'Conflito Social e Tarefa Dramática usam marcadores, não dano']],
  ['Tabelas rápidas da mesa', ['Lesão 2d6, Medo d20 e Reação 2d6 nos botões abaixo',
    'Explosões: Pequena, Média e Grande nas Peças', 'Modelo de Cone nas Peças', 'Névoa cobre e Revelar tira']],
];

// Tres escudos traduzidos em palavras proprias: SWADE, Savage
// Pathfinder e generos. Todas as opcoes de mesa em nomes/numeros,
// sem texto, arte, carta, mapa ou aventura de livro.
export const ESCUDOS_MESTRE = {
  swade: [...ESCUDO_MESTRE,
    ['Opções de combate', ['Cobertura leve -2, média -4, pesada -6, quase total -8',
      'Iluminação: penumbra -2, escuridão -4, escuridão total -6',
      'Distância: alcance médio -2, longo -4, extremo -8',
      'Ações múltiplas: duas ações -2, três ações -4 em tudo',
      'Mirar um turno: +2 no próximo tiro', 'Defesa total: +4 no Aparar, sem atacar',
      'Ataque localizado: membros -2, cabeça -4 e dano maior',
      'Agrupamento: +1 por aliado junto, até +4']],
    ['Apoio, Teste e Truque', ['Apoio: sucesso dá +1 a um aliado, Ampliação +2',
      'Teste: vencer deixa o alvo Distraído ou Vulnerável, escolha de quem testou',
      'Truque é um Teste com Astúcia ou Agilidade contra o mesmo atributo',
      'Agarrado: preso até vencer o teste resistido', 'Caído: -2 para atacar; corpo a corpo contra ele +2',
      'Atordoado: sem ação e Caído até recuperar no Vigor']],
    ['Poderes e veículo', ['Poderes custam Pontos de Poder; modificador soma no custo',
      'Falha Crítica conjurando pode voltar contra quem conjurou (regra da mesa)',
      'Veículo: velocidade, resistência, armadura e tripulação na ficha dele',
      'Perseguição de veículo usa a mesma carta de posição']],
  ],
  pathfinder: [
    ['Savage Pathfinder na mesa', ['Mesmas rolagens do SWADE: Alvo 4, Ampliação a cada 4, Dado Selvagem',
      'Grade, Explosão Média, Modelo de Cone, névoa e baralho com coringas no botão Savage Pathfinder',
      'Foto do mapa da própria pessoa entra como fundo pelo 📷, payload pequeno',
      'Nenhuma arte, carta, mapa ou aventura oficial no site público']],
    ['Estados e dano', ['Abalado, Distraído e Vulnerável como marcadores na peça',
      'Dano contra Resistência, PA ignora armadura, Absorção com Bene e Vigor',
      'Ferimento -1 até 3, depois Incapacitado', 'Iniciativa por carta, Curinga +2']],
    ['Aventura', ['Interlúdio pelo naipe da carta', 'Tarefa Dramática com marcadores e complicação de Paus',
      'Perseguição por cartas de posição', 'Batalha em Massa pela diferença da rolagem',
      'Conflito Social com marcadores, sem dano']],
  ],
  generos: [
    ['Horror', ['Medo d20 na tabela rápida da mesa', 'Iluminação e cobertura pesam mais na cena',
      'Estados Abalado e Atordoado marcam o susto', 'Névoa cobre o que ainda não foi visto']],
    ['Ficção Científica', ['Veículo e perseguição com cartas de posição',
      'Distância e cobertura nos modificadores de combate', 'Poderes viram tecnologia com Pontos de Poder da mesa']],
    ['Super-Poderes', ['Poderes e Pontos de Poder no calculador abaixo',
      'Explosões Pequena, Média e Grande nas Peças', 'Batalha em Massa para cena grande',
      'Benes para rerrolar e Absorção seguram o herói de pé']],
  ],
};
