// SPDX-License-Identifier: AGPL-3.0-only
// Catalogo de escritas (Gustavo 22/12 21:15: todas as listas de
// codigos de todas as linguas, todas as codificacoes, sem mentir).
// Fonte: Unicode Script property + ISO 15924 (codigo de 4 letras).
// Honesto: isto cataloga ESCRITAS, nao linguas — uma escrita serve
// muitas linguas (Latn) e uma lingua usa varias (japones: Hira +
// Kana + Hani). Deteccao usa \p{Script=...} do proprio navegador;
// escrita nova demais para o navegador e pulada nomeada, nunca
// inventada. Maya/Shui (ISO 15924 sem codificacao
// Unicode) ficam fora: nao ha caractere para detectar. Faixas japonesas completas abaixo incluem extensoes
// que o regex antigo (3040-30FF/4E00-9FFF) nao alcancava: kana
// meia-largura, katakana fonetico/compat, kanji ext A/B+ e
// compatibilidade, marcas de iteracao e prolongamento.

const E = (codigo, script, nome) => ({ codigo, script, nome });
export const ESCRITAS_UNICODE = [
  E('Adlm','Adlam','Adlam'), E('Aghb','Caucasian_Albanian','Albanês caucasiano'),
  E('Ahom','Ahom','Ahom'), E('Arab','Arabic','Árabe'),
  E('Armi','Imperial_Aramaic','Aramaico imperial'), E('Armn','Armenian','Armênio'),
  E('Avst','Avestan','Avéstico'), E('Bali','Balinese','Balinesa'),
  E('Bamu','Bamum','Bamum'), E('Bass','Bassa_Vah','Bassa Vah'),
  E('Batk','Batak','Batak'), E('Beng','Bengali','Bengali'),
  E('Bhks','Bhaiksuki','Bhaiksuki'), E('Bopo','Bopomofo','Bopomofo'),
  E('Brah','Brahmi','Brahmi'), E('Brai','Braille','Braille'),
  E('Bugi','Buginese','Buginesa'), E('Buhd','Buhid','Buhid'),
  E('Cakm','Chakma','Chakma'), E('Cans','Canadian_Aboriginal','Silabário canadense'),
  E('Cari','Carian','Cária'), E('Cham','Cham','Cham'),
  E('Cher','Cherokee','Cherokee'), E('Chrs','Chorasmian','Corásmia'),
  E('Copt','Coptic','Copta'), E('Cpmn','Cypro_Minoan','Cipro-minoica'),
  E('Cprt','Cypriot','Cipriota'), E('Cyrl','Cyrillic','Cirílica'),
  E('Deva','Devanagari','Devanágari'), E('Diak','Dives_Akuru','Dives Akuru'),
  E('Dogr','Dogra','Dogra'), E('Dsrt','Deseret','Deseret'),
  E('Dupl','Duployan','Duployan'), E('Egyp','Egyptian_Hieroglyphs','Hieróglifos egípcios'),
  E('Elba','Elbasan','Elbasan'), E('Elym','Elymaic','Elimaica'),
  E('Ethi','Ethiopic','Etiópica'), E('Geor','Georgian','Georgiana'),
  E('Glag','Glagolitic','Glagolítica'), E('Gong','Gunjala_Gondi','Gunjala Gondi'),
  E('Gonm','Masaram_Gondi','Masaram Gondi'), E('Goth','Gothic','Gótica'),
  E('Gran','Grantha','Grantha'), E('Grek','Greek','Grega'),
  E('Gujr','Gujarati','Gujarati'), E('Guru','Gurmukhi','Gurmukhi'),
  E('Hang','Hangul','Hangul (coreano)'), E('Hani','Han','Han (kanji/hanzi/hanja)'),
  E('Hano','Hanunoo','Hanunoo'), E('Hatr','Hatran','Hatra'),
  E('Hebr','Hebrew','Hebraica'), E('Hira','Hiragana','Hiragana'),
  E('Hluw','Anatolian_Hieroglyphs','Hieróglifos anatólios'), E('Hmng','Pahawh_Hmong','Pahawh Hmong'),
  E('Hmnp','Nyiakeng_Puachue_Hmong','Nyiakeng Puachue Hmong'),  E('Hung','Old_Hungarian','Húngara antiga'), E('Ital','Old_Italic','Itálica antiga'),
  E('Java','Javanese','Javanesa'), E('Kali','Kayah_Li','Kayah Li'),
  E('Kana','Katakana','Katakana'), E('Khar','Kharoshthi','Kharoshthi'),
  E('Khmr','Khmer','Khmer'), E('Khoj','Khojki','Khojki'),
  E('Kits','Khitan_Small_Script','Khitan pequena'), E('Knda','Kannada','Canaresa'),
  E('Kthi','Kaithi','Kaithi'), E('Lana','Tai_Tham','Tai Tham'),
  E('Laoo','Lao','Laosiana'), E('Latn','Latin','Latina'),
  E('Lepc','Lepcha','Lepcha'), E('Limb','Limbu','Limbu'),
  E('Lina','Linear_A','Linear A'), E('Linb','Linear_B','Linear B'),
  E('Lisu','Lisu','Lisu'), E('Lyci','Lycian','Lícia'),
  E('Lydi','Lydian','Lídia'), E('Mahj','Mahajani','Mahajani'),
  E('Maka','Makasar','Makasar'), E('Mand','Mandaic','Mandaica'),
  E('Mani','Manichaean','Maniqueia'), E('Marc','Marchen','Marchen'),
  E('Medf','Medefaidrin','Medefaidrin'),
  E('Mend','Mende_Kikakui','Mende Kikakui'), E('Merc','Meroitic_Cursive','Meroítica cursiva'),
  E('Mero','Meroitic_Hieroglyphs','Hieróglifos meroíticos'), E('Mlym','Malayalam','Malaiala'),
  E('Modi','Modi','Modi'), E('Mong','Mongolian','Mongol'),
  E('Mroo','Mro','Mro'), E('Mtei','Meetei_Mayek','Meetei Mayek'),
  E('Mult','Multani','Multani'), E('Mymr','Myanmar','Birmanesa'),
  E('Narb','Old_North_Arabian','Árabe do norte antiga'), E('Nbat','Nabataean','Nabateia'),
  E('Newa','Newa','Newa'), E('Nkoo','Nko','Nko'),
  E('Nshu','Nushu','Nushu'), E('Ogam','Ogham','Ogham'),
  E('Olch','Ol_Chiki','Ol Chiki'), E('Orkh','Old_Turkic','Turca antiga'),
  E('Orya','Oriya','Oriya'), E('Osge','Osage','Osage'),
  E('Osma','Osmanya','Osmanya'), E('Palm','Palmyrene','Palmyrena'),
  E('Pauc','Pau_Cin_Hau','Pau Cin Hau'), E('Perm','Old_Permic','Pérmica antiga'),
  E('Phag','Phags_Pa','Phags-Pa'), E('Phlp','Psalter_Pahlavi','Pahlavi saltério'),
  E('Phnx','Phoenician','Fenícia'), E('Plrd','Miao','Miao'),
  E('Prti','Inscriptional_Parthian','Parta inscricional'), E('Rjng','Rejang','Rejang'),
  E('Rohg','Hanifi_Rohingya','Hanifi Rohingya'), E('Runr','Runic','Rúnica'),
  E('Samr','Samaritan','Samaritana'), E('Sarb','Old_South_Arabian','Árabe do sul antiga'),
  E('Saur','Saurashtra','Saurashtra'), E('Sgnw','SignWriting','Escrita de sinais'),
  E('Shaw','Shavian','Shaviana'), E('Shrd','Sharada','Sharada'),
  E('Sind','Khudawadi','Khudawadi'),
  E('Sinh','Sinhala','Cingalesa'), E('Sogd','Sogdian','Sogdiana'),
  E('Sogo','Old_Sogdian','Sogdiana antiga'), E('Sora','Sora_Sompeng','Sora Sompeng'),
  E('Soyo','Soyombo','Soyombo'), E('Sund','Sundanese','Sundanesa'),
  E('Sylo','Syloti_Nagri','Syloti Nagri'), E('Syrc','Syriac','Siríaca'),
  E('Tagb','Tagbanwa','Tagbanwa'), E('Tagr','Takri','Takri'),
  E('Tale','Tai_Le','Tai Le'), E('Talu','New_Tai_Lue','Nova Tai Lue'),
  E('Taml','Tamil','Tâmil'), E('Tang','Tangut','Tangut'),
  E('Tavt','Tai_Viet','Tai Viet'), E('Telu','Telugu','Telugu'),
  E('Tfng','Tifinagh','Tifinagh'), E('Tglg','Tagalog','Tagalog'),
  E('Thaa','Thaana','Thaana'), E('Thai','Thai','Tailandesa'),
  E('Tibt','Tibetan','Tibetana'), E('Tirh','Tirhuta','Tirhuta'),
  E('Tnsa','Tangsa','Tangsa'), E('Toto','Toto','Toto'),
  E('Ugar','Ugaritic','Ugarítica'), E('Vaii','Vai','Vai'),
  E('Vith','Vithkuqi','Vithkuqi'), E('Wara','Warang_Citi','Warang Citi'),
  E('Wcho','Wancho','Wancho'), E('Xpeo','Old_Persian','Persa antiga'),
  E('Xsux','Cuneiform','Cuneiforme'), E('Yiii','Yi','Yi'),
  E('Zanb','Zanabazar_Square','Zanabazar quadrada'), E('Zinh','Inherited','Herdada (marcas combinantes)'),
  E('Zyyy','Common','Comum (números/pontuação)'), E('Zzzz','Unknown','Desconhecida'),
];

