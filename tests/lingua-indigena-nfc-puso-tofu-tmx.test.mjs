import assert from 'node:assert';import fs from 'node:fs';
import {normalizeText,segmentId} from '../assets/memoria.js';
import {exportTmx,parseTmx,exportTbx,parseTbx} from '../assets/interop.js';
import {tofuChars,safeText,hyphenationPoints} from '../assets/layout.js';
// NFC: NFD (e+til combinante) casa com NFC na memória
const nfd='Avan\u0303e\u0303\u1ebd',nfc=nfd.normalize('NFC');
assert.equal(normalizeText(nfd),normalizeText(nfc));
assert.equal(segmentId(nfd,'gn'),segmentId(nfc,'gn'));
// Puso: variantes (ʼ ʻ ’ `) casam como o mesmo glotal
for(const p of ['ʼ','ʻ','’','`'])assert.equal(normalizeText(`ava${p}e`),normalizeText("ava'e"),p);
// TMX: sai NFC, puso canônico, ida-e-volta sem perder guarani
const tmx=exportTmx([{source:'Hello',translation:nfd+" avaʼe"}],{sourceLang:'en',targetLang:'gn'});
assert.ok(tmx.includes(nfc),"TMX em NFC");assert.ok(!tmx.includes('ʼ'),'puso canônico no TMX');
const back=parseTmx(tmx);assert.equal(back[0].translation,`${nfc} ava'e`);
// TBX glossário: idem, e glossário/memória só locais (sem rede no módulo)
const tbx=exportTbx([{original:'soul',translation:nfd}],{targetLang:'gn'});
assert.equal(parseTbx(tbx)[0].translation,nfc);
const interop=fs.readFileSync(new URL('../assets/interop.js',import.meta.url),'utf8');
assert.doesNotMatch(interop,/fetch\(|XMLHttpRequest|sendBeacon/,'glossário/TMX sem rede: só local');
// Tofu: guarani/sumério fora do WinAnsi é listado, não some calado
assert.ok(tofuChars('g\u0303 ẽ ĝ š').length>=3);
assert.deepEqual(tofuChars('texto simples ã ç é'),[]);
assert.equal(safeText('e\u0303'),safeText('ẽ'.normalize('NFC')));
// Hifenização guarani não parte puso nem dígrafo
for(const w of ["avañe'ẽ","mba'eporã","ñandejára"])for(const pt of hyphenationPoints(w,'gn'))
 assert.ok(!["'"].includes(w[pt-1])&&!["'"].includes(w[pt]),`puso intacto em ${w}`);
console.log('lingua-indigena-nfc-puso-tofu-tmx ok');
