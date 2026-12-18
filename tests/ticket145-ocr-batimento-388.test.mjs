// Ticket #145 (v1.1.388): revista 521p na v1.1.387, OCR rodando
// ~67s sem página pronta e tela parada em "Lendo página
// escaneada" — parece travado. Carregar motor/1ª página não tinha
// batimento de progresso (mangá já tinha heartbeat).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ocrHeartbeatText } from '../assets/manga.js';

const t = ocrHeartbeatText({ phase: 'carregando-motor', page: 0,
  done: 0, total: 521, elapsedMs: 67000 });
assert.match(t, /67s/, 'relógio visível na etapa');
assert.match(t, /motor/i, 'nomeia o que está carregando');
assert.match(ocrHeartbeatText({ phase: 'reconhecendo', page: 1,
  done: 0, total: 521, elapsedMs: 30000 }), /página 1/, 'nomeia a página');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /phase: 'carregando-motor'/, 'setup emite fase');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /ocrHeartbeatText/, 'tela usa o batimento');
assert.match(basico, /setInterval/, 'relógio anda sem página pronta');
console.log('ticket145 ocr batimento: ok');
