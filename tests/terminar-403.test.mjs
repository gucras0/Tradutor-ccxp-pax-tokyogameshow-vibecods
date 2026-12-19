import test from 'node:test'; import assert from 'node:assert/strict';
import { gateParts, verifyFixFailed, deliveredExportReady, finalReadyDecision, stampDeliveredArtifacts } from '../assets/gate.js';
import { validateCoverEditorial, planCoverComposition } from '../assets/editorial-g123.js';
import { paginaImpossivel44 } from '../assets/patch-394.js';
import { createZip, verifyZipEntries } from '../assets/zip.js';
import { sanitizeTicketText } from '../assets/basico.js';
import { sanitizeRelayText } from '../assets/ticket-relay.js';
import { sanitizeLogText } from '../assets/terminal.js';

test('NEUTRA não vaza p/ vizinha', () => {
  const parts = [{source:'Hello world this is text',translation:'Hello world this is text'},{source:'',translation:''}];
  const r = gateParts(parts, {neutralIndexes:[1], targetLanguage:'pt'});
  assert.notEqual(r[0].verdict, 'NEUTRA'); assert.equal(r[1].verdict, 'NEUTRA');
});
test('verifyFix inconsistente barra', () => {
  assert.equal(verifyFixFailed({ok:true, missingParts:[1]}), true);
  assert.equal(verifyFixFailed({ok:true, pendingRepair:[2]}), true);
  assert.equal(verifyFixFailed({ok:true, issues:[]}), false);
});
test('p44 FAIL nunca Pronto', () => {
  assert.match(paginaImpossivel44({classificacao:'FAIL',unicode:'PASS',capa:'PASS',rtl:'PASS',pdfReaberto:'PASS',fingerprint:'PASS',gate:'PASS'}), /Pronto=NAO/);
  assert.match(paginaImpossivel44({classificacao:'PASS',unicode:'PASS',capa:'PASS',rtl:'PASS',pdfReaberto:'PASS',fingerprint:'PASS',gate:'PASS'}), /Pronto=SIM/);
});
test('capa confiança null barra e plano sem ops de desenho', () => {
  const ir = {width:1000,height:1400,art:{preserved:true},blocks:[{id:'t',role:'title',x:100,y:100,w:800,h:120,text:'Title',translation:'Título',confidence:null}]};
  assert.equal(validateCoverEditorial(ir).ok, false);
  const plan = planCoverComposition({...ir, blocks:[{...ir.blocks[0],confidence:0.2}]});
  assert.equal(plan.ok,false); assert.equal(plan.ops.some(o=>o.type==='draw-text'||o.type==='clean-region'),false);
});
test('ZIP CRC: byte corrompido barra; duplicado/inseguro barra na criação', () => {
  const zip = createZip([{name:'a.txt',data:'hello world'}]);
  const bad = Uint8Array.from(zip); bad[40] ^= 0xff;
  assert.throws(()=>verifyZipEntries(bad,['a.txt']), /CRC|corromp/i);
  assert.throws(()=>createZip([{name:'a.txt',data:'1'},{name:'a.txt',data:'2'}]), /duplic/i);
  assert.throws(()=>createZip([{name:'../evil.txt',data:'1'}]), /insegur/i);
});
test('sanitizadores removem Together/Bedrock/Vertex/prefixos novos, SHA rotulado fica', () => {
  const together='a'.repeat(64), sha='b'.repeat(64);
  for (const fn of [sanitizeTicketText, sanitizeRelayText, sanitizeLogText]) {
    assert.ok(!fn('chave '+together).includes(together), fn.name);
    assert.ok(!fn('ABSK'+'Ab1+/='.repeat(8)).includes('ABSK'), fn.name);
    assert.ok(!fn('ya29.'+'Ab1-_.'.repeat(8)).includes('ya29.'), fn.name);
    assert.ok(!fn('kimi:abc.def.ghi').includes('abc.def'), fn.name);
    assert.ok(fn('commit '+sha).includes(sha), fn.name+' sha');
  }
});
test('finalReady: diagnostic/parcial/complete false barra', () => {
  const data=new TextEncoder().encode('hello');
  const out={name:'x.txt',data,diagnostic:true,complete:false};
  stampDeliveredArtifacts(out,[out]);
  assert.equal(finalReadyDecision({outs:[out]}).ready,false);
});
import { mergeWavParts } from '../assets/local-ia.js';
import { parsePastedKeys, mergePastedKeys, cleanForm } from '../assets/basico.js';
test('WAV fundido: um cabeçalho, dados dos dois trechos', () => {
  const wav = n => { const b=new Uint8Array(44+n),v=new DataView(b.buffer);
    b.set([82,73,70,70],0); v.setUint32(4,36+n,true); b.set([87,65,86,69,102,109,116,32],8);
    v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
    v.setUint32(24,24000,true); v.setUint32(28,48000,true); v.setUint16(32,2,true); v.setUint16(34,16,true);
    b.set([100,97,116,97],36); v.setUint32(40,n,true); b.fill(7,44); return b; };
  const merged = mergeWavParts([wav(100), wav(50)]);
  assert.equal(merged.length, 44+150);
  assert.equal(new DataView(merged.buffer).getUint32(40,true), 150);
});
test('colar chaves: espaço/rótulo/dedup prefixo; cleanForm modelo local', () => {
  const r = parsePastedKeys('gemini:AIzaSyA1234567890abcdef qwen:sk-1234567890abcdef');
  assert.equal(r.keys.length, 2); assert.ok(r.keys.every(k=>!k.includes(' ')));
  assert.equal(parsePastedKeys('CHAVE=sk-proj-1234567890abcdefghij').keys.length, 1);
  assert.equal(mergePastedKeys(['sk-1234567890abcdef'], 'qwen:sk-1234567890abcdef').added, 0);
  assert.equal(cleanForm({localModelOn:true,localModelId:'x'}).localModelId, 'x');
});
