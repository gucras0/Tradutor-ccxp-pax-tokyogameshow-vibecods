// 1.1.148: fixtures públicas/sintéticas para benchmark local sem rede/chave.
// NÃO substitui livro real nem valida qualidade linguística de IA no Android.
export const BENCHMARK_FIXTURES = [
  {
    id: 'dnd51-ccby4-2col',
    title: 'Trecho estrutural estilo D&D SRD 5.1 (2 colunas + caixa)',
    license: 'Creative Commons Attribution 4.0 International (CC BY 4.0) — referência estrutural SRD 5.1 (Wizards of the Coast, 2023); texto da fixture autoral',
    targetLanguage: 'português brasileiro',
    columns: 2,
    source: '# Scene\n\nplayers roll 2d6+3 when danger appears.\n\n> Rule Box: keep every number intact.',
    translated: '# Cena\n\nOs jogadores rolam 2d6+3 quando o perigo surge.\n\n> Caixa de Regra: mantenha todo número intacto.',
    glossary: [{ original: 'Rule Box', translation: 'Caixa de Regra', forbidden: [] }, { original: 'Scene', translation: 'Cena', forbidden: [] }],
    scannedPages: []
  },
  {
    id: 'orc-tabela-rpg',
    title: 'Tabela 2D autoral inspirada em estrutura ORC (dados + valores)',
    license: 'GNU AGPL-3.0 (autoral do projeto, compatível com estrutura ORC License, 2023)',
    targetLanguage: 'português brasileiro',
    columns: 2,
    source: '# Gear Table\n\n| Item | Damage | Price |\n|---|---|---|\n| Shortsword | 1d6+2 | 15 gp |',
    translated: '# Tabela de Equipamento\n\n| Item | Dano | Preço |\n|---|---|---|\n| Espada Curta | 1d6+2 | 15 po |',
    glossary: [{ original: 'Gear Table', translation: 'Tabela de Equipamento', forbidden: [] }],
    scannedPages: []
  },
  {
    id: 'ucraniano-uah-tabela',
    title: 'Tabela ucraniana cirílica + grívnia (₴)',
    license: 'GNU AGPL-3.0 (fixture sintética autoral do projeto)',
    targetLanguage: 'ucraniano', sourceLanguage: 'ucraniano',
    columns: 2,
    source: '# Розділ 1\n\n| Місто | Сума |\n|---|---|\n| Харків | 150 ₴ |',
    translated: '# Розділ 1\n\n| Місто | Сума |\n|---|---|\n| Харків | 150 ₴ |',
    glossary: [],
    scannedPages: []
  },
  {
    id: 'scan-sintetico-sem-camada',
    title: 'Simulação de página escaneada sem camada inicial',
    license: 'GNU AGPL-3.0 (fixture sintética autoral do projeto; NÃO substitui scan real D6 no Android)',
    targetLanguage: 'português brasileiro', sourceLanguage: 'português brasileiro',
    columns: 1,
    source: '<!-- OCR página 1 -->\nTexto recuperado do scan com 3d6.',
    translated: '<!-- OCR página 1 -->\nTexto recuperado do scan com 3d6.',
    glossary: [],
    scannedPages: [1]
  }
];
