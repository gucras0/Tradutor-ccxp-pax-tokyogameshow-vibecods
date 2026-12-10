// 1.1.135: teste das ~7.000 línguas (prova do André Vizine).
// Sem rede e sem chave. Audita 100% dos metadados do catálogo ativo
// (386 embutidas hoje; ~7.000+ quando assets/data/iso639-3-mundo.tsv
// existir, gerado por tools/atualizar-iso639-3.mjs da tabela oficial
// SIL ISO 639-3 ou Glottolog CC BY 4.0), teto de tamanho no Android,
// amostra estratificada de scripts/casos difíceis com renderização
// PDF real e relatório estilo banca — sem inflar 386 para 7.000.
// REQUIRE_7000=1 exige o TSV oficial completo (>= 6.800).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLD_LANGUAGES, freeLanguage, promptLanguageName, searchLanguages } from '../assets/multilingue.js';
import { createDocument, renderPdfDocument } from '../assets/layout.js';
import {
  MAX_ANDROID_CATALOG_BYTES, parseIsoTsv,
  auditLanguageMetadata, auditScriptSample
} from '../assets/catalogo-7000.js';

const t0 = performance.now();
const __dirname = dirname(fileURLToPath(import.meta.url));
const tsvPath = resolve(__dirname, '../assets/data/iso639-3-mundo.tsv');
const hasFullTsv = existsSync(tsvPath);
const require7000 = process.env.REQUIRE_7000 === '1';

let catalog = WORLD_LANGUAGES;
let tsvBytes = 0;
let modo = 'AMOSTRA_LOCAL_386 (gere assets/data/iso639-3-mundo.tsv via tools/atualizar-iso639-3.mjs p/ ~7.000+)';

if (hasFullTsv) {
  tsvBytes = statSync(tsvPath).size;
  assert.ok(tsvBytes <= MAX_ANDROID_CATALOG_BYTES,
    `TSV passou do teto Android: ${tsvBytes} > ${MAX_ANDROID_CATALOG_BYTES}`);
  catalog = parseIsoTsv(readFileSync(tsvPath, 'utf8'));
  assert.ok(catalog.length >= 6800, `Esperado >=6800 línguas no TSV oficial, veio ${catalog.length}`);
  modo = 'COMPLETO_ISO639_3';
} else if (require7000) {
  assert.fail('REQUIRE_7000=1 exige assets/data/iso639-3-mundo.tsv oficial.');
}

// 1) Auditoria de 100% dos metadados do catálogo ativo.
const metaReport = auditLanguageMetadata(catalog);
assert.equal(metaReport.totalFailures, 0,
  'Falhas de metadados: ' + JSON.stringify(metaReport.failures).slice(0, 600));

// 1b) Busca de verdade (searchLanguages) numa amostra do catálogo ativo.
for (const code of ['ukr', 'cnr', 'rom', 'sux', 'zgh'].filter(c => catalog.some(l => l.code === c)))
  assert.ok(searchLanguages(code, catalog).some(l => l.code === code), 'busca acha ' + code);

// 2) Campo livre em escrita não-latina gera âncora determinística.
const nko = freeLanguage('ߒߞߏ', catalog);
assert.ok(nko && nko.free && nko.code.startsWith('x-'), 'escrita não-latina gera âncora');
assert.ok(promptLanguageName(nko).includes('ߒߞߏ'));

