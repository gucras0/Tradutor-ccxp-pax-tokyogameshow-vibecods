// 1.1.126 (Gustavo: "nesse negócio de tradução juramentada, coloque
// também a opção espelho da ONU"): o checkbox saiu do Avançado
// recolhido e foi pra tela principal, logo abaixo da Juramentada.
// Motor já combinava diplomatic + swornPageNumbers; padrão desligado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanForm } from '../assets/basico.js?v=1.1.304';
const index = readFileSync('index.html', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
const jur = index.indexOf('id="juramentado"');
const onu = index.indexOf('id="diplomatico"');
const adv = index.indexOf('id="avancado"');
assert.ok(jur >= 0 && onu > jur, 'espelho ONU logo depois da juramentada');
assert.ok(onu < adv, 'espelho ONU fora do Avançado recolhido');
assert.ok(index.includes('Espelho ONU (original|tradução)'), 'rótulo diz o que sai');
assert.equal((index.match(/id="diplomatico"/g) || []).length, 1, 'um checkbox só, sem duplicar estado');
assert.ok(Buffer.byteLength(index) < 12500, 'index enxuto: ' + Buffer.byteLength(index)); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
// Fiação: opção chega ao motor junto da juramentada nas rotas de PDF.
assert.ok(basico.includes("diplomatic: $('diplomatico').checked"), 'opção chega ao motor');
assert.ok(basico.includes("diplomatic: true, swornPageNumbers: $('juramentado').checked"),
  'texto juramentado + espelho combinam');
assert.ok(basico.includes("swornPageNumbers: $('juramentado').checked, diplomatic: $('diplomatico').checked"),
  'livro juramentado + espelho combinam');
// Guardado no formulário, padrão desligado (não liga sozinho).
assert.equal(cleanForm({ diplomatic: true }).diplomatic, true);
assert.equal(cleanForm({}).diplomatic, false, 'padrão desligado');
assert.ok(basico.includes("$('diplomatico').checked = form.diplomatic"), 'restaura do guardado');
console.log('espelho-onu-juramentada-11125 ok');
