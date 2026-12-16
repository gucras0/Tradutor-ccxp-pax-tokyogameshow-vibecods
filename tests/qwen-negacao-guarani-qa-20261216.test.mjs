// Qwen 16/12/2026: negação guarani existia no detector, mas a
// integração pelo qaTranslation com origem automática (língua
// não declarada) desligava o lado guarani: tradução certa
// acusava "acrescentada" e negação perdida não acusava nada.
// Falante guarani continua sendo quem prova sentido; aqui é
// detector determinístico não calando nem acusando falso.
import assert from 'node:assert/strict';
import { qaTranslation, negationIssues } from '../assets/api.js';

const qa = (source, translation, options) => qaTranslation(
  { start: 1, end: 1, source, translation: '<!-- página 1 --> ' + translation },
  [], options).issues.filter(i => /Negação/.test(i));

// Origem guarani não declarada: certa não acusa, perdida acusa.
assert.deepEqual(qa('Che ndajapói.', 'Eu não faço.',
  { targetLanguage: 'português brasileiro' }), [],
  'guarani certo sem sourceLanguage não acusa acrescentada');
assert.equal(qa('Che ndajapói.', 'Eu faço.',
  { targetLanguage: 'português brasileiro' }).length, 1,
  'negação guarani perdida acusa mesmo sem sourceLanguage');
assert.deepEqual(qa('Nañohêi.', 'Nós não extraímos.',
  { targetLanguage: 'português brasileiro' }), [],
  'forma nasal com ñ também liga o detector');
assert.equal(qa('Ani reho távappe.', 'Vá à cidade.',
  { targetLanguage: 'português brasileiro' }).length, 1,
  'ani proibitivo perdido acusa');

// Com língua declarada continua igual (não regrediu).
assert.deepEqual(qa('Che ndajapói.', 'Eu não faço.',
  { sourceLanguage: 'guarani', targetLanguage: 'português brasileiro' }), []);
assert.equal(qa('I will not do it.', 'Ajapóta.',
  { sourceLanguage: 'inglês', targetLanguage: 'guarani' }).length, 1,
  'inglês -> guarani sem circunfixo acusa');
assert.deepEqual(qa('I will not do it.', "Ndajapomo'ãi.",
  { targetLanguage: 'guarani' }), [],
  'futuro guarani com puso conta como negação preservada');

// Guarda contra falso positivo: verbo português em na-/no-...i
// não vira negação guarani por semelhança de forma.
assert.deepEqual(negationIssues('Eu naveguei e nomeei o barco.',
  'I sailed and named the boat.', { targetLanguage: 'inglês' }), [],
  'naveguei/nomeei não são circunfixo guarani');
assert.deepEqual(qa('Nde róga iporã.', 'Sua casa é bonita.',
  { targetLanguage: 'português brasileiro' }), [],
  'afirmativo guarani não acusa');

console.log('qwen-negacao-guarani-qa-20261216 ok');
