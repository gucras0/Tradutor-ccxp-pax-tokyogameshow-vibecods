// Mesa de dados VTT leve para o celular (v1.2.96, 26/12/2026).
// Rolagens no estilo Carta Selvagem: dado do traco + Dado Selvagem d6,
// dado explode no maximo (As), vale o maior, alvo 4 e cada 4 acima e
// uma Ampliacao; dano soma dados explosivos sem Dado Selvagem;
// iniciativa por carta de acao (baralho de 54 com 2 curingas).
// Mecanica de dado apenas: nenhum texto de livro aqui. O servidor
// completo (Gravewright, Django/Python) nao roda no GitHub Pages,
// que so serve pagina estatica; esta mesa roda inteira no aparelho.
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
  const ampliacoes = sucesso ? Math.floor((total - alvo) / 4) : 0;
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

const NAIPES = ['Espadas', 'Copas', 'Ouros', 'Paus'];
const VALORES = ['Ás', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  'Valete', 'Dama', 'Rei'];

export function criarBaralhoAcao(aleatorio = Math.random) {
  const cartas = [];
  for (const naipe of NAIPES)
    for (let i = 0; i < VALORES.length; i++)
      cartas.push({ nome: `${VALORES[i]} de ${naipe}`, naipe,
        valor: VALORES[i], ordem: i, curinga: false });
  cartas.push({ nome: 'Curinga preto', naipe: '', valor: 'Curinga',
    ordem: 13, curinga: true });
  cartas.push({ nome: 'Curinga vermelho', naipe: '', valor: 'Curinga',
    ordem: 13, curinga: true });
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(aleatorio() * (i + 1)));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  return cartas;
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
  'Persuadir', 'Reparar', 'Sobrevivência', 'Ocultismo'];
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
  const pericias = embaralhadas.slice(0, 6).map((nomePericia, i) => ({
    nome: nomePericia,
    dado: DEGRAUS[Math.min(3, Math.floor(aleatorio() * 3) + (i < 2 ? 1 : 0))],
  }));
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

const ORDEM_NAIPE = { Espadas: 4, Copas: 3, Ouros: 2, Paus: 1, '': 5 };
export function ordenarIniciativa(combatentes) {
  return [...combatentes].sort((a, b) =>
    (b.carta.ordem - a.carta.ordem) ||
    ((ORDEM_NAIPE[b.carta.naipe] || 0) - (ORDEM_NAIPE[a.carta.naipe] || 0)));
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
    return { rolagem: r, texto: r <= 4 ? 'hostil ou não amigável' : r <= 8 ? 'neutro' : r <= 11 ? 'amigável' : 'prestativo' }; }
  if (tipo === 'medo') { const r = d(20);
    return { rolagem: r, texto: r <= 8 ? 'abalado' : r <= 12 ? 'pânico' : r <= 16 ? 'fobia menor' : r <= 19 ? 'fobia maior' : 'colapso' }; }
  const r = d(6) + d(6);
  return { rolagem: r, texto: r <= 4 ? 'braço' : r <= 9 ? 'tronco' : r === 10 ? 'perna' : 'cabeça' };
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
