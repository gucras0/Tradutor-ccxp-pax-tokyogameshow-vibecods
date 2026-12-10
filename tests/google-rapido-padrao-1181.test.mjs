import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const prov=readFileSync('assets/providers.js','utf8'), api=readFileSync('assets/api.js','utf8');
assert.ok(prov.includes("defaultModel: 'gemini-3.5-flash-lite'"),'flash-lite padrão, não pro');
assert.ok(api.includes('streamGenerateContent?alt=sse'),'streaming');
assert.ok(api.includes('Responda só com a tradução'),'saída limpa');
assert.ok(!/serviceTier|priority.*tier/i.test(api),'sem fila prioritária cara por padrão');
console.log('google rápido padrão ok');