// Faixas japonesas completas (Unicode): hiragana, katakana (incl.
// fonetico, meia-largura e compatibilidade), kanji (unificado,
// extensoes A-I e compatibilidade), iteracao e prolongamento.
export const FAIXAS_JAPONES = {
  hiragana: [[0x3040, 0x309F], [0x1B001, 0x1B11F], [0x1F200, 0x1F202]],
  katakana: [[0x30A0, 0x30FF], [0x31F0, 0x31FF], [0xFF66, 0xFF9D],
    [0x3300, 0x3357], [0x32D0, 0x32FE], [0x1B000, 0x1B000]],
  kanji: [[0x3400, 0x4DBF], [0x4E00, 0x9FFF], [0xF900, 0xFAFF],
    [0x20000, 0x2FA1F], [0x3005, 0x3007], [0x3021, 0x3029],
    [0x3031, 0x3035], [0x3038, 0x303C]],
};
const nasFaixas = (cp, faixas) => faixas.some(([a, b]) => cp >= a && cp <= b);

export function contagemJapones(texto = '') {
  let hiragana = 0, katakana = 0, kanji = 0;
  for (const ch of String(texto || '')) {
    const cp = ch.codePointAt(0);
    if (nasFaixas(cp, FAIXAS_JAPONES.hiragana)) hiragana++;
    else if (nasFaixas(cp, FAIXAS_JAPONES.katakana)) katakana++;
    else if (nasFaixas(cp, FAIXAS_JAPONES.kanji)) kanji++;
  }
  return { hiragana, katakana, kanji, total: hiragana + katakana + kanji };
}
export const temJapones = (texto = '') => contagemJapones(texto).total > 0;

