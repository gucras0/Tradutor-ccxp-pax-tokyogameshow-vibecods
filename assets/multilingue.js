// Menu multilíngue (labs48): um livro, várias línguas marcadas, um
// ZIP com um PDF por língua. Módulo preguiçoso: só entra quando a
// pessoa abre o menu em Mais opções — a abertura continua ~3 KB e a
// primeira página KISS não muda (nenhum botão novo competindo).
//
// Catálogo embutido e leve (offline/Android, sem rede): as 37 línguas
// do projeto no topo, na ordem de idioma.js (português, guarani,
// inglês, …, tupi, sumério, malaio no fim), e depois a lista ampla
// do mundo — ISO 639-1 inteiro (nomes em português conferidos via
// Intl.DisplayNames pt-BR; aliases legados in/iw/ji/jw/mo/sh fora)
// mais extras ISO 639-2/3: indígenas das Américas, regionais,
// históricas, línguas de sinais e construídas. Contagem exata sai de
// WORLD_LANGUAGES.length e é travada em teste — sem inflar. Língua
// fora do catálogo entra pelo campo livre (qualquer uma, inclusive
// indígena pouco conhecida): o catálogo não decide pela pessoa.
//
// Honestidade: qualidade varia por língua e pela IA da pessoa;
// tradução sem revisão de falante é experimental, dito na tela e no
// relatório. Estimativa é faixa do estimador existente (api.js),
// nunca número exato fingido; preço só com tabela datada conhecida,
// senão "desconhecido". Escola é opcional por língua e o extra dela
// é faixa 0–teto (auditoria pode aprovar tudo e a correção local é
// grátis; teto = corrigir toda parte nas rodadas do loop).
import { LANGUAGES } from './idioma.js?v=1.1.483';
import { BRAZIL_INDIGENOUS_LANGUAGES, indigenousBrazilSupport } from './linguas-indigenas-brasil.js?v=1.1.483';
import { BRAZIL_BORDER_LANGUAGES, borderBrazilSupport } from './linguas-fronteira-brasil.js?v=1.1.483';
import { estimateCallCost, estimateTokenRange, PRICE_TABLE_AS_OF } from './api.js?v=1.1.483';
import { createZip, verifyZipEntries } from './zip.js?v=1.1.483';
import { thermalBatchPlan, nextThermalBatch } from './scheduler.js?v=1.1.483';

// Nome em português das 37 (busca também por ele; a tela mostra o
// nome nativo de idioma.js, como no seletor da interface).
const PROJECT_PT = {
  'pt-BR': 'português brasileiro', gn: 'guarani', en: 'inglês', es: 'espanhol',
  fr: 'francês', ar: 'árabe', da: 'dinamarquês', de: 'alemão', 'zh-CN': 'chinês simplificado',
  ja: 'japonês', ru: 'russo', sl: 'esloveno', uk: 'ucraniano', az: 'azerbaijano',
  it: 'italiano', rm: 'romanche', fa: 'persa', af: 'africâner', zu: 'zulu', xh: 'xhosa',
  id: 'indonésio', eo: 'esperanto', sv: 'sueco', ga: 'irlandês', jv: 'javanês',
  'zh-TW': 'chinês de Taiwan', hi: 'hindi', ko: 'coreano', tr: 'turco', vi: 'vietnamita',
  th: 'tailandês', pl: 'polonês', nl: 'holandês', he: 'hebraico', tup: 'tupi (tupinambá)',
  sux: 'sumério', ms: 'malaio'
};
export const PROJECT_LANGUAGES = LANGUAGES.map(l => ({
  code: l.code, name: l.name, ptName: PROJECT_PT[l.code] || l.name, project: true
}));

