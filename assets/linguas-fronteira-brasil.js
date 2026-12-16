// Línguas da fronteira do Brasil no catálogo embutido (pedido do
// Gustavo, 16/12/2026: "adicionar o resto das línguas da fronteira do
// Brasil", depois das 105 indígenas brasileiras).
//
// Escopo honesto: os 10 vizinhos — Guiana Francesa (França), Suriname,
// Guiana, Venezuela, Colômbia, Peru, Bolívia, Paraguai, Argentina e
// Uruguai. Entram línguas oficiais, crioulos e línguas de sinais dos
// vizinhos e um conjunto amplo de línguas indígenas/regionais
// transfronteiriças ou dos países vizinhos, buscáveis também pelo
// nome do país e por "fronteira". NÃO é o inventário completo de
// todas as línguas faladas nesses países (são centenas; ex.: a
// Colômbia reconhece mais de 60 línguas étnicas e a Bolívia lista 36
// indígenas oficiais além do espanhol): o resto continua no catálogo
// ISO 639-3 inteiro preguiçoso (assets/catalogo-7000.js) e no campo
// livre. Portuñol e jopará são variedades de contato sem código ISO
// próprio nesta tabela — entram pelo campo livre, sem código fingido.
//
// "Suporte" = catálogo offline + busca por nome/apelido/país + código
// âncora no prompt da IA da pessoa + glossário/referência que ela
// subir. Qualidade sem revisão de falante NÃO PROVADA, em especial
// nas línguas indígenas e crioulas: quem decide sentido e termo é
// falante/comunidade, nunca a IA. Códigos conferidos contra
// assets/data/iso639-3-mundo.tsv em teste (oficiais de 2 letras já
// estavam no catálogo ISO 639-1).

export const BRAZIL_BORDER_NEIGHBORS = [
  'Guiana Francesa', 'Suriname', 'Guiana', 'Venezuela', 'Colômbia',
  'Peru', 'Bolívia', 'Paraguai', 'Argentina', 'Uruguai'
];

