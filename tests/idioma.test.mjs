import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { LANGUAGES, normalizeLanguage, detectLanguage, languageName, isRtlCode, isOwnLanguage, loadDictionary } from '../assets/idioma.js';
const V = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

// 37 línguas próprias, as mesmas dos READMEs
assert.equal(LANGUAGES.length, 37);
assert.equal(normalizeLanguage('pt-PT'), 'pt-BR');
assert.equal(normalizeLanguage('en-US'), 'en');
assert.equal(normalizeLanguage('zh-HK'), 'zh-TW');
assert.equal(normalizeLanguage('zh-Hans-CN'), 'zh-CN');
assert.equal(normalizeLanguage('gn'), 'gn');
assert.equal(normalizeLanguage('he-IL'), 'he');
assert.equal(normalizeLanguage('tup'), 'tup');
assert.equal(normalizeLanguage('sux'), 'sux');
assert.equal(normalizeLanguage('ms-MY'), 'ms');
assert.equal(normalizeLanguage('xx-YY'), 'xx' === 'xx' ? null : null);

// Prioridade: ?lang= do botão > escolha guardada > sistema > pt-BR
assert.equal(detectLanguage({ search: '?lang=ja', stored: 'es', languages: ['en-US'] }), 'es', 'escolha guardada manda sobre ?lang=');
assert.equal(detectLanguage({ search: '', stored: 'es', languages: ['en-US'] }), 'es');
assert.equal(detectLanguage({ search: '', stored: null, languages: ['fr-FR', 'en'] }), 'fr');
assert.equal(detectLanguage({}), 'pt-BR');
// Fugiu das 37: código volta para a reserva do Google Tradutor
assert.equal(detectLanguage({ languages: ['ca-ES', 'en'] }), 'en', 'uma das 37 na lista vence a reserva');
assert.equal(detectLanguage({ languages: ['ca-ES'] }), 'ca', 'fora das 37: reserva');
assert.equal(detectLanguage({ stored: 'ca', languages: ['gn'] }), 'ca', 'escolha guardada fora das 37 também fica');
assert.equal(detectLanguage({ search: '?lang=qu', languages: ['en'] }), 'qu');
assert.ok(isOwnLanguage('tup') && isOwnLanguage('sux') && isOwnLanguage('ms'));
assert.ok(isOwnLanguage('gn') && isOwnLanguage('zh-TW') && !isOwnLanguage('ca'));
assert.equal(languageName('en'), 'English');
assert.ok(isRtlCode('he') && isRtlCode('ar') && isRtlCode('fa') && !isRtlCode('en'));

// Dicionário próprio: todas as línguas, todas as chaves, sem vazio
const keys = JSON.parse(readFileSync(new URL('../assets/i18n/keys.json', import.meta.url), 'utf8'));
const keyNames = Object.keys(keys);
assert.ok(keyNames.length >= 140);
for (const { code } of LANGUAGES) {
  if (code === 'pt-BR') continue;
  const path = new URL(`../assets/i18n/${code}.json`, import.meta.url);
  assert.ok(existsSync(path), `sem dicionário ${code}`);
  const dict = JSON.parse(readFileSync(path, 'utf8'));
  const devKeys = keyNames.filter(k => /^basico(4[9]|[5-9]\d|\d{3,})$/.test(k));
  assert.deepEqual(Object.keys(dict).sort(), keyNames.filter(k => code === 'en' || !devKeys.includes(k)).sort(), `chaves de ${code}`);
  for (const [k, v] of Object.entries(dict)) assert.ok(typeof v === 'string' && v.trim(), `${code}.${k} vazio`);
}
assert.deepEqual(await loadDictionary('pt-BR'), {});
const en = await loadDictionary('en', { fetchFn: async url => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL('../' + url.split('?')[0], import.meta.url), 'utf8')) }) });
assert.equal(en.soviet, 'Soviet Union button');