// Lista ampla: código|nome em português|nome em inglês (busca).
const WORLD_ROWS = [
 'aa|afar|Afar',
 'ab|abcázio|Abkhazian',
 'ae|avéstico|Avestan',
 'af|africâner|Afrikaans',
 'ak|akan|Akan',
 'am|amárico|Amharic',
 'an|aragonês|Aragonese',
 'ar|árabe|Arabic',
 'as|assamês|Assamese',
 'av|avárico|Avaric',
 'ay|aimará|Aymara',
 'az|azerbaijano|Azerbaijani',
 'ba|bashkir|Bashkir',
 'be|bielorrusso|Belarusian',
 'bg|búlgaro|Bulgarian',
 'bh|bhojpuri (bihari)|Bhojpuri',
 'bi|bislamá|Bislama',
 'bm|bambara|Bambara',
 'bn|bengali|Bangla',
 'bo|tibetano|Tibetan',
 'br|bretão|Breton',
 'bs|bósnio|Bosnian',
 'ca|catalão|Catalan',
 'ce|checheno|Chechen',
 'ch|chamorro|Chamorro',
 'co|corso|Corsican',
 'cr|cree|Cree',
 'cs|tcheco|Czech',
 'cu|eslavo eclesiástico|Church Slavic',
 'cv|tchuvache|Chuvash',
 'cy|galês|Welsh',
 'da|dinamarquês|Danish',
 'de|alemão|German',
 'dv|divehi|Divehi',
 'dz|dzonga|Dzongkha',
 'ee|ewe|Ewe',
 'el|grego|Greek',
 'en|inglês|English',
 'eo|esperanto|Esperanto',
 'es|espanhol|Spanish',
 'et|estoniano|Estonian',
 'eu|basco|Basque',
 'fa|persa|Persian',
 'ff|fula|Fula',
 'fi|finlandês|Finnish',
 'fj|fijiano|Fijian',
 'fo|feroês|Faroese',
 'fr|francês|French',
 'fy|frísio ocidental|Western Frisian',
 'ga|irlandês|Irish',
 'gd|gaélico escocês|Scottish Gaelic',
 'gl|galego|Galician',
 'gn|guarani|Guarani',
 'gu|guzerate|Gujarati',
 'gv|manx|Manx',
 'ha|hauçá|Hausa',
 'he|hebraico|Hebrew',
 'hi|hindi|Hindi',
 'ho|hiri motu|Hiri Motu',
 'hr|croata|Croatian',
 'ht|haitiano|Haitian Creole',
 'hu|húngaro|Hungarian',
 'hy|armênio|Armenian',
 'hz|herero|Herero',
 'ia|interlíngua|Interlingua',
 'id|indonésio|Indonesian',
 'ie|interlingue|Interlingue',
 'ig|igbo|Igbo',
 'ii|sichuan yi|Sichuan Yi',
 'ik|inupiaque|Inupiaq',
 'io|ido|Ido',
 'is|islandês|Icelandic',
 'it|italiano|Italian',
 'iu|inuktitut|Inuktitut',
 'ja|japonês|Japanese',
 'jv|javanês|Javanese',
 'ka|georgiano|Georgian',
 'kg|congolês|Kongo',
 'ki|quicuio|Kikuyu',
 'kj|cuanhama|Kuanyama',
 'kk|cazaque|Kazakh',
 'kl|groenlandês|Kalaallisut',
 'km|khmer|Khmer',
 'kn|canarim|Kannada',
 'ko|coreano|Korean',
 'kr|canúri|Kanuri',
 'ks|caxemira|Kashmiri',
 'ku|curdo|Kurdish',
 'kv|komi|Komi',
 'kw|córnico|Cornish',
 'ky|quirguiz|Kyrgyz',
 'la|latim|Latin',
 'lb|luxemburguês|Luxembourgish',
 'lg|luganda|Ganda',
 'li|limburguês|Limburgish',
 'ln|lingala|Lingala',
 'lo|laosiano|Lao',
 'lt|lituano|Lithuanian',
 'lu|luba-catanga|Luba-Katanga',
 'lv|letão|Latvian',
 'mg|malgaxe|Malagasy',
 'mh|marshalês|Marshallese',
 'mi|maori|Māori',
 'mk|macedônio|Macedonian',
 'ml|malaiala|Malayalam',
 'mn|mongol|Mongolian',
 'mr|marati|Marathi',
 'ms|malaio|Malay',
 'mt|maltês|Maltese',
 'my|birmanês|Burmese',
 'na|nauruano|Nauru',
 'nb|bokmål norueguês|Norwegian Bokmål',
 'nd|ndebele do norte|North Ndebele',
 'ne|nepalês|Nepali',
 'ng|dongo|Ndonga',
 'nl|holandês|Dutch',
 'nn|nynorsk norueguês|Norwegian Nynorsk',
 'no|norueguês|Norwegian',
 'nr|ndebele do sul|South Ndebele',
 'nv|navajo|Navajo',
 'ny|nianja|Nyanja',
 'oc|occitânico|Occitan',
 'oj|ojibwa|Ojibwa',
 'om|oromo|Oromo',
 'or|oriá|Odia',
 'os|osseto|Ossetic',
 'pa|panjabi|Punjabi',
 'pi|páli|Pali',
 'pl|polonês|Polish',
 'ps|pashto|Pashto',
 'pt|português europeu|European Portuguese',
 'qu|quíchua|Quechua',
 'rm|romanche|Romansh',
 'rn|rundi|Rundi',
 'ro|romeno|Romanian',
 'ru|russo|Russian',
 'rw|quiniaruanda|Kinyarwanda',
 'sa|sânscrito|Sanskrit',
 'sc|sardo|Sardinian',
 'sd|sindi|Sindhi',
 'se|sami setentrional|Northern Sami',
 'sg|sango|Sango',
 'si|cingalês|Sinhala',
 'sk|eslovaco|Slovak',
 'sl|esloveno|Slovenian',
 'sm|samoano|Samoan',
 'sn|xona|Shona',
 'so|somali|Somali',
 'sq|albanês|Albanian',
 'sr|sérvio|Serbian',
 'ss|suázi|Swati',
 'st|soto do sul|Southern Sotho',
 'su|sundanês|Sundanese',
 'sv|sueco|Swedish',
 'sw|suaíli|Swahili',
 'ta|tâmil|Tamil',
 'te|télugo|Telugu',
 'tg|tadjique|Tajik',
 'th|tailandês|Thai',
 'ti|tigrínia|Tigrinya',
 'tk|turcomeno|Turkmen',
 'tl|filipino|Filipino',
 'tn|tswana|Tswana',
 'to|tonganês|Tongan',
 'tr|turco|Turkish',
 'ts|tsonga|Tsonga',
 'tt|tártaro|Tatar',
 'tw|tuí|Twi',
 'ty|taitiano|Tahitian',
 'ug|uigur|Uyghur',
 'uk|ucraniano|Ukrainian',
 'ur|urdu|Urdu',
 'skr|saraiki|Saraiki', 'pnb|panjabi ocidental|Western Panjabi',
 'brh|brahui|Brahui', 'hnd|hindko|Northern Hindko', 'khw|khowar|Khowar',
 'bft|balti|Balti', 'scl|shina|Shina',
 'uz|uzbeque|Uzbek',
 've|venda|Venda',
 'vi|vietnamita|Vietnamese',
 'vo|volapuque|Volapük',
 'wa|valão|Walloon',
 'wo|uolofe|Wolof',
 'xh|xhosa|Xhosa',
 'yi|iídiche|Yiddish',
 'yo|iorubá|Yoruba',
 'za|zhuang|Zhuang',
 'zu|zulu|Zulu',
 'arn|mapudungun|Mapudungun',
 'nah|náuatle|Nahuatl',
 'yua|maia iucateco|Yucatec Maya',
 'quc|quiché (k’iche’)|K’iche’',
 'mam|mam|Mam',
 'tzh|tzeltal|Tzeltal',
 'tzo|tzotzil|Tzotzil',
 'zap|zapoteco|Zapotec',
 'mix|mixteco|Mixtec',
 'yrl|nheengatu (língua geral)|Nheengatu',
 'chr|cherokee|Cherokee',
 'cho|choctaw|Choctaw',
 'dak|dacota|Dakota',
 'lkt|lakota|Lakota',
 'mic|micmac (mi’kmaq)|Mi’kmaq',
 'mus|muscogee (creek)|Muscogee',
 'hai|haida|Haida',
 'tli|tlingit|Tlingit',
 'moh|moicano (mohawk)|Mohawk',
 'ojb|ojibwa do noroeste|Northwestern Ojibwa',
 'chy|cheyenne|Cheyenne',
 'arp|arapaho|Arapaho',
 'bla|pés-pretos (blackfoot)|Blackfoot',
 'hid|hidatsa|Hidatsa',
 'osi|osage|Osage',
 'qug|quíchua de Chimborazo|Chimborazo Highland Quichua',
 'grn|guarani paraguaio|Paraguayan Guarani',
 'tpw|tupí (tupi antigo)|Old Tupi',
 'gyn|guiana crioulo|Guyanese Creole',
 'jam|jamaicano (patois)|Jamaican Patois',
 'gcf|crioulo guadalupense|Guadeloupean Creole',
 'acf|crioulo saint-luciense|Saint Lucian Creole',
 'fon|fon|Fon',
 'kab|cabila|Kabyle',
 'zgh|tamazight marroquino|Moroccan Tamazight',
 'bem|bemba|Bemba',
 'efi|efik|Efik',
 'ibb|ibibio|Ibibio',
 'kmb|quimbundo|Kimbundu',
 'lua|luba-lulua|Luba-Lulua',
 'lun|lunda|Lunda',
 'nso|sotho do norte (pedi)|Northern Sotho',
 'snk|soninkê|Soninke',
 'sus|susu|Susu',
 'tem|temne|Temne',
 'tiv|tiv|Tiv',
 'tum|tumbuka|Tumbuka',
 'umb|umbundo|Umbundu',
 'mos|mossi (moore)|Mossi',
 'dyu|diula|Dyula',
 'ewo|ewondo|Ewondo',
 'kpe|kpelle|Kpelle',
 'pga|crioulo sudanês|Sudanese Creole',
 'srr|serer|Serer',
 'wal|wolaita|Wolaytta',
 'sid|sidamo|Sidamo',
 'gez|ge’ez|Geez',
 'brx|bodo|Bodo',
 'doi|dogri|Dogri',
 'hak|hacá (hakka)|Hakka',
 'hne|chhattisgarhi|Chhattisgarhi',
 'ilo|ilocano|Ilocano',
 'mai|maitili|Maithili',
 'min|minangkabau|Minangkabau',
 'mni|manipuri|Manipuri',
 'new|newari|Newari',
 'pam|pampango (capampangan)|Pampanga',
 'sat|santali|Santali',
 'shn|shan|Shan',
 'syl|sileti|Sylheti',
 'tcy|tulu|Tulu',
 'wuu|wu (xangainês)|Wu Chinese',
 'yue|cantonês|Cantonese',
 'ckb|curdo sorani|Central Kurdish',
 'prs|dari|Dari',
 'bal|balúchi|Baluchi',
 'kok|concani|Konkani',
 'mag|magadhi|Magahi',
 'raj|rajastani|Rajasthani',
 'awa|awadhi|Awadhi',
 'kha|khasi|Khasi',
 'lus|mizo (lushai)|Mizo',
 'nod|tailandês do norte|Northern Thai',
 'pih|norfolk-pitcairn|Norfuk',
 'dtp|kadazan-dusun|Central Dusun',
 'iba|iban|Iban',
 'mad|madurês|Madurese',
 'mak|macassar|Makasar',
 'ban|balinês|Balinese',
 'bug|bugis|Buginese',
 'ace|acehnês|Acehnese',
 'bjn|banjar|Banjar',
 'kaw|kawi|Kawi',
 'nij|ngaju|Ngaju',
 'ksw|sgaw karen|S’gaw Karen',
 'mnw|mon|Mon',
 'rki|arakanês|Rakhine',
 'blk|pa’o|Pa’o',
 'shw|shawi|Shawi',
 'gsw|alemão suíço|Swiss German',
 'lad|ladino (judeu-espanhol)|Ladino',
 'ltg|latgaliano|Latgalian',
 'mdf|moksha|Moksha',
 'mhr|mari das pradarias|Meadow Mari',
 'myv|erzya|Erzya',
 'nds|baixo-alemão|Low German',
 'pms|piemontês|Piedmontese',
 'rue|rusino|Rusyn',
 'sah|iacuto (sakha)|Yakut',
 'scn|siciliano|Sicilian',
 'sco|escocês (scots)|Scots',
 'szl|silesiano|Silesian',
 'tyv|tuvano|Tuvan',
 'udm|udmurto|Udmurt',
 'vec|vêneto|Venetian',
 'vep|vepsiano|Veps',
 'ast|asturiano|Asturian',
 'eml|emiliano-romanholo|Emiliano-Romagnolo',
 'fur|friulano|Friulian',
 'koi|komi-permiaco|Komi-Permyak',
 'krc|carachai-balkar|Karachay-Balkar',
 'lij|lígure|Ligurian',
 'lmo|lombardo|Lombard',
 'nap|napolitano|Neapolitan',
 'sgs|samogitiano|Samogitian',
 'vls|flamengo ocidental|West Flemish',
 'zea|zelandês|Zeelandic',
 'krl|carélio|Karelian',
 'olo|livvi-carélio|Livvi',
 'vro|võro|Võro',
 'fkv|kven|Kven',
 'sje|sami de Pite|Pite Sami',
 'sma|sami do sul|Southern Sami',
 'smj|sami de Lule|Lule Sami',
 'sms|sami skolt|Skolt Sami',
 'inh|inguche|Ingush',
 'kbd|cabardino|Kabardian',
 'kpy|coriaco|Koryak',
 'evn|evenki|Evenki',
 'eve|even|Even',
 'yrk|nenets|Nenets',
 'alt|altai|Altai',
 'bxr|buriato|Buryat',
 'xal|calmuco|Kalmyk',
 'nog|nogai|Nogai',
 'kum|cumique|Kumyk',
 'crh|tártaro da Crimeia|Crimean Tatar',
 'gag|gagauz|Gagauz',
 'tpi|tok pisin|Tok Pisin',
 'pis|pijin|Pijin',
 'rar|rarotongano|Rarotongan',
 'gil|gilbertês|Gilbertese',
 'tvl|tuvaluano|Tuvaluan',
 'niu|niueano|Niuean',
 'pau|palauano|Palauan',
 'pon|pohnpeiano|Pohnpeian',
 'kos|kosraeano|Kosraean',
 'yap|yapês|Yapese',
 'chk|chuukês|Chuukese',
 'ota|turco otomano|Ottoman Turkish',
 'egy|egípcio antigo|Ancient Egyptian',
 'hit|hitita|Hittite',
 'phn|fenício|Phoenician',
 'arc|aramaico|Aramaic',
 'got|gótico|Gothic',
 'non|nórdico antigo|Old Norse',
 'ang|inglês antigo|Old English',
 'enm|inglês médio|Middle English',
 'frm|francês médio|Middle French',
 'fro|francês antigo|Old French',
 'goh|alto-alemão antigo|Old High German',
 'gmh|alto-alemão médio|Middle High German',
 'osp|espanhol antigo|Old Spanish',
 'pro|provençal antigo|Old Provençal',
 'xcl|armênio clássico|Classical Armenian',
 'syc|siríaco clássico|Classical Syriac',
 'pal|pálavi|Pahlavi',
 'peo|persa antigo|Old Persian',
 'pra|prácrito|Prakrit',
 'akk|acádio|Akkadian',
 'uga|ugarítico|Ugaritic',
 'hbo|hebraico antigo|Ancient Hebrew',
 'grc|grego antigo|Ancient Greek',
 'ase|língua de sinais americana (ASL)|American Sign Language',
 'bzs|língua brasileira de sinais (Libras)|Brazilian Sign Language',
 'fsl|língua de sinais francesa|French Sign Language',
 'gsg|língua de sinais alemã|German Sign Language',
 'jsl|língua de sinais japonesa|Japanese Sign Language',
 'rsl|língua de sinais russa|Russian Sign Language',
 'bfi|língua de sinais britânica (BSL)|British Sign Language',
 'nsi|língua de sinais nigeriana|Nigerian Sign Language',
 'tlh|klingon|Klingon',
 'qya|quenya|Quenya',
 'sjn|sindarin|Sindarin',
 'jbo|lojban|Lojban',
 'tok|toki pona|Toki Pona',
 'lfn|lingua franca nova|Lingua Franca Nova',
 'nov|novial|Novial',
];
const projectCodes = new Set(PROJECT_LANGUAGES.map(l => l.code));
// Línguas indígenas do Brasil embutidas (kayapó/mebêngôkre do cacique
// Raoni e as outras): subconjunto honesto das 295 do Censo 2022, com
// apelidos de busca e revisão de falante nomeada — ver
// linguas-indigenas-brasil.js. Já embutidas (guarani/nheengatu) ganham
// os metadados sem duplicar código.
const brazilByCode = new Map(BRAZIL_INDIGENOUS_LANGUAGES.map(l => [l.code, l]));
const enrichBrazil = l => brazilByCode.has(l.code) ? { ...l, ...brazilByCode.get(l.code), name: l.name, ptName: l.ptName } : l;
const worldRest = WORLD_ROWS
  .map(row => { const [code, ptName, enName] = row.split('|'); return { code, name: ptName, ptName, enName }; })
  .filter(l => !projectCodes.has(l.code))
  .map(enrichBrazil)
  .sort((a, b) => a.ptName.localeCompare(b.ptName, 'pt-BR', { sensitivity: 'base' }) || a.code.localeCompare(b.code));
