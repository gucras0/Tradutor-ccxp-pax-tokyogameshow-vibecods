// Línguas indígenas do Brasil no catálogo embutido (pedido do Gustavo,
// 16/12/2026: "suporte à língua do cacique Raoni e as outras línguas
// indígenas do Brasil"). A língua do povo do cacique Raoni é o
// mebêngôkre (kayapó/caiapó), ISO 639-3 `txu`.
//
// Honestidade do suporte, sem inflar:
// - O Censo Demográfico 2022 (IBGE, divulgação de etnias e línguas
//   indígenas) contou 391 etnias/povos/grupos e 295 línguas indígenas
//   faladas ou utilizadas nos domicílios. Este módulo embute um
//   subconjunto selecionável offline; NÃO são as 295. O resto entra
//   pelo catálogo ISO 639-3 inteiro preguiçoso (assets/catalogo-7000.js)
//   e pelo campo livre — nome do Censo e código ISO nem sempre são
//   correspondência 1:1, então ninguém aqui finge o mapeamento.
// - Código de cada linha conferido contra assets/data/iso639-3-mundo.tsv
//   (tabela SIL ISO 639-3) em teste; nenhum código inventado.
// - "Suporte" aqui é catálogo + busca por nome próprio/apelido + código
//   âncora no prompt da IA da pessoa + glossário/referência que ela
//   subir. Não é dicionário nosso, não é qualidade provada: tradução
//   sem revisão de falante é experimental, dito na tela e no relatório.
//   Quem promove termo e decide sentido é falante/comunidade, nunca a IA.
// - Modelo local NLLB-200: da lista brasileira, só o guarani (grn_Latn)
//   consta na lista de línguas do modelo; kayapó e as demais não estão
//   no NLLB-200 — sem fingir rota local para elas.
export const BRAZIL_INDIGENOUS_CENSUS = {
  ethnicities: 391,
  languages: 295,
  source: 'IBGE, Censo Demográfico 2022: etnias e línguas indígenas'
};

