import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('CSP sem websocket (app não usa) e Spotify só link, sem player',()=>{
 const idx=read('index.html');
 assert.ok(!/connect-src[^"]*\bws:/.test(idx),'connect-src sem ws:');
 assert.ok(!idx.includes('open.spotify.com/embed'),'sem embed do Spotify');
});

test('Spotify/música/capas/reparar traduzem; aria sem português solto',()=>{
 const app=read('assets/app.js');
 assert.ok(app.includes("'spotify-link'")&&app.includes("t('playlist'"));
 assert.ok(app.includes("t('musicToggle'")&&app.includes("t('coversToggle'")&&app.includes("t('repairCache'"));
 assert.ok(!app.includes("aria-label','Língua')"));
 const keys=JSON.parse(read('assets/i18n/keys.json'));
 for(const k of ['musicToggle','coversToggle','repairCache','ariaImportPack','ariaLocalOnly','ariaTeacherParams'])assert.ok(keys[k],k);
 for(const f of readdirSync(new URL('../assets/i18n',import.meta.url)).filter(f=>f.endsWith('.json')&&f!=='keys.json')){
  const d=JSON.parse(read('assets/i18n/'+f));
  for(const k of ['musicToggle','coversToggle','repairCache','ariaImportPack','ariaLocalOnly','ariaTeacherParams'])assert.ok(d[k],f+' '+k);
 }
});