const embeddedCodes = new Set([...PROJECT_LANGUAGES, ...worldRest].map(l => l.code));
const brazilRest = BRAZIL_INDIGENOUS_LANGUAGES
  .filter(l => !embeddedCodes.has(l.code))
  .sort((a, b) => a.ptName.localeCompare(b.ptName, 'pt-BR', { sensitivity: 'base' }) || a.code.localeCompare(b.code));
// Línguas da fronteira do Brasil (10 vizinhos): oficiais, crioulos,
// sinais e indígenas/regionais transfronteiriças — ver
// linguas-fronteira-brasil.js. Já embutidas ganham metadados e
// apelidos de país/fronteira sem duplicar código nem apagar os
// apelidos indígenas brasileiros.
const borderByCode = new Map(BRAZIL_BORDER_LANGUAGES.map(l => [l.code, l]));
const enrichBorder = l => borderByCode.has(l.code)
  ? { ...l, ...borderByCode.get(l.code), name: l.name, ptName: l.ptName,
      aliases: [...new Set([...(l.aliases || []), ...(borderByCode.get(l.code).aliases || [])])],
      indigenousBrazil: l.indigenousBrazil, borderBrazil: true }
  : l;
const borderCodes = new Set([...embeddedCodes, ...brazilRest.map(l => l.code)]);
const borderRest = BRAZIL_BORDER_LANGUAGES
  .filter(l => !borderCodes.has(l.code))
  .sort((a, b) => a.ptName.localeCompare(b.ptName, 'pt-BR', { sensitivity: 'base' }) || a.code.localeCompare(b.code));