// código|nome em português|nome em inglês|apelidos de busca (nome
// próprio, grafia sem acento entra pela normalização da busca)
const ROWS = [
 'txu|kayapó (mebêngôkre)|Kayapó|kayapó,kayapo,mebêngôkre,mebengokre,mẽbêngôkre,caiapó,caiapo,xikrin,raoni,língua do cacique raoni',
 'tca|tikuna|Ticuna|ticuna',
 'gub|guajajara|Guajajára|tenetehara',
 'kgp|kaingang|Kaingang|caingangue',
 'gug|guarani paraguaio/kaiowá|Paraguayan Guarani|guarani kaiowá,kaiowá,kaiowa',
 'gun|guarani mbyá|Mbyá Guarani|mbyá,mbya',
 'nhd|guarani chiripá|Chiripá|chiripá,avá-guarani,ava guarani',
 'gui|guarani oriental (chiriguano)|Eastern Bolivian Guarani|chiriguano,ñandeva,nandeva',
 'grn|guarani|Guarani|avañeẽ',
 'yrl|nheengatu (língua geral)|Nheengatu|língua geral amazônica,nhengatu',
 'wca|yanomámi|Yanomámi|yanomami,ianomâmi',
 'guu|yanomamö|Yanomamö|yanomami,ianomâmi',
 'shb|ninam|Ninam|yanomami,ianomâmi,xiriana',
 'tuo|tukano|Tucano|tucano,dasea',
 'bwi|baniwa|Baniwa|baniva,kuripako,curipaco',
 'tae|tariana|Tariana|',
 'des|desano|Desano|desana',
 'cub|cubeo|Cubeo|kubeo',
 'pir|piratapuyo|Piratapuyo|piratapuio',
 'gvc|wanano|Guanano|guanano,wanana',
 'myy|makuna|Macuna|macuna',
 'tue|tuyuca|Tuyuca|tuiuca',
 'jup|hup|Hupdë|hupdë,hupda',
 'mbj|nadëb|Nadëb|nadeb',
 'atr|waimiri-atroari|Waimiri-Atroari|kinja',
 'mbc|macuxi|Macushi|macushi,makuxi',
 'wap|wapichana|Wapishana|wapishana',
 'aoc|pemón (taurepang)|Pemon|taurepang,pemon',
 'ake|akawaio|Akawaio|ingarikó,ingariko',
 'waw|waiwai|Waiwai|uaiuai',
 'tri|tiriyó|Trió|trio,tiriyo',
 'way|wayana|Wayana|uaiana',
 'apy|aparai|Apalaí|apalaí,aparai',
 'plu|palikur|Palikúr|palicur',
 'oym|wayampi|Wayampi|wajãpi,wajapi,oiampi',
 'eme|emerillon|Emerillon|teko',
 'car|galibi (caribe)|Galibi Carib|galibi,karib',
 'kuq|karipuna|Karipuna|caripuna',
 'pto|zo’é|Zo’é|zoe',
 'urb|ka’apor|Urubú-Kaapor|urubu-kaapor,kaapor',
 'tqb|tembé|Tembé|tembe',
 'gvj|awá-guajá|Guajá|guajá,awa',
 'asu|asurini do tocantins|Tocantins Asurini|asurini do trocará',
 'aap|arara do pará|Pará Arára|arara',
 'arr|karo (rondônia)|Karo (Brazil)|karo',
 'xav|xavante|Xavánte|a’uwẽ,auwe',
 'xer|xerente|Xerénte|akwẽ,akwe',
 'xra|krahô|Krahô|kraho',
 'apn|apinayé|Apinayé|apinaje,apinayé',
 'ram|canela|Canela|ramkokamekra,memõrtûmre',
 'xri|krikati-timbira|Krikati-Timbira|krikati,timbira',
 'gvp|gavião do pará|Pará Gavião|parakatejê,parkatejê',
 'bor|bororo|Borôro|boé,boe',
 'kpj|karajá|Karajá|iny,karaja',
 'ter|terena|Tereno|tereno',
 'kbc|kadiwéu|Kadiwéu|kadiweu,caduveo',
 'xok|xokleng|Xokleng|laklãnõ,laklano',
 'mbl|maxakali|Maxakalí|maxacali,tikmũ’ũn',
 'kqq|krenak|Krenak|botocudo,borun',
 'fun|fulni-ô|Fulniô|yathê,yathe,fulnio',
 'myu|munduruku|Mundurukú|mundurukú',
 'mav|sateré-mawé|Sateré-Mawé|sateré,mawe',
 'cbs|huni kuin (kaxinawá)|Cashinahua|kaxinawá,kaxinawa,cashinahua,huni kuin',
 'ywn|yawanawá|Yawanawa|yawanawa',
 'mzr|marubo|Marúbo|marubo',
 'mcf|matsés|Matsés|mayoruna,matses',
 'cul|kulina|Culina|madija,culina',
 'cni|ashaninka|Asháninka|asháninka,campa',
 'pib|yine|Yine|piro',
 'cod|kokama|Cocama-Cocamilla|cocama,kokama',
 'suy|kisêdjê|Suyá|suyá,suia,kisedje',
 'kre|panará|Panará|panara,kreen-akarore',
 'txi|ikpeng|Ikpeng|txikão,txicao',
 'tpy|trumai|Trumai|',
 'awe|aweti|Awetí|awetí',
 'kay|kamayurá|Kamayurá|kamaiura',
 'mmh|mehinako|Mehináku|mehinaku',
 'yaw|yawalapiti|Yawalapití|iaualapiti',
 'wau|waurá|Waurá|waura',
 'kui|kuikuro-kalapalo|Kuikúro-Kalapálo|kuikuro,kalapalo,nahukuá,matipu',
 'jur|yudjá (juruna)|Jurúna|juruna,yudja',
 'bkq|bakairi|Bakairí|bacairi',
 'kyz|kayabi|Kayabí|caiabi,kawaiwete',
 'api|apiaká|Apiaká|apiaca',
 'pab|haliti-paresi|Parecís|paresi,parecis,haliti',
 'unk|enawene nawe|Enawené-Nawé|enawene-nawe,saluma',
 'irn|irantxe|Irántxe|irantxe,mỹky,myky',
 'nab|nambikwara do sul|Southern Nambikuára|nambikwara,nambiquara',
 'rkb|rikbaktsa|Rikbaktsa|erikbaktsa,canoeiro',
 'cin|cinta larga|Cinta Larga|',
 'sru|suruí|Suruí|paiter,surui',
 'mdz|suruí do pará|Suruí Do Pará|aikewara',
 'gvo|gavião de rondônia|Gavião Do Jiparaná|ikolen',
 'ktn|karitiana|Karitiâna|karitiana',
 'urz|uru-eu-wau-wau|Uru-Eu-Wau-Wau|jupaú,jupau',
 'orw|oro win|Oro Win|oro-win',
 'tba|aikanã|Aikanã|aikanã',
 'xwa|kwazá|Kwaza|kwaza,coaiá',
 'skf|sakurabiat|Sakirabiá|sakurabiat,mekéns,mekens',
 'tpr|tupari|Tuparí|tupari',
 'jbt|jabuti|Jabutí|jabuti,djeoromitxi',
 'aqz|akuntsu|Akuntsu|akuntsu',
 'cax|chiquitano|Chiquitano|xiquitano',
 'gta|guató|Guató|guato',
 'opy|ofaié|Ofayé|ofayé,ofaie'
];

export const BRAZIL_INDIGENOUS_LANGUAGES = ROWS.map(row => {
  const [code, ptName, enName, aliases = ''] = row.split('|');
  return {
    code, name: ptName, ptName, enName,
    aliases: aliases ? aliases.split(',').map(s => s.trim()).filter(Boolean) : [],
    indigenousBrazil: true,
    // Rótulo honesto do nível de suporte: selecionável e buscável,
    // tradução pela IA da pessoa com glossário/referência dela;
    // qualidade sem revisão de falante NÃO PROVADA.
    support: 'catalogo-busca-prompt',
    speakerReviewRequired: true,
    nllbLocal: code === 'grn'
  };
});

const byCode = new Map(BRAZIL_INDIGENOUS_LANGUAGES.map(l => [l.code, l]));
export const isBrazilIndigenous = lang =>
  !!(lang && (lang.indigenousBrazil || byCode.has(String(lang.code || lang).toLowerCase())));

export function indigenousBrazilSupport(lang) {
  const code = String(lang?.code || lang || '').toLowerCase();
  const entry = byCode.get(code);
  if (!entry && !lang?.indigenousBrazil) return null;
  return {
    code,
    support: 'catalogo-busca-prompt',
    speakerReviewRequired: true,
    nllbLocal: code === 'grn',
    note: 'Língua indígena do Brasil: selecionável no catálogo e traduzida pela IA da pessoa, com glossário/referência que ela subir. Qualidade sem revisão de falante é experimental e NÃO PROVADA; quem decide sentido e termo é falante/comunidade.'
  };
}
