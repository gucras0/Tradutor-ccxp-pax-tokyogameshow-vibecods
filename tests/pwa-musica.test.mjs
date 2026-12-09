// PWA instalável + música restaurada. Rodar: node tests/pwa-musica.test.mjs
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.name && manifest.short_name && manifest.start_url);
const sizes = manifest.icons.map(i => i.sizes);
assert.ok(sizes.includes('192x192') && sizes.includes('512x512'), 'ícones 192+512 p/ instalar');
assert.ok(manifest.icons.some(i => i.purpose === 'maskable'));
for (const i of manifest.icons) { assert.match(i.src, /^assets\/icon-/, i.src); assert.ok(existsSync(new URL(i.src, root)), i.src); }
const index = readFileSync(new URL('index.html', root), 'utf8');
assert.match(index, /rel="manifest"/, 'manifest no head da abertura');
assert.ok(index.length < 10600, 'abertura enxuta com formulário: ' + index.length);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
assert.match(sw, /precache\(true\)/, 'SW pré-cacheia shell/motores/cenas (offline)');
assert.ok(sw.includes("'app'")&&sw.includes('MODULES.map'), 'SW guarda o motor principal para offline');
assert.match(sw, /manifest\.webmanifest/);
// Música: iframe simples, src no gesto ou 3s, recarrega no 1º toque.
const m = await import('../assets/musica.js');
const src=readFileSync(new URL('assets/musica.js',root),'utf8');
assert.match(src,/unMute/);assert.doesNotMatch(src,/\.loadPlaylist|\.cuePlaylist/);
console.log('pwa-musica.test.mjs OK — instalável, música restaurada');

assert.match(src,/getPlayerState/,'watchdog confere estado real');
assert.match(src,/ensurePlaying/,'retoma se pausar');
assert.doesNotMatch(src,/stopWatchdog\(\)[^;]*rolando mudo/);
assert.match(src,/width: 200, height: 200/,'player 200x200 p/ autoplay');
assert.match(src,/allow.*autoplay/,'iframe allow autoplay');
const css=readFileSync(new URL('assets/app.css',root),'utf8');
assert.match(css,/#music-bg iframe\{width:200px;height:200px/,'iframe player 200px p/ autoplay, visual compacto');
console.log('autoplay-pausa.test OK');
assert.match(css,/#dialogue\{[^}]*overflow-y:auto[^}]*touch-action:pan-y/,'diálogo scrolla');assert.doesNotMatch(css,/#credits-end\{position:fixed/,'sem rodapé fixo novo');
// Rodapé compacto: não cobre metade da tela; iframe segue 200x200 p/ autoplay.
import {readFileSync as rf2} from 'node:fs';
const css2=rf2(new URL('../assets/app.css',import.meta.url),'utf8');
assert.match(css2,/#credits-end\{[^}]*max-height:148px/);
assert.match(css2,/#credits-text\{[^}]*overflow-y:auto/);
assert.match(css2,/#music-bg\{[^}]*width:124px/);
assert.match(css2,/#music-bg iframe\{width:200px;height:200px/);
assert.match(css2,/transform:scale\(\.62\)/);
console.log('rodapé compacto OK');
