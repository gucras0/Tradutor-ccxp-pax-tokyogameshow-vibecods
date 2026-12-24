import assert from 'node:assert';import{readFileSync,readdirSync,statSync}from'node:fs';import{join}from'node:path';
const walk=d=>readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?walk(p):[p]});
for(const f of walk('tuxmath-js')){const s=readFileSync(f,'utf8');assert.ok(!s.includes('gitlab.com/Afrikalan/tuxmath-js/-/raw'),'raw gitlab quebrado '+f)}
assert.match(readFileSync('tuxmath-js/js/theme.js','utf8'),/cdn\.statically\.io\/gl\/Afrikalan\/tuxmath-js@7b0a32f/);
assert.match(readFileSync('tuxmath-js/game.html','utf8'),/images\/icons\/fireball\.svg/);
console.log('tux-imagens-129 ok');