// código|nome em português|nome em inglês|países|apelidos de busca
const ROWS = [
 // Oficiais e de contato dos vizinhos (já estavam; ganham metadados)
 'fr|francês|French|Guiana Francesa|francês guiana francesa,fronteira',
 'nl|holandês (neerlandês)|Dutch|Suriname|neerlandês,holandês suriname,fronteira',
 'en|inglês|English|Guiana|inglês guiana,fronteira',
 'es|espanhol|Spanish|Venezuela,Colômbia,Peru,Bolívia,Paraguai,Argentina,Uruguai|castelhano,fronteira',
 'gn|guarani|Guarani|Paraguai,Bolívia,Argentina|guarani paraguai,fronteira',
 'qu|quíchua|Quechua|Peru,Bolívia|quéchua,quichua,fronteira',
 'ay|aimará|Aymara|Peru,Bolívia|aymara,fronteira',
 'gyn|crioulo guianense|Guyanese Creole|Guiana|crioulo da guiana,fronteira',
 // Guianas: crioulos, maroons e indígenas
 'srn|sranan tongo (surinamês)|Sranan Tongo|Suriname|surinamês,sranan,sranan tongo,fronteira',
 'srm|saramacano|Saramaccan|Suriname,Guiana Francesa|saamaka,saramaccan,fronteira',
 'djk|crioulo maroon oriental (ndyuka/aukan)|Eastern Maroon Creole|Suriname,Guiana Francesa|ndyuka,aukan,okanisi,aluku,paramaccan,fronteira',
 'kww|kwinti|Kwinti|Suriname|kwinti,fronteira',
 'hns|hindustâni caribenho (sarnami)|Caribbean Hindustani|Suriname,Guiana|sarnami,sarnámi,fronteira',
 'gcr|crioulo guianense francês|Guianese Creole French|Guiana Francesa|crioulo da guiana francesa,fronteira',
 'ako|akurio|Akurio|Suriname|akurio,fronteira',
 'sik|sikiana|Sikiana|Suriname|kashuyana,fronteira',
 'pbc|patamona|Patamona|Guiana,Venezuela|patamona,fronteira',
 'arw|lokono (arauaqui)|Arawak|Guiana,Suriname,Guiana Francesa,Venezuela|lokono,arawak,fronteira',
 // Venezuela e Colômbia: Caribe, Orinoco, Andes e Amazônia
 'wba|warao|Warao|Venezuela,Guiana,Suriname|warao,fronteira',
 'guc|wayuu|Wayuu|Venezuela,Colômbia|wayuu,guajiro,fronteira',
 'mot|barí|Barí|Venezuela,Colômbia|bari,fronteira',
 'yup|yukpa|Yukpa|Venezuela,Colômbia|yukpa,fronteira',
 'pui|puinave|Puinave|Colômbia,Venezuela|puinave,fronteira',
 'slc|sáliba|Sáliba|Colômbia,Venezuela,saliba,fronteira',
 'pio|piapoco|Piapoco|Colômbia,Venezuela|piapoco,fronteira',
 'aca|achagua|Achagua|Colômbia|achagua,fronteira',
 'guh|guahibo|Guahibo|Colômbia,Venezuela|guahibo,sikuani,fronteira',
 'cui|cuiba|Cuiba|Colômbia,Venezuela|cuiba,fronteira',
 'yae|pumé|Pumé|Venezuela|pume,yaruro,fronteira',
 'arh|arhuaco|Arhuaco|Colômbia|arhuaco,ika,fronteira',
 'cbg|chimila|Chimila|Colômbia|chimila,fronteira',
 'tbn|tunebo de Barro Negro|Barro Negro Tunebo|Colômbia|uwa,tunebo,fronteira',
 'tnb|tunebo ocidental|Western Tunebo|Colômbia|uwa,tunebo,fronteira',
 'tuf|tunebo central|Central Tunebo|Colômbia|uwa,tunebo,fronteira',
 'emp|emberá do norte|Northern Emberá|Colômbia|embera,fronteira',
 'cmi|emberá-chamí|Emberá-Chamí|Colômbia|embera,fronteira',
 'noa|woun meu (wounaan)|Woun Meu|Colômbia|wounaan,fronteira',
 'inb|inga|Inga|Colômbia|inga,fronteira',
 'inj|inga da selva|Jungle Inga|Colômbia|inga,fronteira',
 'kbh|camsá|Camsá|Colômbia,kamsa,camsa,fronteira',
 // Amazônia ocidental: Colômbia, Peru e Bolívia
 'con|cofán|Cofán|Colômbia|cofan,fronteira',
 'snn|siona|Siona|Colômbia|siona,fronteira',
 'sey|secoya|Secoya|Peru|secoya,fronteira',
 'auc|waorani|Waorani|Peru|waorani,fronteira',
 'zro|záparo|Záparo|Peru|zaparo,fronteira',
 'acu|achuar-shiwiar|Achuar-Shiwiar|Peru|achuar,shiwiar,fronteira',
 'jiv|shuar|Shuar|Peru|shuar,fronteira',
 'cbu|candoshi-shapra|Candoshi-Shapra|Peru|candoshi,shapra,fronteira',
 'agr|awajún (aguaruna)|Aguaruna|Peru|awajun,aguaruna,fronteira',
 'hub|wampis (huambisa)|Huambisa|Peru|wampis,huambisa,fronteira',
 'shp|shipibo-conibo|Shipibo-Conibo|Peru|shipibo,conibo,fronteira',
 'mcb|machiguenga|Machiguenga|Peru|matsigenka,fronteira',
 'not|nomatsiguenga|Nomatsiguenga|Peru|nomatsiguenga,fronteira',
 'ame|yanesha|Yanesha|Peru|yanesha,amuesha,fronteira',
 'amr|amarakaeri (harakmbut)|Amarakaeri|Peru|harakmbut,fronteira',
 'cbr|cashibo-cacataibo|Cashibo-Cacataibo|Peru|cashibo,kakataibo,fronteira',
 'isc|isconahua|Isconahua|Peru|isconahua,fronteira',
 'amc|amahuaca|Amahuaca|Peru|amahuaca,fronteira',
 'yaa|yaminahua|Yaminahua|Peru,Bolívia|yaminawa,fronteira',
 'mcd|sharanahua|Sharanahua|Peru|sharanahua,fronteira',
 'mts|yora (nahua)|Yora|Peru|yora,nahua,fronteira',
 'ese|ese ejja|Ese Ejja|Peru,Bolívia|ese eja,fronteira',
 // Andes e terras baixas da Bolívia e do Peru
 'quh|quíchua boliviano do sul|South Bolivian Quechua|Bolívia,Argentina|quichua boliviano,fronteira',
 'qul|quíchua boliviano do norte|North Bolivian Quechua|Bolívia|quichua boliviano,fronteira',
 'qvc|quíchua de Cajamarca|Cajamarca Quechua|Peru|quichua,fronteira',
 'qub|quíchua de Huallaga|Huallaga Huánuco Quechua|Peru|quichua,fronteira',
 'quk|quíchua de Chachapoyas|Chachapoyas Quechua|Peru|quichua,fronteira',
 'qup|quíchua do Pastaza sul|Southern Pastaza Quechua|Peru|quichua,fronteira',
 'ayr|aimará central|Central Aymara|Peru,Bolívia|aimara,fronteira',
 'ayc|aimará do sul|Southern Aymara|Peru|aimara,fronteira',
 'cap|chipaya|Chipaya|Bolívia|chipaya,uru-chipaya,fronteira',
 'ure|uru|Uru|Bolívia|uru,fronteira',
 'aro|araona|Araona|Bolívia|araona,fronteira',
 'cav|cavineño|Cavineña|Bolívia|cavinena,fronteira',
 'tna|tacana|Tacana|Bolívia|tacana,fronteira',
 'rey|reyesano (maropa)|Reyesano|Bolívia|maropa,fronteira',
 'cas|tsimané (chimán)|Tsimané|Bolívia|chimán,tsimane,fronteira',
 'mzp|movima|Movima|Bolívia|movima,fronteira',
 'ign|mojeño-ignaciano|Ignaciano|Bolívia|mojeño,mojeno,fronteira',
 'trn|mojeño-trinitario|Trinitario|Bolívia|mojeño,mojeno,fronteira',
 'brg|baure|Baure|Bolívia|baure,fronteira',
 'pnk|paunaka|Paunaka|Bolívia|paunaka,fronteira',
 'srq|sirionó|Sirionó|Bolívia|siriono,fronteira',
 'yuq|yuqui|Yuqui|Bolívia|yuqui,yuki,fronteira',
 'cao|chácobo|Chácobo|Bolívia|chacobo,fronteira',
 'ito|itonama|Itonama|Bolívia|itonama,fronteira',
 'lec|leco|Leco|Bolívia|leco,fronteira',
 'gyr|guarayu|Guarayu|Bolívia|guarayu,fronteira',
 // Chaco e sul: Paraguai, Bolívia, Argentina e Uruguai
 'ayo|ayoreo|Ayoreo|Paraguai,Bolívia|ayoreo,zamuco,fronteira',
 'ceg|chamacoco (ishir)|Chamacoco|Paraguai|ishir,chamacoco,fronteira',
 'enx|enxet|Enxet|Paraguai|enxet,lengua,fronteira',
 'enl|enlhet|Enlhet|Paraguai|enlhet,lengua,fronteira',
 'aqt|angaité|Angaité|Paraguai|angaite,fronteira',
 'spn|sanapaná|Sanapaná|Paraguai|sanapana,fronteira',
 'tmf|toba-maskoy|Toba-Maskoy|Paraguai|toba maskoy,fronteira',
 'gva|guaná (Paraguai)|Guana (Paraguay)|Paraguai|guana,fronteira',
 'guq|aché|Aché|Paraguai|ache,fronteira',
 'pta|pai tavytera|Pai Tavytera|Paraguai|pai tavytera,fronteira',
 'cag|nivaclé|Nivaclé|Paraguai,Argentina|nivacle,chulupi,fronteira',
 'mca|maká|Maca|Paraguai|maka,fronteira',
 'tob|toba qom|Toba|Paraguai,Argentina|qom,toba,fronteira',
 'moc|mocoví|Mocoví|Argentina|mocovi,fronteira',
 'plg|pilagá|Pilagá|Argentina,Paraguai|pilaga,fronteira',
 'mzh|wichí lhamtés güisnay|Wichí Lhamtés Güisnay|Argentina,Paraguai,Bolívia|wichi,weenhayek,fronteira',
 'wlv|wichí lhamtés vejoz|Wichí Lhamtés Vejoz|Argentina|wichi,fronteira',
 'crt|chorote iyojwa’ja|Iyojwa’ja Chorote|Argentina,Paraguai|chorote,fronteira',
 'tpj|tapieté|Tapieté|Paraguai,Bolívia,Argentina|tapiete,fronteira',
 'pdt|plautdietsch (baixo-alemão menonita)|Plautdietsch|Paraguai,Bolívia|menonita,plautdietsch,fronteira',
 'qus|quichua de Santiago del Estero|Santiago del Estero Quichua|Argentina|quichua,fronteira',
 // Línguas de sinais dos vizinhos
 'vsl|língua de sinais venezuelana|Venezuelan Sign Language|Venezuela|libras fronteira,sinais venezuela,fronteira',
 'csn|língua de sinais colombiana|Colombian Sign Language|Colômbia|sinais colombia,fronteira',
 'prl|língua de sinais peruana|Peruvian Sign Language|Peru|sinais peru,fronteira',
 'bvl|língua de sinais boliviana|Bolivian Sign Language|Bolívia|sinais bolivia,fronteira',
 'pys|língua de sinais paraguaia|Paraguayan Sign Language|Paraguai|sinais paraguai,fronteira',
 'aed|língua de sinais argentina|Argentine Sign Language|Argentina|sinais argentina,fronteira',
 'ugy|língua de sinais uruguaia|Uruguayan Sign Language|Uruguai|sinais uruguai,fronteira'
];

