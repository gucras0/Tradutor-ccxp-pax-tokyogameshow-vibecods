// FIM-PROVA 1.1.106: números, negação, glossário, nomes — local;
// disclaimer exato; critério da prova de uma página.
import assert from 'node:assert'; import fs from 'node:fs';
import { negationIssues, properNameIssues, proofCheckOnePage,
  SWORN_DISCLAIMER, ONE_PAGE_PROOF_CRITERIA, expertReport } from '../assets/api.js';
// negação que some acusa; negação preservada não
assert.equal(negationIssues('You cannot enter and never return.',
  'Você pode entrar e sempre voltar.').length, 1);
assert.equal(negationIssues('You cannot enter.', 'Você não pode entrar.').length, 0);
assert.equal(negationIssues('Enter now.', 'Entre agora.').length, 0);
// nomes próprios e siglas
assert.ok(properNameIssues('Sir Aldric Vane met the NASA envoy.',
  'O cavaleiro encontrou o enviado.').length >= 2);
assert.equal(properNameIssues('Sir Aldric Vane met the NASA envoy.',
  'Sir Aldric Vane encontrou o enviado da NASA.').length, 0);
// termo de glossário não vira nome cobrado
assert.equal(properNameIssues('The Savage Worlds rules apply.',
  'As regras de Mundos Selvagens valem.',
  [{ original: 'Savage Worlds', translation: 'Mundos Selvagens' }]).length, 0);
// disclaimer exato, fonte única, no laudo
assert.match(SWORN_DISCLAIMER, /não promete fé pública/);
assert.match(SWORN_DISCLAIMER, /Lei nº 14\.195\/2021/);
assert.ok(expertReport({}).includes(SWORN_DISCLAIMER), 'laudo com disclaimer exato');
// prova de uma página: página boa passa nos critérios locais;
// humano/disclaimer são exigidos à parte, sem fingir aprovação
const good = proofCheckOnePage({
  source: '<!-- página 1 -->\nSir Aldric Vane cannot take 2d6 damage or 50 gold. The Seasoned hero never flees.',
  translation: '<!-- página 1 -->\nSir Aldric Vane não pode sofrer 2d6 de dano nem 50 de ouro. O herói Experiente nunca foge.',
  glossary: [{ original: 'Seasoned', translation: 'Experiente' }],
  targetLanguage: 'português brasileiro', page: 1,
  disclaimer: SWORN_DISCLAIMER, auditorComplete: true });
assert.equal(good.ok, true, JSON.stringify(good.checks) + good.issues.join('; '));
const bad = proofCheckOnePage({
  source: '<!-- página 1 -->\nSir Aldric Vane cannot take 50 gold. The Seasoned hero never flees.',
  translation: '<!-- página 1 -->\nO cavaleiro pode pegar o ouro. O herói Calejado sempre foge.',
  glossary: [{ original: 'Seasoned', translation: 'Experiente' }],
  targetLanguage: 'português brasileiro', page: 1 });
assert.equal(bad.ok, false);
for (const id of ['numeros', 'negacoes', 'glossario', 'nomes', 'disclaimer', 'humano'])
  assert.equal(bad.checks.find(c => c.id === id).ok, false, id + ' reprova');
assert.equal(ONE_PAGE_PROOF_CRITERIA.length, 9);
assert.ok(fs.existsSync('docs/prova-uma-pagina.md'), 'critério documentado');
console.log('fim-prova-1195 ok');
