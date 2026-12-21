import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseBubbleTranslation } from '../assets/manga.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// ZIP97 v447: 4p, 151 baloes, 113 sem traducao, 109
// ia-sem-resposta-valida, 3 chamadas. Lote de 48 era tudo-ou-nada:
// resposta com 47 itens ou 1 vazio perdia o lote inteiro.
const parcial = parseBubbleTranslation(JSON.stringify([
  { id: 1, text: 'Ola', type: 'fala' },
  { id: 3, text: 'Tchau', type: 'fala' }]), 3);
ok(parcial && parcial.length === 3, 'resposta parcial nao perde o lote');
ok(parcial[0].text === 'Ola' && parcial[2].text === 'Tchau', 'alinha por id');
ok(parcial[1].text === '', 'faltante fica vazio nomeado, nao inventa');
const comVazio = parseBubbleTranslation(JSON.stringify([
  { text: 'Ola' }, { text: '' }, { text: 'Tchau' }]), 3);
ok(comVazio && comVazio[0].text === 'Ola' && comVazio[2].text === 'Tchau',
  'item vazio nao derruba os outros');
ok(parseBubbleTranslation('sem json', 3) === null, 'sem JSON continua invalido');
ok(parseBubbleTranslation(JSON.stringify([{ text: '' }]), 1) === null,
  'tudo vazio continua invalido');
const manga = readFileSync('assets/manga.js', 'utf8');
ok(manga.includes('reparteLoteInvalido'), 'lote invalido reparte em metades');
ok(manga.includes('"id":N') || manga.includes('\\"id\\"'),
  'prompt pede id de volta para alinhar');
console.log(`zip97-448 ${n}/${n}`);
