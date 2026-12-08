// Função removida do Tradutor por decisão do autor (08/12/2026):
// escola/partida/Minetest/voxel vivem na Sala separada. Este teste
// guarda a ausência no caminho principal.
import assert from 'node:assert';import fs from 'node:fs';
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
assert.ok(!app.includes('renderMatch')&&!app.includes('iaLabsOn')&&!app.includes('teacherKey'),'sem escola/partida/IA Labs jogo');
assert.ok(!sw.includes("'partida'")&&!sw.includes("'voxel'"),'SW sem partida/voxel');
assert.ok(app.includes('reserveKey'),'chave reserva opcional existe');
console.log('sem-escola-partida ok');