// Catálogo selecionável inteiro: 37 do projeto no topo + mundo +
// línguas indígenas do Brasil + línguas da fronteira embutidas
// (604 contadas em teste; +7 Paquistão skr/pnb/brh/hnd/khw/bft/scl).
const restSorted = [...worldRest, ...brazilRest, ...borderRest].map(enrichBorder)
  .sort((a, b) => a.ptName.localeCompare(b.ptName, 'pt-BR', { sensitivity: 'base' }) || a.code.localeCompare(b.code));
export const WORLD_LANGUAGES = [...PROJECT_LANGUAGES.map(enrichBrazil).map(enrichBorder), ...restSorted]
  .filter((l, i, all) => all.findIndex(x => x.code === l.code) === i);
export const CATALOG_SOURCE = 'ISO 639-1 + extras ISO 639-2/3 + línguas indígenas do Brasil e da fronteira embutidas (offline), 37 do projeto no topo';

export const normalizeSearch = text => String(text || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Busca por nome (pt/nativo/inglês) ou código, sem acento e sem
// caixa. Lista leve e filtro linear: centenas de itens, sem travar
// o Android; a tela desenha só o resultado (com teto de linhas).
export function searchLanguages(query = '', list = WORLD_LANGUAGES) {
  const q = normalizeSearch(query);
  if (!q) return [...list];
  const rank = l => {
    const code = normalizeSearch(l.code);
    if (code === q) return 0;
    if (code.startsWith(q)) return 1;
    if (normalizeSearch(l.ptName).startsWith(q) || normalizeSearch(l.name).startsWith(q)) return 2;
    if ((l.aliases || []).some(a => normalizeSearch(a).startsWith(q))) return 3;
    if (normalizeSearch(l.ptName).includes(q) || normalizeSearch(l.name).includes(q) ||
        normalizeSearch(l.enName || '').includes(q) ||
        (l.aliases || []).some(a => normalizeSearch(a).includes(q))) return 4;
    return -1;
  };
  return list.map(l => [rank(l), l]).filter(([r]) => r >= 0)
    .sort((a, b) => a[0] - b[0]).map(([, l]) => l);
}

const slugify = text => normalizeSearch(text).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

// Língua digitada em escrita não-latina (ex.: ߒߞߏ, ꦧꦱꦗꦮ) sem
// (código): o slug sai vazio e ela sumia em silêncio (null). Código
// ASCII determinístico do nome (FNV-1a -> base36): mesmo nome, mesmo
// código, em qualquer aparelho; nome diferente, código diferente.
// Não é código ISO inventado fingindo oficial: prefixo x- diz que é
// âncora local, e o nome legível continua mandando no prompt.
export const hashLang = name => {
  let h = 0x811c9dc5;
  for (const ch of String(name || '').normalize('NFC')) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return 'x-' + h.toString(36);
};

// Campo livre: qualquer língua, inclusive indígena pouco conhecida.
// Aceita "nome", "código" ou "nome (código)". Se já está no catálogo
// (código ou nome exato), devolve a do catálogo em vez de duplicar.
export function freeLanguage(text = '', list = WORLD_LANGUAGES) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const m = raw.match(/^(.*?)\s*\(([A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})?)\)\s*$/);
  const namePart = (m ? m[1] : raw).trim();
  const codePart = m ? m[2] : (/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(raw) ? raw : '');
  const byCode = codePart && list.find(l => normalizeSearch(l.code) === normalizeSearch(codePart));
  if (byCode) return { ...byCode, free: false };
  // Apelido ambíguo (ex.: "yanomami" = wca/guu/shb) não escolhe uma
  // calado: só resolve apelido quando ele aponta uma língua só; nome
  // exato do catálogo continua mandando.
  const exactName = list.filter(l => normalizeSearch(l.ptName) === normalizeSearch(namePart) ||
    normalizeSearch(l.name) === normalizeSearch(namePart));
  const aliasName = list.filter(l => (l.aliases || [])
    .some(a => normalizeSearch(a) === normalizeSearch(namePart)));
  const byName = exactName[0] || (aliasName.length === 1 ? aliasName[0] : null);
  if (byName && !codePart) return { ...byName, free: false };
  const code = codePart || slugify(namePart) || (namePart ? hashLang(namePart) : '');
  if (!code) return null;
  return { code, name: namePart, ptName: namePart, enName: '', free: true };
}

// Nome que vai no prompt da IA: nome legível + código quando ajuda a
// desambiguar (língua livre/indígena: o código é a âncora).
export const promptLanguageName = lang =>
  lang.free || lang.indigenousBrazil || lang.borderBrazil || lang.code.length > 3 || lang.code.includes('-')
    ? `${lang.ptName || lang.name} (${lang.code})`
    : (lang.ptName || lang.name);

export const pdfFileName = (bookName = 'livro', lang) => {
  const base = slugify(String(bookName).replace(/\.pdf$/i, '')) || 'livro';
  return `${base}-${slugify(lang.code) || 'lingua'}.pdf`;
};

const addRange = (a, b) => ({ min: (a?.min || 0) + (b?.min || 0), approx: (a?.approx || 0) + (b?.approx || 0), max: (a?.max || 0) + (b?.max || 0) });
// Estimativa de uma língua: a base, sem extra (escola removida do Tradutor).
export function languageEstimate(base) { return base ? { ...base, school: false } : null; }

// Total ao vivo das marcadas: soma das faixas, sem fingir exatidão.
export function totalEstimate(rows = []) {
  const valid = rows.filter(Boolean);
  const sum = pick => valid.reduce((acc, r) => addRange(acc, pick(r)), { min: 0, approx: 0, max: 0 });
  const costKnown = valid.length > 0 && valid.every(r => r.costRange);
  return {
    languages: valid.length,
    tokens: { input: sum(r => r.tokens.input), output: sum(r => r.tokens.output), total: sum(r => r.tokens.total) },
    calls: {
      min: valid.reduce((n, r) => n + (r.calls?.min || 0), 0),
      max: valid.reduce((n, r) => n + (r.calls?.max || 0), 0)
    },
    costRange: costKnown
      ? { min: valid.reduce((n, r) => n + r.costRange.min, 0), max: valid.reduce((n, r) => n + r.costRange.max, 0), currency: valid[0].costRange.currency || 'USD' }
      : null,
    price: { known: costKnown, asOf: PRICE_TABLE_AS_OF }
  };
}

export const formatRange = range => range
  ? `${range.min.toLocaleString('pt-BR')}–${range.max.toLocaleString('pt-BR')}` : '—';