export const BRAZIL_BORDER_LANGUAGES = ROWS.map(row => {
  const [code, ptName, enName, countries = '', aliases = ''] = row.split('|');
  return {
    code, name: ptName, ptName, enName,
    countries: countries ? countries.split(',').map(s => s.trim()).filter(Boolean) : [],
    aliases: [...new Set([...(aliases ? aliases.split(',').map(s => s.trim()).filter(Boolean) : []), ...(countries ? countries.split(',').map(s => s.trim()).filter(Boolean) : []), 'fronteira do Brasil'])],
    borderBrazil: true,
    support: 'catalogo-busca-prompt',
    speakerReviewRequired: true
  };
});

const byCode = new Map(BRAZIL_BORDER_LANGUAGES.map(l => [l.code, l]));
export const isBrazilBorder = lang =>
  !!(lang && (lang.borderBrazil || byCode.has(String(lang.code || lang).toLowerCase())));

export function borderBrazilSupport(lang) {
  const code = String(lang?.code || lang || '').toLowerCase();
  const entry = byCode.get(code);
  if (!entry && !lang?.borderBrazil) return null;
  return {
    code,
    countries: entry?.countries || lang.countries || [],
    support: 'catalogo-busca-prompt',
    speakerReviewRequired: true,
    note: 'Língua da fronteira do Brasil: selecionável no catálogo e traduzida pela IA da pessoa, com glossário/referência que ela subir. Qualidade sem revisão de falante é experimental e NÃO PROVADA; quem decide sentido e termo é falante/comunidade.'
  };
}
