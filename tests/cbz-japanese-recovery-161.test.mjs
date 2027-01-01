import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JP_RECOVERY_REV, mangaPageCacheIdentity,
  cacheLeituraValido } from '../assets/checkpoint-desenho.js';
assert.equal(JP_RECOVERY_REV,'jp-recovery-v2');
const id=mangaPageCacheIdentity({name:'p.jpg',size:1},'job');
assert.equal(id.jpRecoveryRev,'jp-recovery-v2');
assert.equal(cacheLeituraValido({pageIdentity:id,bubbles:[]},id),true);
assert.equal(cacheLeituraValido({pageIdentity:{...id,jpRecoveryRev:'jp-recovery-v1'},bubbles:[]},id),false);
assert.equal(cacheLeituraValido({pageIdentity:{name:'p.jpg',size:1,scope:'job'},bubbles:[]},id),false,
  'cache anterior sem rev invalida sem apagar');
const manga=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
const redeAntes=manga.indexOf('rede-balao-releitura pagina=');
const traducao=manga.indexOf('translate_batches=');
assert.ok(redeAntes>0 && traducao>redeAntes,'releitura antes traducao/desenho');
assert.match(manga,/rede-balao-qc-final/);
console.log('cbz-japanese-recovery-161 ok');
