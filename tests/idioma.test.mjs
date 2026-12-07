import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { LANGUAGES, normalizeLanguage, detectLanguage, languageName, isRtlCode, isOwnLanguage, loadDictionary } from '../assets/idioma.js';

// 34 línguas próprias, as mesmas dos READMEs
assert.equal(LANGUAGES.length, 34);
assert.equal(normalizeLanguage('pt-PT'), 'pt-BR');
assert.equal(normalizeLanguage('en-US'), 'en');
assert.equal(normalizeLanguage('zh-HK'), 'zh-TW');
assert.equal(normalizeLanguage('zh-Hans-CN'), 'zh-CN');
assert.equal(normalizeLanguage('gn'), 'gn');
assert.equal(normalizeLanguage('he-IL'), 'he');
assert.equal(normalizeLanguage('xx-YY'), 'xx' === 'xx' ? null : null);

// Prioridade: ?lang= do botão > escolha guardada > sistema > pt-BR
assert.equal(detectLanguage({ search: '?lang=ja', stored: 'es', languages: ['en-US'] }), 'ja');
assert.equal(detectLanguage({ search: '', stored: 'es', languages: ['en-US'] }), 'es');
assert.equal(detectLanguage({ search: '', stored: null, languages: ['fr-FR', 'en'] }), 'fr');
assert.equal(detectLanguage({}), 'pt-BR');
// Fugiu das 34: código volta para a reserva do Google Tradutor
assert.equal(detectLanguage({ languages: ['ca-ES', 'en'] }), 'ca');
assert.equal(detectLanguage({ search: '?lang=qu', languages: ['en'] }), 'qu');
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
  assert.deepEqual(Object.keys(dict).sort(), [...keyNames].sort(), `chaves de ${code}`);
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
assert.match(app, /from '\.\/idioma\.js\?v=aprender2'/);
assert.match(app, /applyLanguage\(detectLanguage\(\{search:location\.search/);
assert.match(app, /languages:navigator\.languages/);
assert.match(app, /dict=await loadDictionary\(code\)/);
assert.match(app, /t\('scene'\+/);
assert.match(app, /\$\('language'\)\.onchange=/);
assert.match(app, /uniao\.href=`funcionalidades\.html\?lang=\$\{code\}`/);
// Google só como reserva fora das 34, nunca nas 34
assert.match(app, /else\{\s*dict=\{\};ptMap=\{\};paintLanguage\(\);\s*applyGoogleFallback\(code\)/);
assert.ok(!app.includes('translate.google.com'), 'app não chama Google direto');
assert.match(idioma, /if\(isOwnLanguage\(code\)\)return false/);

// Página sem história: seletor, data-i18n, mesmo idioma, volta levando
assert.match(page, /<select id="language"/);
assert.match(page, /data-i18n="f1"/);
assert.match(page, /from '\.\/assets\/idioma\.js\?v=aprender2'/);
assert.match(page, /const dict=await loadDictionary\(code\)/);
assert.match(page, /applyGoogleFallback\(code\)/);
assert.match(page, /uniao-link'\)\.href=`index\.html\?lang=\$\{code\}`/);
assert.ok(!/youtube|spotify|iframe/i.test(page), 'sem história continua sem música');
const pageKeys = [...page.matchAll(/data-i18n="(f\d+)"/g)].map(m => m[1]);
for (const k of pageKeys) assert.ok(k in keys, `chave ${k} sem fonte`);

// Abertura leve e offline com dicionários
assert.ok(Buffer.byteLength(index) < 2600, 'abertura ~2 KB');
assert.ok(sw.includes('assets/idioma.js?v=aprender2'));
assert.ok(sw.includes('assets/i18n/en.json?v=aprender2'));
assert.ok(sw.includes('assets/i18n/he.json?v=aprender2'));
assert.doesNotMatch(app,/station-bar/,'sem barra de botões sem explicação no topo');
assert.match(app,/Object\.entries\(TYPES\)/,'Traduzir e Aprender no menu inicial');
assert.match(app,/tradutor-estado-v1/);
assert.match(app,/explainStatus/);
assert.doesNotMatch(app,/station-resume/,'continuar mora nos cartões, não no topo');
console.log('idioma ok — 34 línguas próprias, Google só fora delas');
