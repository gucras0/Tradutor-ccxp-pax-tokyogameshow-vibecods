import assert from 'node:assert';import fs from 'node:fs';
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
assert.match(app,/load\('fase6'\)/,'fase6 conectada');
assert.match(app,/revisorCognatos/);assert.match(app,/load\('local-ia'\)/,'local-ia conectada');
const cdn=fs.readFileSync(new URL('../assets/cdn.js',import.meta.url),'utf8');
assert.match(cdn,/cachedFont/);assert.match(cdn,/tradutor-fontes-v1/,'cache de fontes no aparelho');
assert.match(cdn,/map\(cachedFont\)/);
const man=JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
assert.equal(man.shortcuts.length,1,'atalho PWA único: traduzir (site básico labs55)');
assert.ok(man.shortcuts.every(s=>s.url.includes('atalho=')));
assert.deepEqual(man.shortcuts.map(s=>s.url),['.?atalho=traduzir'],'atalho único Traduzir no site básico');
// Roteamento real: o app lê ?atalho= e abre a tela certa, não a guardada.
assert.match(app,/get\('atalho'\)/,'app lê o atalho da URL');
assert.match(app,/atalho==='traduzir'[^}]*state\.scene=0/,'atalho traduzir abre a cena 0 (KISS)');
assert.match(app,/atalho==='aprender'[^}]*state\.type='aprender'[^}]*state\.scene=4/,'atalho aprender abre Aprender (cena final)');
console.log('conectar ok');