// 3) Matriz estratificada de scripts + casos difíceis nomeados.
const SAMPLES = [
  { code: 'uk', name: 'Ucraniano', expectScript: 'Cyrillic', expectRtl: false, text: 'Привіт світ — ціна 150 ₴ у Києві.' },
  { code: 'sr', name: 'Sérvio cirílico/latino', expectScript: 'Cyrillic', expectRtl: false, text: 'Српски текст / Srpski tekst 123.' },
  { code: 'cnr', name: 'Montenegrino', expectScript: 'Latin', expectRtl: false, text: 'Crnogorski jezik i kultura.' },
  { code: 'rom', name: 'Romani', expectScript: 'Latin', expectRtl: false, text: 'Romani ćhib taj džaniben.' },
  { code: 'gn', name: 'Guarani', expectScript: 'Latin', expectRtl: false, text: "Avañe'ẽ porãite g̃uaig̃ui." },
  { code: 'tup', name: 'Tupi', expectScript: 'Latin', expectRtl: false, text: 'Abá nheenga Ybyrá.' },
  { code: 'sux', name: 'Sumério', expectScript: 'Cuneiform', expectRtl: false, text: '𒀀𒈾 𒆠𒂗𒄀' },
  { code: 'yo', name: 'Iorubá tonal NFD->NFC', expectScript: 'Latin', expectRtl: false, text: 'E\u0323\u0300s\u0323u\u0300 O\u0323lo\u0323run' },
  { code: 'he', name: 'Hebraico RTL', expectScript: 'Hebrew', expectRtl: true, text: 'שָׁלוֹם עוֹלָם 123' },
  { code: 'ar', name: 'Árabe RTL', expectScript: 'Arabic', expectRtl: true, text: 'السَّلَامُ عَلَيْكُمْ 42' },
  { code: 'zh-CN', name: 'Chinês simplificado', expectScript: 'CJK', expectRtl: false, text: '简体中文测试内容。' },
  { code: 'zh-TW', name: 'Chinês tradicional', expectScript: 'CJK', expectRtl: false, text: '繁體中文測試內容。' },
  { code: 'hi', name: 'Hindi Devanagari', expectScript: 'Devanagari', expectRtl: false, text: 'नमस्ते दुनिया १०' },
  { code: 'th', name: 'Tailandês', expectScript: 'Thai', expectRtl: false, text: 'สวัสดีชาวโลก' },
  { code: 'am', name: 'Amárico Etíope', expectScript: 'Ethiopic', expectRtl: false, text: 'ሰላም ዓለም' },
  { code: 'hy', name: 'Armênio', expectScript: 'Armenian', expectRtl: false, text: 'Բարև աշխարհ' },
  { code: 'ka', name: 'Georgiano', expectScript: 'Georgian', expectRtl: false, text: 'გამარჯობა სამყარო' },
  { code: 'mn', name: 'Mongol tradicional', expectScript: 'Mongolian', expectRtl: false, text: 'ᠮᠣᠩᠭᠣᠯ ᠬᠡᠯᠡ' },
  { code: 'zgh', name: 'Tifinague', expectScript: 'Tifinagh', expectRtl: false, text: 'ⵜⴰⵎⴰⵣⵉⵖⵜ' },
  { code: 'ase', name: 'Língua de sinais ASL', expectScript: 'Sign-Notation', expectRtl: false, text: 'ASL Gloss: HELLO WORLD' }
];

const scriptResults = SAMPLES.map(s => {
  const res = auditScriptSample(s);
  assert.equal(res.script, s.expectScript, `Script errado em ${s.code}: ${res.script}`);
  assert.equal(res.rtl, s.expectRtl, `RTL errado em ${s.code}`);
  if (s.expectScript !== 'Latin' && s.expectScript !== 'Sign-Notation')
    assert.ok(res.needsUnicodeFallback && res.tofuCount > 0,
      `Deve sinalizar fallback Unicode em ${s.code}`);
  return res;
});

// 4) Renderização PDF real das amostras (pdf-lib local, como ticket31).
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
let renderedSamples = 0;
if (pdfLib?.PDFDocument) {
  const doc = createDocument({
    kind: 'livro', title: 'Teste 7000 linguas',
    pages: SAMPLES.map((s, i) => ({
      number: i + 1, language: s.name, columns: 1,
      blocks: [{ type: 'heading', level: 1, text: s.code }, { type: 'paragraph', text: s.text }]
    }))
  });
  const out = await renderPdfDocument(doc, pdfLib, { profile: 'digital', reflow: false });
  assert.ok(out.pdfBytes?.length > 1000 && out.renderedChars > 0, 'PDF real renderizado');
  renderedSamples = SAMPLES.length;
}

const scriptsCobertos=[...new Set(scriptResults.map(r=>r.script))];
const report = {
  statusBanca: metaReport.totalFailures===0&&scriptResults.length===SAMPLES.length?'APROVADO_ALCANCE_METADADOS_E_SCRIPTS':'REPROVADO',
  banca: 'André Vizine — Matriz de Alcance Multilíngue',
  fonteOficial: hasFullTsv ? 'SIL ISO 639-3 / Glottolog TSV' : 'multilingue.js (386) + matriz de scripts',
  licencaCompativelAGPL: true,
  modo,
  totalCatalogo: catalog.length,
  totalTestadoMetadados: metaReport.total,
  amostraScriptsRenderizadaPdf: renderedSamples,
  totalScriptsValidados: scriptResults.length,
  scriptsCobertos,
  tetoAndroidBytes: MAX_ANDROID_CATALOG_BYTES,
  tamanhoTsvBytes: tsvBytes,
  tempoMs: Math.round(performance.now() - t0),
  falhasPorCategoria: metaReport.failures,
  limitesDeclarados: 'Prova alcance de código/nome/script/direção/fallback sem rede e sem chave; NÃO prova qualidade de tradução; sem falante nativo, qualidade varia conforme a IA da pessoa.'
};
console.log(JSON.stringify(report, null, 2));
console.log('sete-mil-linguas-vizine ok');
