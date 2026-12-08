// Varredura dos botões principais: um caminho amarelo por tela e o
// secundário recolhido em “Mais opções” (nada some, só sai da frente).
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
assert.ok(app.includes('const moreOptions='), 'recolhido num toque só');
for (const label of [
  'Mais opções: prévia, estimativa, testar chave, só diagramar, tipo e exemplo',
  'Mais opções: entrar na IA pelo chat',
  'Mais opções: biblioteca, privacidade e acessibilidade',
  'Mais opções do livro: audiolivro, leitor, revisão e ferramentas',
  'Mais opções: oficina de legendas',
  'Mais opções: IA local sem chave e transcrever áudio',
  'Mais opções do Aprender: revisar, flashcards, prova, grafo e diagramas',
]) assert.ok(app.includes(label), label);
assert.ok(app.includes("keyCard.append(el('strong','Automação completa com chave de API (opcional)')"), 'chave visível na tela da IA');
assert.ok(app.includes('apiKeyField')&&!app.includes("'IA da chave'"), 'um campo só de API, empresa detectada, sem várias opções');
assert.ok(app.includes("MP3 pronto e baixado.'}catch(e){state.status=e.message}render()},'secondary')"), 'MP3 secundário');
// IA local já carregada não é recusada nas ações do Aprender/anotações
assert.ok(!/if\(!state\.apiKey\)throw/.test(app), 'sem recusa só por falta de chave');
assert.ok(app.includes('state.localAsk?await state.localAsk(prompt)'), 'IA local usada de verdade');
assert.ok(css.includes('.more-options>summary'), 'resumo grande e tocável no Android');
assert.ok(app.includes('Traduzir — o livro sai na outra língua'), 'botão único na tela inicial');
assert.ok(app.includes("$('next').hidden=state.scene===0"), 'sem Continuar competindo na tela inicial');
assert.ok(app.includes('Carga de treinamento: referências, glossário e pares bilíngues'),'glossário/referências na primeira página');
assert.ok(app.includes("role:'referencia'})));render()};"),'upload de referência marca Referência');
console.log('botoes-principais ok — um caminho por tela, secundário recolhido');
