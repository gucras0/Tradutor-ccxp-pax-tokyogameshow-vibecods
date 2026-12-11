import assert from 'node:assert/strict';
import { registrarLedger, lerLedger, exportarLedger, ledgerEvento, LEDGER_KEY, LEDGER_PROTOCOL_ID, LEDGER_SCHEMA_VERSION, LEDGER_CONSENT_VERSION } from '../assets/ledger-local.js';
import { sanitizeStatEvent } from '../assets/estatisticas.js';
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};};
let s=store(); s.setItem('tradutor-ledger-optin','1');
assert.equal(registrarLedger(s,{tipo:'checkpoint',resultado:'confirmado'},{nav:{}}),true);
const led=lerLedger(s);
assert.equal(led.protocol_id,LEDGER_PROTOCOL_ID);
assert.equal(led.schema_version,LEDGER_SCHEMA_VERSION);
assert.equal(led.consent_version,LEDGER_CONSENT_VERSION);
assert.deepEqual(exportarLedger(s),led);
assert.equal(ledgerEvento({tipo:'intent',protocol_id:'outro'}),null);
assert.equal(ledgerEvento({tipo:'intent',schema_version:99}),null);
assert.equal(ledgerEvento({tipo:'intent',consent_version:99}),null);
// legado sem versões: exportar recusa, registrar migra preservando
s=store(); s.setItem('tradutor-ledger-optin','1');
s.setItem(LEDGER_KEY,JSON.stringify({v:1,site:'tradutor',contadores:{intent:4}}));
assert.equal(exportarLedger(s),null);
assert.equal(registrarLedger(s,{tipo:'intent'},{nav:{}}),true);
assert.equal(lerLedger(s).contadores.intent,5);
assert.equal(exportarLedger(s).consent_version,LEDGER_CONSENT_VERSION);
// Worker: agregado benchmark sem as três versões é recusado inteiro
const base={event:'benchmark-pagina',site:'sala',acao:'clicou-ticket',versao:'labs131',dia:'2026-12-11'};
assert.equal(sanitizeStatEvent(base),null,'sem protocol_id/schema/consent não entra');
assert.equal(sanitizeStatEvent({...base,protocol_id:'campo-v1',schema_version:1}),null,'sem consent_version não entra');
assert.equal(sanitizeStatEvent({...base,protocol_id:'outro',schema_version:1,consent_version:1}),null);
assert.equal(sanitizeStatEvent({...base,protocol_id:'campo-v1',schema_version:99,consent_version:1}),null);
assert.deepEqual(
  sanitizeStatEvent({...base,protocol_id:'campo-v1',schema_version:1,consent_version:1,nome:'x',chave:'sk-x'}),
  {event:'benchmark-pagina',dia:'2026-12-11',site:'sala',protocol_id:'campo-v1',schema_version:1,consent_version:1,acao:'clicou-ticket',versao:'labs131'});
console.log('protocolo-versoes-11189 ok');