// Fila sequencial: uma língua por vez (chave e memória agradecem),
// falha numa não derruba as outras, parar guarda as prontas e o
// resto fica como faltante com motivo. translateOne(item) devolve
// { pdfBytes, ... } ou lança; quem chama marca o registro leve
// (IndexedDB) e monta o ZIP. Retomar = chamar de novo só com as
// faltantes (doneIds pulados aqui também, por segurança).
export async function runMultiQueue(items = [], translateOne, { signal, onProgress, doneIds = new Set(), concurrency = 1 } = {}) {
  // Concorrência controlada (teto 2 línguas): quem chama baixa a
  // concorrência interna de partes para o total de chamadas à IA
  // não passar do de antes — o ganho é diagramação/auditoria de uma
  // língua andar enquanto a outra espera a IA. Ordem do resultado é
  // a da lista pedida; parar não começa língua nova.
  const done = [], failed = [], skipped = [];
  let stopped = false, cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor++;
      const item = items[index];
      if (doneIds.has(item.id)) { skipped.push({ index, item }); continue; }
      if (signal?.aborted) { stopped = true; failed.push({ index, item, reason: 'parado pela pessoa' }); continue; }
      onProgress?.({ phase: 'traduzindo', index: index + 1, total: items.length, item, done: done.length, failed: failed.length });
      try {
        const result = await translateOne(item, index);
        done.push({ index, item, result });
        onProgress?.({ phase: 'pronta', index: index + 1, total: items.length, item, done: done.length, failed: failed.length });
      } catch (error) {
        if (error?.code === 'aborted' || signal?.aborted) {
          stopped = true;
          failed.push({ index, item, reason: 'parado pela pessoa' });
        } else {
          failed.push({ index, item, reason: String(error?.message || error || 'falha sem detalhe') });
        }
        onProgress?.({ phase: 'falhou', index: index + 1, total: items.length, item, done: done.length, failed: failed.length });
      }
    }
  };
  const lanes = Math.max(1, Math.min(2, Math.floor(Number(concurrency)) || 1));
  await Promise.all(Array.from({ length: Math.min(lanes, items.length) }, worker));
  const byIndex = (a, b) => a.index - b.index;
  return {
    done: done.sort(byIndex).map(({ item, result }) => ({ item, result })),
    failed: failed.sort(byIndex).map(({ item, reason }) => ({ item, reason })),
    skipped: skipped.sort(byIndex).map(({ item }) => item),
    stopped, total: items.length
  };
}

// Relatório estimativa × gasto registrado, por língua. "Gasto
// registrado" é o que o site mediu (chamadas e caracteres que
// entraram/saíram, faixa de tokens) — a fatura é da empresa da IA,
// e preço fora da tabela datada é dito desconhecido, nunca inventado.
export function multiReport({ bookName = '', rows = [], priceAsOf = PRICE_TABLE_AS_OF } = {}) {
  const lines = [
    '# Tradução em várias línguas — relatório',
    '',
    `Livro: ${bookName || '(sem nome)'}`,
    `Línguas pedidas: ${rows.length}`,
    `Prontas neste ZIP: ${rows.filter(r => r.status === 'pronta').length}`,
    '',
    'Estimativa é faixa (tokens por caracteres), não número exato:',
    'glossário, memória local e loop verificar-corrigir mudam o gasto real.',
    'Qualidade varia por língua e pela IA usada; tradução sem revisão',
    'de falante é experimental. Preço só aparece com tabela datada',
    `conhecida (${priceAsOf}); fora dela, preço desconhecido.`,
    ''
  ];
  for (const r of rows) {
    lines.push(`## ${r.lang.ptName || r.lang.name} (${r.lang.code})`);
    lines.push(`- Estado: ${r.status}${r.reason ? ` — ${r.reason}` : ''}`);
    const indigena = indigenousBrazilSupport(r.lang);
    if (indigena) lines.push(`- ${indigena.note}`);
    const fronteira = borderBrazilSupport(r.lang);
    if (fronteira && !indigena) lines.push(`- ${fronteira.note}`);
    if (r.file) lines.push(`- PDF: ${r.file}`);
    if (r.estimate) lines.push(`- Estimativa antes: ${formatRange(r.estimate.tokens.total)} tokens no total (entrada ${formatRange(r.estimate.tokens.input)}, saída ${formatRange(r.estimate.tokens.output)}), ${r.estimate.calls.min}–${r.estimate.calls.max} chamadas${r.estimate.costRange ? `, custo estimado US$ ${r.estimate.costRange.min.toFixed(2)}–${r.estimate.costRange.max.toFixed(2)}` : ', preço desconhecido nesta tabela'}.`);
    if (r.actual) lines.push(`- Gasto registrado: ${r.actual.calls} chamadas registradas, ${formatRange(r.actual.tokens.total)} tokens medidos por caracteres (entrada ${formatRange(r.actual.tokens.input)}, saída ${formatRange(r.actual.tokens.output)})${r.actual.note ? ` — ${r.actual.note}` : ''}.`);
    lines.push('');
  }
  return lines.join('\n');
}

// UM ZIP final: PDF por língua pronta (nome com código) + relatório
// com prontas, faltantes e motivo. Falha isolada não some do papel.

// LIC-148: multilíngue só entrega PDF que nasceu pelo gate do
// makeBook (evidência VERIFIED) e continua sendo PDF de verdade.
// Transformar depois (clarear/juntar) não cria evidência nova.
export function assertMultiDelivery(done = []) {
  if (!done?.length) throw new Error('Entrega multilíngue barrada pelo gate: nenhuma língua pronta (done vazio não é ready).');
  for (const { item, result } of done || []) {
    const code = item?.lang?.code || '?';
    if (result?.delivery?.status !== 'VERIFIED')
      throw new Error(`Entrega multilíngue barrada pelo gate (${code}): sem evidência VERIFIED do makeBook. Nada foi baixado como pronto.`);
    const head = result.pdfBytes instanceof Uint8Array
      ? new TextDecoder().decode(result.pdfBytes.slice(0, 5)) : '';
    if (head !== '%PDF-')
      throw new Error(`Entrega multilíngue barrada pelo gate (${code}): arquivo não é um PDF válido. Nada foi baixado como pronto.`);
  }
  return { allowed: true, code: 'VERIFIED', languages: (done || []).length };
}
export function assertPdfBytes(bytes, label = 'PDF') {
  const head = bytes instanceof Uint8Array
    ? new TextDecoder().decode(bytes.slice(0, 5)) : '';
  if (head !== '%PDF-')
    throw new Error(`Entrega barrada pelo gate: ${label} não é um PDF válido. Nada foi baixado como pronto.`);
  return { allowed: true, code: 'PDF_VALIDATED' };
}

export function buildMultiZip({ bookName = 'livro', done = [], report = '' } = {}) {
  assertMultiDelivery(done);
  const files = done.map(({ item, result }) => ({
    name: pdfFileName(bookName, item.lang),
    data: result.pdfBytes
  }));
  files.push({ name: 'relatorio-varias-linguas.md', data: report });
  const zipBytes = createZip(files);
  // F25: reabre o ZIP e confere o conjunto esperado antes de baixar.
  verifyZipEntries(zipBytes, files.map(f => f.name));
  return { zipBytes, files: files.map(f => f.name) };
}

// Gasto registrado a partir dos caracteres que de fato entraram e
// saíram (prompts montados + traduções recebidas): mesma faixa do
// estimador, sem fingir que é a fatura da empresa da IA.
export function actualFromChars({ inputChars = 0, outputChars = 0, calls = 0 } = {}) {
  const faixa = n => { const c = Math.max(0, Math.floor(Number(n) || 0));
    return { chars: c, min: Math.ceil(c / 5), approx: Math.ceil(c / 4), max: Math.ceil(c / 3) }; };
  const input = faixa(inputChars), output = faixa(outputChars);
  return {
    calls,
    tokens: {
      input: { min: input.min, approx: input.approx, max: input.max },
      output: { min: output.min, approx: output.approx, max: output.max },
      total: { min: input.min + output.min, approx: input.approx + output.approx, max: input.max + output.max }
    }
  };
}

