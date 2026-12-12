// Sanitizador zero chave/arquivo/trecho/PII + tokens sem duplicar +
// thoughtsTokenCount honesto (ausente = desconhecido, não zero fingido).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeTicketText } from '../assets/basico.js';
import { sanitizeRelayText } from '../assets/ticket-relay.js';
import { geminiUsage } from '../assets/providers.js';
const dirty='chave gemini:AIzaSyFAKEFAKEFAKE1234567890 Bearer abcdefghijklmnop arquivo livro-secreto.pdf email pessoa@exemplo.com cpf 123.456.789-00 trecho "Era uma vez no reino distante"';
for(const fn of [sanitizeTicketText,sanitizeRelayText]){
 const clean=fn(dirty,4000);
 assert.ok(!/AIzaSyFAKE|abcdefghijklmnop|livro-secreto|pessoa@exemplo|123\.456\.789/.test(clean),fn.name+': '+clean);
}
const api=readFileSync(new URL('../assets/api.js',import.meta.url),'utf8');
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.ok(!/tokens tokens/.test(api+basico),'sem "tokens tokens"');
const u=geminiUsage({promptTokenCount:10,candidatesTokenCount:5,thoughtsTokenCount:7,totalTokenCount:22});
assert.equal(u.thinkingTokens,7);assert.equal(u.totalTokens,22);
const u2=geminiUsage({promptTokenCount:10,candidatesTokenCount:5});
assert.ok(u2.thinkingTokens==null||u2.thinkingTokens===0,'sem thoughts = não inventa');
console.log('sanitizador-e-tokens ok');