const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../funcionalidades.html', import.meta.url), 'utf8');
const idioma = readFileSync(new URL('../assets/idioma.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// Página funcional: entra no idioma do sistema, dicionário próprio
assert.ok(app.includes("from './idioma.js?v=" + V + "'"), 'app importa idioma v' + V);
assert.match(app, /applyLanguage\(basicUiLanguage\(\{search:location\.search/); // sem preferência: pt-BR primeiro
assert.ok(!app.includes('languages:navigator'), 'app não troca idioma pelo navegador');
assert.ok(app.includes('await loadDictionary(code)')); assert.ok(app.includes('languageSeq'), 'token anti-corrida de idioma');
assert.match(app, /t\('scene'\+/);
assert.match(app, /\$\('language'\)\.onchange=/);
assert.match(app, /uniao\.href=`funcionalidades\.html\?lang=\$\{code\}`/);
// Google só como reserva fora das 37, nunca nas 37
assert.match(app, /else\{\s*dict=\{\};ptMap=\{\};paintLanguage\(\);\s*applyGoogleFallback\(code\)/);
assert.ok(!app.includes('translate.google.com'), 'app não chama Google direto');
assert.match(idioma, /if\(isOwnLanguage\(code\)\)\{removeGoogleFallback\(\{doc,loc\}\);return false;\}/);

// Página sem história: seletor, data-i18n, mesmo idioma, volta levando
assert.match(page, /<select id="language"/);
assert.match(page, /data-i18n="f1"/);
assert.ok(page.includes("from './assets/idioma.js?v=" + V + "'"), 'página importa idioma v' + V);
assert.match(page, /const dict=await loadDictionary\(code\)/);
assert.match(page, /applyGoogleFallback\(code\)/);
assert.match(page, /uniao-link'\)\.href=`index\.html\?lang=\$\{code\}`/);
assert.ok(!/youtube|spotify|iframe/i.test(page), 'sem história continua sem música');
const pageKeys = [...page.matchAll(/data-i18n="(f\d+)"/g)].map(m => m[1]);
for (const k of pageKeys) assert.ok(k in keys, `chave ${k} sem fonte`);

// Abertura leve e offline com dicionários
assert.ok(Buffer.byteLength(index) < 11950, 'abertura enxuta com formulário estático'); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
assert.ok(sw.includes("'idioma'"),'SW pré-cacheia idioma.js');
assert.ok(sw.includes("'en'"),'SW guarda dicionário en');
assert.ok(sw.includes("'he'"),'SW guarda dicionário he');
assert.doesNotMatch(app,/station-bar/,'sem barra de botões sem explicação no topo');
assert.match(app,/Object\.entries\(TYPES\)/,'Traduzir e Aprender no menu inicial');
assert.match(app,/tradutor-estado-v1/);
assert.match(app,/explainStatus/);
assert.doesNotMatch(app,/station-resume/,'continuar mora nos cartões, não no topo');
console.log('idioma ok — 37 línguas próprias, Google só fora delas');

// notranslate: marca, código e texto do livro fora da tradução de interface
assert.match(idioma, /notranslate/);
assert.match(app, /sel\.className='notranslate'/);
assert.match(page, /class="notranslate" translate="no"/);
// storage com prefixo da origem/projeto, changelog e gitignore existem
import { readdirSync } from 'node:fs';
assert.ok(existsSync(new URL('../CHANGELOG.md', import.meta.url)));
assert.match(readFileSync(new URL('../.gitignore', import.meta.url), 'utf8'), /\*\.tar\.gz/);
for (const f of readdirSync(new URL('../assets/', import.meta.url)).filter(f => f.endsWith('.js'))) {
  const src = readFileSync(new URL('../assets/' + f, import.meta.url), 'utf8');
  for (const m of src.matchAll(/(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\('([^']+)'/g))
    assert.ok(m[1].startsWith('tradutor-'), `${f}: storage sem prefixo ${m[1]}`);
  for (const m of src.matchAll(/indexedDB\.open\('([^']+)'/g))
    assert.ok(m[1].startsWith('tradutor-'), `${f}: IndexedDB sem prefixo ${m[1]}`);
}
// README: português, guarani em segundo, inglês em terceiro, nos 37
for (const f of readdirSync(new URL('../', import.meta.url)).filter(f => /^README(\..+)?\.md$/.test(f))) {
  const nav = readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').find(l => l.includes('README.gn.md')) || '';
  assert.ok(nav.indexOf('README.md)') < nav.indexOf('README.gn.md') && nav.indexOf('README.gn.md') < nav.indexOf('README.en.md'), `${f}: guarani não está em segundo`);
}
console.log('revisao idioma/notranslate/storage/readme OK');