// Timer e ETA honestos: decorrido real; ETA só com amostra (pelo
// menos 2 unidades prontas e 3s de trabalho), em faixa larga —
// velocidade de IA varia, precisão fingida aqui seria mentira.
export function formatElapsed(ms = 0) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
export function estimateEta({ startedAt = 0, now = Date.now(), doneUnits = 0, totalUnits = 0 } = {}) {
  const elapsedMs = Math.max(0, now - startedAt);
  // startedAt=0 é válido (teste/época); ausente é undefined/null
  if (!startedAt && startedAt !== 0 || doneUnits < 2 || elapsedMs < 3000 || totalUnits <= doneUnits)
    return { elapsedMs, etaMs: null, etaMinMs: null, etaMaxMs: null, sample: doneUnits };
  const etaMs = Math.round(elapsedMs / doneUnits * (totalUnits - doneUnits));
  return { elapsedMs, etaMs, etaMinMs: Math.round(etaMs * 0.65), etaMaxMs: Math.round(etaMs * 1.6), sample: doneUnits };
}
// Linha de log do terminal local: tempo decorrido + fato real do
// trabalho (língua, parte, auditoria, erro). Nada inventado.
export function multiLogLine(elapsedMs, text) {
  return `[${formatElapsed(elapsedMs)}] ${text}`;
}
// Texto de uma página dentro da tradução de uma parte (marcadores
// <!-- página N -->), para a prévia leve de uma página só.
export function pageTextFromTranslation(translation = '', page = 1) {
  const pattern = new RegExp(`<!-- página ${page} -->([\\s\\S]*?)(?=<!-- página \\d+ -->|$)`);
  const m = String(translation || '').match(pattern);
  return m ? m[1].trim() : '';
}

// ---- Um PDF só com todas as línguas + deixar bem leve ----
// Quem comprime é o tratamento local neste aparelho, não a IA.
// A IA da pessoa só ajudaria a decidir o nível a partir do uso;
// aqui a recomendação é regra local, sem gastar chamada nenhuma.
export const LIGHTEN_LEVELS = {
  off: { quality: null, label: 'sem tratar' },
  leve: { quality: null, label: 'leve (texto continua selecionável)' },
  equilibrado: { quality: 0.72, label: 'equilibrado (página vira imagem)' },
  bemleve: { quality: 0.5, label: 'bem leve (imagem menor, texto não selecionável)' }
};
export function lightenLevelForUse(use = '') {
  const u = normalizeSearch(use);
  if (/whats|email|e-mail|enviar|celular|leve/.test(u)) return 'bemleve';
  if (/imprim|grafica|arquivo|qualidade/.test(u)) return 'leve';
  return 'equilibrado';
}
export function estimateSinglePdf({ pages = 0, languages = 0, fileBytes = 0, lighten = 'off' } = {}) {
  const reportPages = Math.max(1, Math.ceil(languages / 12));
  const totalPages = languages * (pages + 1) + reportPages; // divisória por língua
  const factor = lighten === 'bemleve' ? 0.35 : lighten === 'equilibrado' ? 0.6 : 1;
  const perLang = Math.max(fileBytes, pages * 30000) * factor;
  const sizeBytes = Math.round(languages * perLang + totalPages * 800);
  return { totalPages, reportPages, sizeBytes,
    sizeRange: { min: Math.round(sizeBytes * 0.6), max: Math.round(sizeBytes * 1.6) },
    tooBigForPhone: sizeBytes > 300 * 1024 * 1024,
    warning: languages > 20
      ? `${languages} línguas de um livro inteiro é arquivo gigante e pode estourar a memória do Android. O ZIP com um PDF por língua é mais seguro.`
      : '' };
}
// Helvetica padrão do pdf-lib é WinAnsi: acento (á, ç, ã, é) ela
// desenha — apagar acento era perda sem motivo. Só o que sai do
// WinAnsi vira '?', com troca tipográfica antes: travessão/meia-risca
// viram '-', aspas tipográficas viram aspas retas, reticências viram
// '...', × vira 'x'; · (U+00B7) é WinAnsi e fica. Nome em escrita
// não-latina não vira '?????' na divisória: ver buildSinglePdf
// (fonte Unicode embutida quando cobre; senão o código é a âncora).
export const winAnsiSafe = s => String(s || '').normalize('NFC')
  .replace(/[\u2014\u2013]/g, '-').replace(/[\u201C\u201D]/g, '"')
  .replace(/[\u2018\u2019]/g, "'").replace(/\u2026/g, '...')
  .replace(/\u00D7/g, 'x').replace(/[\t\r]/g, ' ')
  .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