// Regex de residuo japones completo (para QC/traducao): mesma
// cobertura das faixas, em forma de classe para uso em replace.
export const RE_JAPONES_COMPLETO =
  /[\u3040-\u30FF\u31F0-\u31FF\uFF66-\uFF9D\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u{20000}-\u{2FA1F}\u{1B000}-\u{1B11F}]/u;
export const RE_JAPONES_COMPLETO_G =
  /[\u3040-\u30FF\u31F0-\u31FF\uFF66-\uFF9D\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u{20000}-\u{2FA1F}\u{1B000}-\u{1B11F}]/gu;

const cacheRe = new Map();
function reEscrita(script) {
  if (!cacheRe.has(script)) {
    let re = null;
    try { re = new RegExp(`\\p{Script=${script}}`, 'u'); } catch { re = null; }
    cacheRe.set(script, re);
  }
  return cacheRe.get(script);
}
// Codigos ISO 15924 das escritas presentes no texto. Zyyy/Zinh/
// Zzzz fora: numero/pontuacao nao nomeia lingua.
export function detectarEscritas(texto = '') {
  const t = String(texto || '');
  if (!t) return [];
  const achadas = [];
  for (const e of ESCRITAS_UNICODE) {
    if (['Zyyy', 'Zinh', 'Zzzz'].includes(e.codigo)) continue;
    const re = reEscrita(e.script);
    if (re && re.test(t)) achadas.push(e.codigo);
  }
  return achadas;
}
export function nomeEscrita(codigo) {
  return ESCRITAS_UNICODE.find(e => e.codigo === codigo)?.nome || 'nao-nomeada';
}
