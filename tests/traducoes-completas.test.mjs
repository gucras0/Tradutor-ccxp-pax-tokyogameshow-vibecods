import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { LANGUAGES } from '../assets/idioma.js';

// Seletor: português, guarani em segundo, inglês em terceiro
assert.deepEqual(LANGUAGES.slice(0, 3).map(l => l.code), ['pt-BR', 'gn', 'en']);

// Interface inteira traduzida: fonte pt com as chaves novas (x*) e
// cada uma das outras 36 línguas com exatamente as mesmas chaves,
// sem vazio e sem copiar o português (nome próprio à parte).
const keys = JSON.parse(readFileSync(new URL('../assets/i18n/keys.json', import.meta.url), 'utf8'));
const xKeys = Object.keys(keys).filter(k => /^[xy]\d+$/.test(k));
assert.ok(xKeys.length >= 430, `chaves novas da interface: ${xKeys.length}`);
for (const { code } of LANGUAGES) {
  if (code === 'pt-BR') continue;
  const dict = JSON.parse(readFileSync(new URL(`../assets/i18n/${code}.json`, import.meta.url), 'utf8'));
  const devKeys = Object.keys(keys).filter(k => /^basico(4[9]|[5-9]\d|\d{3,})$/.test(k)); // desenvolvimento pt/en; total no fechamento
  assert.deepEqual(Object.keys(dict).sort(), Object.keys(keys).filter(k => code === 'en' || !devKeys.includes(k)).sort(), `chaves de ${code}`);
  for (const k of xKeys) assert.ok(dict[k]?.trim(), `${code}.${k} vazio`);
  // Igual ao português só nome próprio/formato/cognato curto
  // (Markdown ZIP, Zoom +, es: página…): frase longa igual é resto
  // sem traduzir e reprova.
  const longas = xKeys.filter(k => dict[k] === keys[k] && keys[k].length > 45 && !keys[k].startsWith('URL oficial'));
  assert.deepEqual(longas, [], `${code}: frases longas iguais ao pt (${longas.join(',')})`);
}

// O mapa pt→tradução usa a fonte inteira (keys.json), não só rótulos,
// e placeholder/title/aria-label/alt também traduzem.
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const idioma = readFileSync(new URL('../assets/idioma.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(app, /loadSourceLabels/);
assert.match(app, /\{\.\.\.PT_LABELS,\.\.\.source\}/);
assert.match(idioma, /keys\.json\?v=\$\{version\}/);
assert.match(idioma, /\['placeholder','title','aria-label','alt'\]/);
assert.ok(sw.includes("'keys'")&&sw.includes('assets/i18n/${code}.json'), 'SW guarda a fonte pt para offline');
console.log(`traduções completas ok — ${Object.keys(keys).length} chaves × 37 línguas, guarani em segundo`);
