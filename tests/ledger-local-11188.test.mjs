import assert from 'node:assert/strict';
import {registrarLedger,lerLedger,ledgerEvento,ledgerLigado,apagarLedger,LEDGER_KEY} from '../assets/ledger-local.js';
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};};
// desligado por padrão: nada grava
let s=store(); assert.equal(registrarLedger(s,{tipo:'intent'}),false); assert.equal(s.m.has(LEDGER_KEY),false);
// DNT/GPC mandam mesmo com opt-in
s=store(); s.setItem('tradutor-ledger-optin','1');
assert.equal(registrarLedger(s,{tipo:'intent'},{nav:{doNotTrack:'1'}}),false);
assert.equal(registrarLedger(s,{tipo:'intent'},{nav:{globalPrivacyControl:true}}),false);
assert.equal(ledgerLigado({store:s,nav:{doNotTrack:'yes'}}),false);
// opt-in ligado: intent/outcome/pending/checkpoint contam, sem conteúdo
for(const ev of [{tipo:'intent'},{tipo:'outcome',resultado:'ok'},{tipo:'outcome',resultado:'429'},{tipo:'pending',resultado:'pendente'},{tipo:'checkpoint',resultado:'confirmado'},{tipo:'checkpoint',resultado:'erro'}])
  assert.equal(registrarLedger(s,ev,{nav:{}}),true,JSON.stringify(ev));
const led=lerLedger(s);
assert.deepEqual(led.contadores,{intent:1,'outcome:ok':1,'outcome:429':1,'pending:pendente':1,'checkpoint:confirmado':1,'checkpoint:erro':1});
assert.equal(JSON.stringify(led).includes('conteudo'),false);
// allowlist: campo extra descartado, tipo/resultado fora da lista não entra
const evLimpo=ledgerEvento({tipo:'intent',conteudo:'segredo',chave:'x',id:'1'}); assert.equal(evLimpo.tipo,'intent'); assert.equal('conteudo' in evLimpo||'chave' in evLimpo||'id' in evLimpo,false);
assert.equal(ledgerEvento({tipo:'conversa'}),null);
assert.equal(ledgerEvento({tipo:'outcome',resultado:'texto livre'}).resultado,undefined);
assert.equal(registrarLedger(s,{tipo:'intent',conteudo:'segredo'},{nav:{}}),true);
assert.equal(JSON.stringify(lerLedger(s)).includes('segredo'),false);
// apagável
assert.equal(apagarLedger(s),true); assert.deepEqual(lerLedger(s).contadores,{});
console.log('ledger-local-11188 ok');
