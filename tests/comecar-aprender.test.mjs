// Botão “Começar a aprender”: sem chave, sem tema e com IA local.
// Antes ele só mudava um aviso fora da vista no Android (parecia não
// fazer nada), ignorava a IA local já carregada e mandava voltar de
// tela para escrever o tema.
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const start = app.slice(app.indexOf('async function startLearn()'), app.indexOf('function renderLearnCard()'));
assert.ok(start.includes("if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey)"), 'IA local sem chave também começa');
assert.ok(start.includes('showStatus('), 'aviso visível com rolagem até ele');
assert.ok(!start.includes("state.status='Para aprender"), 'sem aviso escondido fora da tela');
assert.ok(start.includes('Falta o tema: escreva o que você quer aprender no cartão Aprender abaixo'), 'sem tema explica onde escrever');
assert.ok(start.includes('if(state.learn.busy)'), 'aperto duplo não dispara duas vezes');
assert.ok(start.includes('sem as perguntas do diagnóstico'), 'resposta vazia da IA é erro explicado, não tela morta');
const ask = app.slice(app.indexOf('async function learnAsk'), app.indexOf('async function saveGraph'));
assert.ok(ask.includes('state.localAsk?await state.localAsk(prompt)'), 'diagnóstico usa a IA local carregada');
const card = app.slice(app.indexOf("if(L.phase==='inicio')"), app.indexOf("if(L.phase==='diagnostico')"));
assert.ok(card.includes("topic.placeholder='Tema"), 'campo de tema na tela final');
assert.ok(card.includes("goal.placeholder='Seu objetivo"), 'campo de objetivo na tela final');
assert.ok(app.includes("if(falhou)document.querySelector('.status-card')"), 'erro nas ações do Aprender rola até o aviso');
console.log('comecar-aprender ok — aviso visível, tema na tela final, IA local aceita');
