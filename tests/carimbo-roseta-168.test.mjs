import assert from 'node:assert/strict';
import { createProject, setTranslation, rosettaMarkdown } from '../assets/api.js';

// LIC-168: diagnóstico dentro de ZIP barrado carrega o carimbo no
// próprio arquivo — fora do contexto do ZIP, não parece pronta.
const barrado = createProject({ pages: ['Hello world. The blue door is open.'] });
setTranslation(barrado, 0, 'Hello world. The blue door is open.');
barrado.targetLanguage = 'inglês';
barrado.suspectParts = [1];
barrado.pendingRepair = [1];
barrado.verifyFix = { ok: false };
barrado.gateComplete = { complete: false };
const rosetaBarrada = rosettaMarkdown(barrado, { targetLanguage: 'inglês' });
assert.ok(rosetaBarrada.startsWith('# PARCIAL / SUSPEITA — Pedra Roseta'),
  'Roseta barrada abre com carimbo PARCIAL / SUSPEITA');
assert.ok(rosetaBarrada.includes('não é tradução pronta'));
assert.ok(rosetaBarrada.includes('parte(s) suspeita(s): 1'));
assert.ok(rosetaBarrada.includes('reparo pendente: 1'));
assert.ok(rosetaBarrada.includes('Retomar só o que falta'));

// Sem verificação executada também não sai com cara de pronta.
const semVerificacao = createProject({ pages: ['Hello world.'] });
setTranslation(semVerificacao, 0, 'Maitei mundora.');
assert.ok(rosettaMarkdown(semVerificacao, { targetLanguage: 'guarani' })
  .startsWith('# PARCIAL / SUSPEITA — Pedra Roseta'),
  'sem verifyFix, Roseta sai carimbada');

// Veredito suspeito no registro do gate carimba mesmo se a lista
// guardada estiver vazia/velha.
const registroSuspeito = createProject({ pages: ['Hello world.'] });
setTranslation(registroSuspeito, 0, 'Hello world.');
registroSuspeito.verifyFix = { ok: true };
registroSuspeito.suspectParts = [];
registroSuspeito.pendingRepair = [];
registroSuspeito.gateRecords = [{ index: 1, verdict: 'SUSPEITA', reasons: ['cópia'] }];
assert.ok(rosettaMarkdown(registroSuspeito, { targetLanguage: 'guarani' })
  .includes('parte(s) suspeita(s): 1'));

// Rodada conferida e completa: sem carimbo de parcial.
const pronto = createProject({ pages: ['Hello world. The blue door is open.'] });
setTranslation(pronto, 0, 'Maitei mundora. Pe oga rokẽ hovy ojepe\'a.');
pronto.verifyFix = { ok: true };
pronto.suspectParts = [];
pronto.pendingRepair = [];
pronto.gateComplete = { complete: true };
pronto.gateRecords = [{ index: 1, verdict: 'ACEITA', reasons: [] }];
const rosetaPronta = rosettaMarkdown(pronto, { targetLanguage: 'guarani' });
assert.ok(rosetaPronta.startsWith('# Pedra Roseta — original | guarani'));
assert.ok(!rosetaPronta.includes('PARCIAL / SUSPEITA'));

console.log('carimbo-roseta-168 ok');
