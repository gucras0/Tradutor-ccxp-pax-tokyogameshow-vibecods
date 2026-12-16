import assert from 'node:assert';
import fs from 'node:fs';
import { FILE_GUIDE, TUTORIALS, DEAD_SEA, validGithubUser, githubUserFromApi } from '../assets/guia.js';
import { buildTicket } from '../assets/basico.js';
const V = JSON.parse(fs.readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
// guia: mais leve marcado e primeiro; scan pesado avisado; docx honesto
assert.equal(FILE_GUIDE[0].lightest, true);
assert.match(FILE_GUIDE[0].ext, /\.txt/);
assert.ok(FILE_GUIDE.find(f=>/scan/.test(f.ext)).pt.includes('OCR'));
assert.ok(FILE_GUIDE.find(f=>/docx/.test(f.ext)).pt.includes('Não entram direto'));
assert.match(DEAD_SEA.pt, /\[lacuna\]/); assert.match(DEAD_SEA.pt, /juramentado/);
// tutoriais em todas as opções, pt+en completos
const ids = TUTORIALS.map(t=>t.id);
for (const need of ['arquivo','referencia','chave','lingua','juramentado','avancado','previa','missao','ticket','musica'])
  assert.ok(ids.includes(need), 'tutorial '+need);
for (const t of TUTORIALS) { assert.ok(t.pt.length && t.en.length, t.id);
  assert.ok(!t.en.join(' ').includes('Toque'), 'en sem pt vazando '+t.id); }
assert.ok(TUTORIALS.find(t=>t.id==='chave').pt.join(' ').includes('sem cartão'));
assert.ok(TUTORIALS.find(t=>t.id==='chave').pt.join(' ').includes('AQ.'));
// GitHub honesto: validação + resposta pública, sem fingir sessão
assert.ok(validGithubUser('gucras0')); assert.ok(!validGithubUser('-x'));
assert.ok(!validGithubUser('a b')); assert.ok(!validGithubUser('x'.repeat(40)));
assert.equal(githubUserFromApi({login:'gucras0',avatar_url:'https://avatars.githubusercontent.com/u/1'},'gucras0').login,'gucras0');
assert.equal(githubUserFromApi({login:'outro'},'gucras0'), null);
assert.equal(githubUserFromApi({login:'gucras0',avatar_url:'https://evil.example/x'},'gucras0').avatar,'');
const guia = fs.readFileSync(new URL('../assets/guia.js', import.meta.url),'utf8');
assert.ok(guia.includes('conta conferida neste aparelho'));
assert.ok(!guia.includes('logado no GitHub ✓'));
// ticket leva usuário conferido, rejeita lixo
assert.ok(buildTicket({githubUser:'gucras0'}).body.includes('GitHub: @gucras0'));
assert.ok(!buildTicket({githubUser:'x; rm -rf'}).body.includes('rm -rf'));
const index = fs.readFileSync(new URL('../index.html', import.meta.url),'utf8');
assert.ok(Buffer.byteLength(index) < 11950); assert.ok(index.includes('v' + V));
console.log('guia-tutoriais-github-1.1.56 ok');
