import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const page=readFileSync(new URL('../funcionalidades.html',import.meta.url),'utf8');
const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
assert.match(page,/botão da união soviética/);
assert.match(page,/href="index\.html\?lang=pt-BR"[^>]*>botão da união soviética<\/a>/);
for(const s of ['Traduzir livro de RPG','Mangá e comic','Legendas','Aprender com o livro','Glossário','Biblioteca local','Revisão e anotações','Leitor e dicionário','Exportar, imprimir e ouvir','IA, chave e IA local','Referência jurídica','Privacidade, acessibilidade, offline'])
  assert.ok(page.includes(s),`sem seção ${s}`);
assert.ok(!/youtube|spotify|iframe|moema|Vygotsky|Piaget/i.test(page),'sem história/música/personagem');
assert.ok(page.lastIndexOf('botão da união soviética')>page.lastIndexOf('Privacidade'),'botão no final');
assert.match(app,/class="uniao-btn" id="uniao-link" href="funcionalidades\.html\?lang=pt-BR">botão da união soviética<\/a>/);
assert.ok(sw.includes('funcionalidades.html'),'SW pré-cacheia a página');
assert.doesNotMatch(app,/station-bar/,'soviet não duplica no topo: mora nos créditos');
assert.match(app,/uniao\.title=dict\.f80/,'botão dos créditos explicado');
console.log('funcionalidades ok');
