// Gerador de dados sintéticos para testes/QA (referência do Gustavo:
// Mockaroo/Faker). Seed fixa = mesmos dados falsos em toda rodada.
// NENHUM dado real de usuário entra em fixture: nomes, endereços,
// números de fatura e valores são inventados aqui.
export function seededRandom(seed = 20261206) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const FIRST = ['Ana', 'Bruno', 'Clara', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Iara', 'Jonas', 'Kira', 'Luan'];
const LAST = ['Almeida', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Farias', 'Gomes', 'Henriques', 'Iglesias', 'Jardim'];
const STREETS = ['Rua das Palmeiras', 'Avenida Central', 'Travessa do Rio', 'Rua Projetada', 'Alameda dos Ipês'];
const CITIES = ['Vila Sintética', 'Porto Fictício', 'Cidade Exemplo', 'Alto da Amostra'];
export function syntheticPerson(rand) {
  const pick = list => list[Math.floor(rand() * list.length)];
  return {
    name: `${pick(FIRST)} ${pick(LAST)}`,
    address: `${pick(STREETS)}, ${1 + Math.floor(rand() * 900)} — ${pick(CITIES)}`,
    invoice: `FAT-${2026}-${String(Math.floor(rand() * 90000) + 10000)}`,
    amount: (rand() * 9000 + 10).toFixed(2).replace('.', ',')
  };
}
// Página sintética de livro com tabela de faturas falsas.
export function syntheticBookPage(rand, rows = 8) {
  const people = Array.from({ length: rows }, () => syntheticPerson(rand));
  const table = ['| Cliente | Fatura | Valor (R$) |', '|---|---|---|',
    ...people.map(p => `| ${p.name} | ${p.invoice} | ${p.amount} |`)].join('\n');
  return `# SAMPLE — Relatório sintético (VOID)\n\nDOCUMENTO DE TESTE — SAMPLE/VOID, sem pessoas reais e sem valor. ` +
    `Exemplo: ${people[0].name}, ${people[0].address}.\n\n${table}\n\n` +
    'Texto de enchimento para diagramação. '.repeat(20);
}
export function syntheticBubbles(rand, count = 4) {
  return Array.from({ length: count }, () => {
    const p = syntheticPerson(rand);
    return `${p.name.split(' ')[0]}, a fatura ${p.invoice} de R$ ${p.amount} chegou!`;
  });
}
export function syntheticCues(rand, count = 6) {
  return Array.from({ length: count }, (_, i) => {
    const p = syntheticPerson(rand);
    return { start: `00:00:${String(i * 4).padStart(2, '0')},000`,
      end: `00:00:${String(i * 4 + 3).padStart(2, '0')},500`,
      speaker: p.name.split(' ')[0], text: `A fatura ${p.invoice} vence amanhã, R$ ${p.amount}.` };
  });
}
