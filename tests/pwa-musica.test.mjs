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
for (const i of manifest.icons) assert.match(i.src, /workers\.dev\/icons\/icon-/, i.src);
const index = readFileSync(new URL('index.html', root), 'utf8');
assert.match(index, /rel="manifest"/, 'manifest no head da abertura');
assert.ok(index.length < 2600, 'abertura segue ~2KB: ' + index.length);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
assert.match(sw, /addAll\(SHELL\)/, 'SW pré-cacheia shell/manifest/ícones');
assert.match(sw, /manifest\.webmanifest/);
// Música: iframe simples, src no gesto ou 3s, recarrega no 1º toque.
const m = await import('../assets/musica.js');
const src=readFileSync(new URL('assets/musica.js',root),'utf8');
assert.match(src,/unMute/);assert.doesNotMatch(src,/\.loadPlaylist|\.cuePlaylist/);
console.log('pwa-musica.test.mjs OK — instalável, música restaurada');
