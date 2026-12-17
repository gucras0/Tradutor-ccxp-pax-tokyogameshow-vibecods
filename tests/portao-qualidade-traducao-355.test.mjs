// Portão de qualidade da tradução (17/12/2026): tradução neural
// parcialmente traduzida (personagem falando inglês + português
// misturado) não entra na diagramação. Determinístico, sem rede:
// ML/LLM sugere, portão mede, reparo corrige, gate barra.
import assert from 'node:assert/strict';
import { translationQualityGate } from '../assets/translation-quality-gate.js';
import { gatePart } from '../assets/gate.js';
import { qaTranslation } from '../assets/api.js';

const en = 'inglês', pt = 'português brasileiro';

// Mistura fora da lista fechada antiga: go/home passava no QA e no gate.
const mixed = translationQualityGate({
  source: 'I need to go home now before it gets too late for us.',
  translation: 'Preciso go home agora mesmo antes que fique tarde demais para nós.',
  sourceLanguage: en, targetLanguage: pt });
assert.equal(mixed.ok, false, JSON.stringify(mixed));
assert.equal(mixed.reason, 'mixed-language');
assert.equal(mixed.action, 'repair-translation');
assert.ok(mixed.residualSourceRatio > 0);

// Frase inteira copiada no meio de texto traduzido (segmento curto).
const copied = translationQualityGate({
  source: 'The old keeper opened the heavy door. Then he walked into the dark hall slowly.',
  translation: 'O velho guardião abriu a porta pesada. Then he walked into the dark hall slowly.',
  sourceLanguage: en, targetLanguage: pt });
assert.equal(copied.ok, false, JSON.stringify(copied));

// Vazia, marcador interno e truncada grosseira reprovam nomeadas.
assert.equal(translationQualityGate({ source: 'Hello world, this is a test.',
  translation: '', sourceLanguage: en, targetLanguage: pt }).reason, 'empty');
assert.equal(translationQualityGate({ source: 'Hello world, this is a test.',
  translation: 'Olá mundo <<<FONTE>>> isto é um teste.',
  sourceLanguage: en, targetLanguage: pt }).reason, 'internal-marker');
const long = 'The keeper walked through the long corridor and counted every door ' +
  'on both sides while the rain hammered the windows above him all night long. '.repeat(4);
assert.equal(translationQualityGate({ source: long, translation: 'O guardião andou.',
  sourceLanguage: en, targetLanguage: pt }).ok, false);

// Tradução limpa passa; nome próprio e termo de glossário não são resíduo.
const clean = translationQualityGate({
  source: 'Maria opened the blue door and smiled at the keeper.',
  translation: 'Maria abriu a porta azul e sorriu para o guardião.',
  sourceLanguage: en, targetLanguage: pt });
assert.equal(clean.ok, true, JSON.stringify(clean));
const gloss = translationQualityGate({
  source: 'The damage is high.', translation: 'O damage é alto.',
  sourceLanguage: en, targetLanguage: pt,
  glossary: [{ original: 'damage', translation: 'damage' }] });
assert.equal(gloss.ok, true, JSON.stringify(gloss));

// Curto demais para decidir: NÃO PROVADO declarado, não finge aprovação
// nem bloqueia título legítimo.
const short = translationQualityGate({ source: 'Chapter One', translation: 'Capítulo Um',
  sourceLanguage: en, targetLanguage: pt });
assert.equal(short.status, 'nao-provado');
assert.equal(short.ok, true);

// Fiação: gate barra (SUSPEITA) e QA acusa p/ o loop de reparo corrigir
// antes da diagramação — não só na exportação.
const gated = gatePart({ source: 'I need to go home now before it gets too late.',
  translation: 'Preciso go home agora mesmo antes que fique tarde demais.',
  sourceLanguage: en, targetLanguage: pt });
assert.equal(gated.verdict, 'SUSPEITA', JSON.stringify(gated));
const qa = qaTranslation({ start: 1, end: 1,
  source: '<!-- página 1 -->\nI need to go home now before it gets too late for us.',
  translation: '<!-- página 1 -->\nPreciso go home agora mesmo antes que fique tarde demais para nós.' },
  [], { targetLanguage: pt, sourceLanguage: en });
assert.ok(qa.issues.some(i => /mistur|resíduo/i.test(i)), JSON.stringify(qa.issues));

// Homógrafos do português (serve, só, divide, capital, rádio,
// material, natural, decide, gás, metal, ideia, área, face, time,
// once, case) são português correto, não resíduo inglês: a prova do
// PDF real reprovou página limpa por "serve, so" (17/12/2026).
const homographs = translationQualityGate({
  source: 'The layout serves the meaning and only the meaning here today.',
  translation: 'A diagramação serve ao sentido, só ao sentido, e divide ' +
    'o material natural da capital com rádio, gás e metal nesta área.',
  sourceLanguage: en, targetLanguage: pt });
assert.equal(homographs.ok, true, JSON.stringify(homographs));

console.log('portao-qualidade-traducao-355: ok');
