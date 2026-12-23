import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyMangaBubbleType, planMangaRedraw, mangaFooterReserveRect, fitMangaSpeechExactAnchor } from '../assets/manga.js';
import { registroQuemTrabalhouAudit } from '../assets/modelo-local.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Parcial13 v424 balao 6: respiracao desenhada ハァ…ハァ… virou
// fala em nota sobre o rosto com residuo. E som/mimese: JBC
// asterisco+rodape, arte intacta, sem residuo barrando Pronto.
test('parcial13 balao 6: respiracao kana e onomatopeia JBC', () => {
  const b = { text: 'ハァ…ハァ…ハァ…', translation: 'Haf... haf... haf...', type: 'fala' };
  assert.equal(classifyMangaBubbleType(b), 'onomatopeia');
  const plan = planMangaRedraw({ ...b, type: 'onomatopeia', confidence: 95,
    bbox: { x0: 847, y0: 831, x1: 950, y1: 1724 } },
    { pageWidth: 1179, pageHeight: 1724, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'note');
  assert.equal(plan.reason, 'onomatopeia-asterisco-rodape');
  // Fala lexical nao vira onomatopeia.
  assert.equal(classifyMangaBubbleType({ text: 'おい!!新しい霧舟を出せ!!', translation: 'Ei!! Mandem substituir a Névoa!', type: 'fala' }), 'fala');
  assert.equal(classifyMangaBubbleType({ text: 'ハハハ!!', translation: 'Hahaha!!', type: 'fala' }), 'fala');
});

// Parcial13 balao 13: fala no fim da pagina virou nota porque a
// faixa de rodape reservada (largura inteira) bloqueava pintura e
// limpeza, mesmo com o texto do rodape so no canto esquerdo.
test('parcial13 balao 13: rodape reserva so o texto, fala pinta no lugar', () => {
  const footer = { x: 0, y: 1590, width: 1179, height: 134, size: 21, lineH: 27,
    lines: [{ marker: '*1', text: '*1 Grrr', x: 21, y: 1610, width: 1137 },
            { marker: '*4', text: '*4 Tum tum tum tum', x: 21, y: 1690, width: 1137 }] };
  const measure = (t, size) => t.length * size * 0.55;
  const rect = mangaFooterReserveRect(footer, measure);
  assert.ok(rect.width < 400, 'reserva encolhe ao texto: ' + rect.width);
  assert.equal(rect.y, 1590);
  // Ancora exata do balao 13 cabe sem colidir com a reserva real.
  const fit = fitMangaSpeechExactAnchor(
    { x: 566, y: 1564, width: 101, height: 160 },
    'Ei!! Mandem substituir a "Névoa"!', 1179, 1724, [rect], measure,
    { anchor: { x: 566, y: 1564, width: 101, height: 160 } });
  assert.ok(fit, 'fala cabe na ancora exata sem nota');
  assert.match(read('assets/manga.js'), /mangaFooterReserveRect\(footerReserve/);
});

test('quem trabalhou: escolhido nao usado fica nomeado', () => {
  const r = registroQuemTrabalhouAudit({ provider: 'gemini', model: 'gemini-3.5-flash-lite',
    localOn: true, localModelId: 'smollm2-360m', parts: [] });
  assert.equal(r.modeloLocal.usadoDeVerdade, false);
  assert.equal(r.modeloLocal.estado, 'escolhido-nao-usado');
  assert.match(r.quemTrabalhou.join(' '), /gemini\/gemini-3\.5-flash-lite trabalhou/);
  assert.match(r.quemTrabalhou.join(' '), /smollm2-360m escolhido, nao usado/);
  const r2 = registroQuemTrabalhouAudit({ provider: 'gemini', model: 'x',
    localOn: true, localModelId: 'smollm2-360m',
    parts: [{ origin: 'local-llm', translationModel: 'smollm2-360m' }] });
  assert.equal(r2.modeloLocal.estado, 'usado');
  assert.equal(read('versao.txt').trim(), '1.1.488');
});

import { Sha256Incremental, sha256ArquivoEmFluxo } from '../assets/sha256-incremental.js';
import { estadoCacheHyMt3, HY_MT3_PINOS } from '../assets/modelo-local.js';
test('Hy tela branca 100%: SHA-256 em fluxo, memoria fixa', async () => {
  const enc = new TextEncoder();
  const h = new Sha256Incremental();
  h.update(enc.encode('ab')); h.update(enc.encode('c'));
  assert.equal(h.hex(), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(await sha256ArquivoEmFluxo(new Blob(['abc'])),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const worker = read('assets/hy-mt3-worker.js');
  assert.doesNotMatch(worker, /\.arrayBuffer\(\)/);
  assert.match(worker, /conferirPinadoEMontarManifesto/); // v453 passada unica pinado+manifesto
  assert.match(worker, /ja-baixado-conferindo-hash/);
  assert.match(worker, /conferindo-hash/);
  assert.doesNotMatch(read('assets/modelo-local.js'), /arquivo\.arrayBuffer\(\)/);
});
test('Hy ja baixado: cache OPFS reusado, estado visivel', async () => {
  const fakeRoot = nome => ({ getFileHandle: async n => {
    if (n !== nome) throw new Error('nao existe');
    return { getFile: async () => ({ size: HY_MT3_PINOS.q4Bytes }) };
  } });
  for (const nome of ['hy-mt3-1.8b-q4_k_m.gguf', 'hy-mt3-1.8b-q4_k_m.gguf.part']) {
    const r = await estadoCacheHyMt3({ root: fakeRoot(nome) });
    assert.equal(r.baixado, true, nome);
    assert.match(r.texto, /ja baixado.*sem baixar de novo/);
  }
  const vazio = await estadoCacheHyMt3({ root: fakeRoot('outro') });
  assert.equal(vazio.baixado, false);
  assert.match(read('assets/modelo-local.js'), /Reusar sem baixar de novo/);
  assert.match(read('sw.js'), /sha256-incremental/);
});

import { fitMangaSpeechExactAnchor as fitExport, mangaSemanticQC, isOcrGarbage } from '../assets/manga.js';
test('auditoria v424 conferida: exports manga, kana nao e lixo, Parar Hy ligado', () => {
  assert.equal(typeof fitExport, 'function');
  assert.equal(typeof mangaSemanticQC, 'function');
  assert.equal(isOcrGarbage({ text: 'い', confidence: 10 }), false);
  assert.equal(isOcrGarbage({ text: '區', confidence: 10 }), false);
  assert.match(read('index.html'), /id=tencent-hy-mt3-parar[^>]*>Parar Hy-MT3/);
  assert.match(read('assets/basico.js'), /tencent-hy-mt3-parar.*pararHyMt3/s);
});