const asciiSafe = winAnsiSafe; // nome antigo, mesmo comportamento novo
// Texto legível depois do WinAnsi? Nome não-latino vira só '?' e
// espaço: aí quem ancora a divisória/marcador é o código da língua.
export const winAnsiReadable = s => /[^?\s]/.test(winAnsiSafe(s));
// Orçamento de tamanho antes de codar: alvo total (ex.: 400
// páginas em 20 MB) vira bytes/página com margem de segurança,
// amostra de calibragem e lote pequeno (memória do Android).
export function planPdfBudget({ pages = 0, targetBytes = 0 } = {}) {
  const n = Math.max(1, Math.floor(pages) || 1);
  const target = Math.max(0, Math.floor(targetBytes) || 0);
  return { pages: n, targetBytes: target,
    bytesPerPage: target ? Math.floor(target * 0.92 / n) : 0,
    samplePages: Math.min(15, n), batchSize: 15, maxWidth: 1200 };
}
// Deixar bem leve, local: leve reescreve sem metadados; equilibrado/
// bemleve renderiza página por página (renderPage injetado, com
// tons de cinza opcional) e remonta em JPEG na qualidade do nível.
// Com targetBytes, calibra a qualidade por busca binária numa
// amostra de até 15 páginas (inclui primeira, meio e última) para
// bater o alvo sem borrar além do piso legível; processa em lotes
// de 10–20 páginas liberando o lote antes do próximo; se mesmo no
// piso estourar e split estiver ligado, fatia em partes — nenhuma
// página se perde. Sem renderizador, cai pro leve e diz.
export async function lightenPdf(pdfLib, bytes, { level = 'bemleve', grayscale = false, renderPage, onProgress, onBatch, signal, targetBytes = 0, split = false, batchSize = 15, maxWidth = 1200, thermal = null, nowFn = null, sleepFn = null } = {}) {
  assertPdfBytes(bytes, 'PDF antes de clarear');
  const before = bytes.length;
  const baseQuality = LIGHTEN_LEVELS[level]?.quality;
  const strip = doc => { try {
    doc.setTitle(''); doc.setAuthor(''); doc.setSubject('');
    doc.setKeywords([]); doc.setProducer(''); doc.setCreator('');
  } catch {} };
  if (!baseQuality || !renderPage) {
    const doc = await pdfLib.PDFDocument.load(bytes, { ignoreEncryption: true });
    strip(doc);
    const out = await doc.save({ useObjectStreams: true });
    assertPdfBytes(out, 'PDF clareado');
    return { bytes: out, before, after: out.length, pages: doc.getPageCount(), level: 'leve',
      qualityUsed: null, parts: [{ bytes: out, pages: doc.getPageCount() }],
      loss: 'texto continua selecionável; ganho pequeno, sem perda de qualidade',
      note: baseQuality && !renderPage ? 'sem renderizador neste aparelho: ficou só o tratamento leve' : '' };
  }
  const src = await pdfLib.PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const plan = planPdfBudget({ pages: total, targetBytes });
  // Anti-calor adaptativo: lote inicial pelo aparelho (fraco = menor
  // + pausa maior) e adaptação pela duração medida de cada lote.
  const now = nowFn || (() => (globalThis.performance?.now?.() ?? Date.now()));
  const sleep = sleepFn || (ms => new Promise(r => setTimeout(r, ms)));
  let thermalPlan = thermalBatchPlan({ batchSize,
    deviceMemoryGB: thermal?.deviceMemoryGB ?? globalThis.navigator?.deviceMemory,
    cores: thermal?.cores ?? globalThis.navigator?.hardwareConcurrency,
    userAgent: thermal?.userAgent ?? globalThis.navigator?.userAgent ?? '' });
  let quality = baseQuality, widthUsed = maxWidth, calibrationRenders = 0;
  const sampleCache = new Map();
  if (plan.bytesPerPage) {
    // Ideia trazida pelo Gustavo (compressor externo, sem copiar
    // código): orçamento KB/página e degrau de largura antes de
    // qualidade baixa demais. Auditoria: a busca antiga renderizava
    // a amostra de 15 até 10 vezes (150 renderizações) e esquentava.
    // Agora amostra curta espalhada, poucas medições reaproveitadas
    // (a página da amostra escolhida não renderiza de novo) e
    // largura 1200→1100→1000→900 antes de qualidade abaixo de 0,40.
    const idx = [...new Set([0, Math.floor(total / 4), Math.floor(total / 2),
      Math.floor(total * 3 / 4), total - 1])].filter(i => i >= 0 && i < total);
    const measure = async (q, w) => {
      let sum = 0;
      for (const i of idx) {
        const key = `${i}|${q.toFixed(4)}|${w}`;
        if (!sampleCache.has(key)) {
          calibrationRenders++;
          sampleCache.set(key, (await renderPage(i, { quality: q, grayscale, maxWidth: w })).bytes);
        }
        sum += sampleCache.get(key).length;
      }
      return sum / idx.length;
    };
    const busca = async (lo, hi, w) => {
      let best = lo;
      for (let k = 0; k < 4; k++) {
        const mid = (lo + hi) / 2;
        if (await measure(mid, w) <= plan.bytesPerPage) { best = mid; lo = mid; } else hi = mid;
      }
      return best;
    };
    if (await measure(0.92, maxWidth) <= plan.bytesPerPage) quality = 0.92;
    else if (await measure(0.4, maxWidth) <= plan.bytesPerPage)
      quality = await busca(0.4, 0.92, maxWidth);
    else {
      quality = 0.4; let coube = false;
      for (const w of [1100, 1000, 900].filter(w => w < maxWidth)) {
        widthUsed = w;
        if (await measure(0.4, w) <= plan.bytesPerPage) { coube = true; break; }
      }
      if (!coube) quality = await busca(0.3, 0.4, widthUsed);
    }
  }
  const parts = [];
  let out = await pdfLib.PDFDocument.create(); strip(out);
  let partPages = 0, partBytes = 0;
  const closePart = async () => {
    if (!partPages) return;
    const b = await out.save({ useObjectStreams: true });
    assertPdfBytes(b, 'PDF clareado');
    parts.push({ bytes: b, pages: partPages });
    out = await pdfLib.PDFDocument.create(); strip(out);
    partPages = 0; partBytes = 0;
  };
  let baselineMsPerPage = 0;
  for (let start = 0; start < total;) {
    const lote = thermalPlan.batchSize;
    const end = Math.min(total, start + lote);
    const batchStart = now();
    for (let i = start; i < end; i++) {
      if (signal?.aborted) throw new Error('Parado por você. Nada foi baixado.');
      const { width, height } = src.getPage(i).getSize();
      const cachedSample = sampleCache.get(`${i}|${quality.toFixed(4)}|${widthUsed}`);
      const img = cachedSample ? { bytes: cachedSample }
        : await renderPage(i, { quality, grayscale, maxWidth: widthUsed });
      if (split && targetBytes && partPages && partBytes + img.bytes.length > targetBytes * 0.98)
        await closePart();
      const embedded = await out.embedJpg(img.bytes);
      out.addPage([width, height]).drawImage(embedded, { x: 0, y: 0, width, height });
      partPages++; partBytes += img.bytes.length;
      try { onProgress?.({ done: i + 1, total }); } catch {}
    }
    const elapsedMs = Math.max(0, now() - batchStart);
    const pagesDone = end - start;
    if (!baselineMsPerPage && pagesDone) baselineMsPerPage = elapsedMs / pagesDone;
    const next = nextThermalBatch(thermalPlan,
      { pages: pagesDone, elapsedMs, baselineMsPerPage });
    try { onBatch?.({ done: end, total, batchSize: lote,
      nextBatchSize: next.batchSize, pauseMs: next.pauseMs,
      state: next.state, reason: next.reason,
      elapsedMs: Math.round(elapsedMs),
      msPerPage: pagesDone ? Math.round(elapsedMs / pagesDone) : 0 }); } catch {}
    thermalPlan = next;
    start = end;
    if (start < total) {
      if (signal?.aborted) throw new Error('Parado por você. Nada foi baixado.');
      await sleep(thermalPlan.pauseMs); // respiro nomeado entre lotes
    }
  }
  await closePart();
  const after = parts.reduce((n, p) => n + p.bytes.length, 0);
  const over = targetBytes && after > targetBytes;
  return { bytes: parts[0].bytes, before, after, pages: total, level,
    qualityUsed: quality, widthUsed, parts,
    budget: { targetBytes, bytesPerPage: plan.bytesPerPage,
      kbPerPage: plan.bytesPerPage ? Math.round(plan.bytesPerPage / 1024) : 0,
      calibrationRenders },
    thermal: { state: thermalPlan.state, reason: thermalPlan.reason,
      batchSize: thermalPlan.batchSize, pauseMs: thermalPlan.pauseMs,
      temperature: null }, // calor real NÃO MEDIDO pelo navegador
    loss: grayscale
      ? 'página vira imagem em tons de cinza: cor se perde e texto deixa de ser selecionável'
      : 'página vira imagem: texto deixa de ser selecionável e detalhe fino pode borrar',
    note: parts.length > 1
      ? `fatiado em ${parts.length} partes para caber no alvo, sem perder página`
      : over ? 'não coube no alvo mantendo legível: saiu maior, sem borrar além do piso'
      : after >= before ? 'não diminuiu: este PDF já estava enxuto' : '' };
}
// Um PDF só: divisória por língua (nome + código), tradução em
// sequência, relatório no fim e marcadores por língua. Página por
// página na cópia; parar não perde as traduções prontas (quem chama
// guarda donePdfs e oferece o ZIP).
export const SINGLE_PDF_TOO_LARGE='single-pdf-too-large';
export function isSinglePdfTooLarge(e){return e?.code===SINGLE_PDF_TOO_LARGE}
function singlePdfTooLarge(bytes,maxBytes){const e=new Error(`PDF único grande demais para este aparelho (${bytes} bytes, teto ${maxBytes})`);e.code=SINGLE_PDF_TOO_LARGE;return e}
export async function buildSinglePdf(pdfLib, { bookName = 'livro', done = [], report = '', onProgress, signal, fontkit, unicodeFonts, maxBytes = 500*1024*1024 } = {}) {
  if (!done.length) throw new Error('Nenhuma língua pronta para montar o PDF único.');
  assertMultiDelivery(done); // gate primeiro: falha de gate nunca vira ZIP
  const inputBytes=done.reduce((n,{result})=>n+(result?.pdfBytes?.length||0),0);
  if(inputBytes>maxBytes)throw singlePdfTooLarge(inputBytes,maxBytes);
  const out = await pdfLib.PDFDocument.create();
  const font = await out.embedFont(pdfLib.StandardFonts.HelveticaBold);
  const font2 = await out.embedFont(pdfLib.StandardFonts.Helvetica);
  // Fonte Unicode embutida (Noto via cdn.js + fontkit, já usados no
  // projeto) só pra divisória/relatório com nome fora do WinAnsi, e
  // só quando ela cobre os caracteres de verdade (characterSet do
  // fontkit): Noto Sans não cobre CJK/javanês/nko — desenhar tofu
  // fingindo nome seria pior que ancorar no código. Sem fonte ou sem
  // cobertura, a divisória mostra o código legível (âncora) e o nome
  // original continua no relatório/ZIP; limite dito no retorno.
  let uniBold = null, uniRegular = null;
  const coverage = new Map();
  const coveredBy = (bytes, text) => {
    try {
      if (!coverage.has(bytes)) coverage.set(bytes, new Set((fontkit.default || fontkit).create(bytes).characterSet));
      const set = coverage.get(bytes);
      return [...String(text || '').normalize('NFC')].every(ch => set.has(ch.codePointAt(0)));
    } catch { return false; }
  };
  if (fontkit && unicodeFonts?.bold && unicodeFonts?.regular) {
    try {
      out.registerFontkit(fontkit.default || fontkit);
      uniBold = await out.embedFont(unicodeFonts.bold, { subset: true });
      uniRegular = await out.embedFont(unicodeFonts.regular, { subset: true });
    } catch { uniBold = uniRegular = null; }
  }
  const needsUni = text => /[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/.test(String(text || ''));
  // Devolve {text, font} desenhável: WinAnsi na Helvetica, Unicode na
  // Noto quando cobre, ou null (quem chama ancora no código).
  const drawable = (text, bold) => {
    if (!needsUni(text)) return { text: winAnsiSafe(text), font: bold ? font : font2 };
    const bytes = bold ? unicodeFonts?.bold : unicodeFonts?.regular;
    const uni = bold ? uniBold : uniRegular;
    if (uni && coveredBy(bytes, text)) return { text: String(text).normalize('NFC'), font: uni };
    return null;
  };
  const marks = [];
  const anchoredDividers = [];
  for (const { item, result } of done) {
    if (signal?.aborted) throw new Error('Parado por você. As traduções prontas ficam guardadas; baixe o ZIP.');
    const src = await pdfLib.PDFDocument.load(result.pdfBytes, { ignoreEncryption: true });
    const first = src.getPage(0)?.getSize() || { width: 595, height: 842 };
    const langName = item.lang.ptName || item.lang.name;
    // Marcador: nome WinAnsi quando dá; nome não-latino sem leitura
    // vira "código" (âncora), nunca "????? (código)".
    marks.push({ title: winAnsiReadable(langName) ? `${winAnsiSafe(langName)} (${item.lang.code})` : String(item.lang.code),
      pageIndex: out.getPageCount() });
    const div = out.addPage([first.width, first.height]);
    const title = drawable(langName, true);
    if (title) div.drawText(title.text, { x: 56, y: first.height - 140, size: 30, font: title.font });
    else {
      anchoredDividers.push(item.lang.code);
      div.drawText(winAnsiSafe(item.lang.code), { x: 56, y: first.height - 140, size: 30, font });
    }
    const sub = drawable(`(${item.lang.code})  \u00B7  ${bookName}`, false)
      || { text: winAnsiSafe(`(${item.lang.code})  \u00B7  ${bookName}`), font: font2 };
    div.drawText(sub.text, { x: 56, y: first.height - 180, size: 14, font: sub.font });
    const copied = await out.copyPages(src, src.getPageIndices());
    copied.forEach(pg => out.addPage(pg));
    try { onProgress?.({ lang: item.lang.code, pages: out.getPageCount() }); } catch {}
  }
  // relatório no fim, texto simples quebrado por palavra e paginado
  // (linhas longas como "Estimativa antes:" não cortam mais em 110 chars)
  const wrapLine = (text, max = 105) => {
    const s = String(text || '');
    if (s.length <= max) return [s];
    const wrapped = [];
    let rest = s;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(' ', max);
      if (cut < 24) cut = max;
      wrapped.push(rest.slice(0, cut).trimEnd());
      rest = rest.slice(cut).trimStart();
    }
    if (rest) wrapped.push(rest);
    return wrapped;
  };
  const lines = String(report || '').split('\n').flatMap(l => wrapLine(l, 105));
  for (let i = 0; i < lines.length; i += 52) {
    const page = out.addPage([595, 842]);
    lines.slice(i, i + 52).forEach((line, j) => {
      const d = drawable(line, false)
        || { text: winAnsiSafe(line).slice(0, 110), font: font2 };
      if (d.text) page.drawText(d.text, { x: 48, y: 790 - j * 14, size: 9, font: d.font });
    });
  }
  marks.push({ title: 'Relatorio / Report', pageIndex: out.getPageCount() - Math.max(1, Math.ceil(lines.length / 52)) });
  // marcadores (outline) por língua, via objetos do catálogo
  try {
    const { PDFName, PDFNumber, PDFString, PDFArray, PDFDict } = pdfLib;
    const ctx = out.context;
    const outlineRef = ctx.nextRef();
    const itemRefs = marks.map(() => ctx.nextRef());
    marks.forEach((m, i) => {
      const dest = PDFArray.withContext(ctx);
      dest.push(out.getPage(m.pageIndex).ref);
      dest.push(PDFName.of('Fit'));
      const dict = PDFDict.withContext(ctx);
      dict.set(PDFName.of('Title'), PDFString.of(winAnsiSafe(m.title)));
      dict.set(PDFName.of('Parent'), outlineRef);
      dict.set(PDFName.of('Dest'), dest);
      if (i > 0) dict.set(PDFName.of('Prev'), itemRefs[i - 1]);
      if (i < marks.length - 1) dict.set(PDFName.of('Next'), itemRefs[i + 1]);
      ctx.assign(itemRefs[i], dict);
    });
    const odict = PDFDict.withContext(ctx);
    odict.set(PDFName.of('Type'), PDFName.of('Outlines'));
    odict.set(PDFName.of('First'), itemRefs[0]);
    odict.set(PDFName.of('Last'), itemRefs[itemRefs.length - 1]);
    odict.set(PDFName.of('Count'), PDFNumber.of(marks.length));
    ctx.assign(outlineRef, odict);
    out.catalog.set(PDFName.of('Outlines'), outlineRef);
    out.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
  } catch { /* sem marcadores o PDF continua válido; divisórias ficam */ }
  const bytes = await out.save({ useObjectStreams: true });
  if(bytes.length>maxBytes)throw singlePdfTooLarge(bytes.length,maxBytes);
  assertPdfBytes(bytes, 'PDF único multilíngue');
  return { bytes, pages: out.getPageCount(), bookmarks: marks.length, anchoredDividers };
}
