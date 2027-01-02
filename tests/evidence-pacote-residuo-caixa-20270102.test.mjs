// Campo 02/01/2027 09:55 (ZIP traduzidos, v1.2.171, 55 paginas,
// 452 baloes, 449 traduzidos, 2 sem traducao, 32 residuo japones,
// QC grade defeito em 20 paginas): evidence.json dentro do CBZ
// saiu VAZIO (records [], total 0, gate BLOCKED) porque Evidence
// so nascia nas janelas upscale/reducao-seis; no Retomar com
// guardado reaproveitado essas janelas nao rodam e o desenho/QC
// final nunca criava registro por pagina de saida. Resíduo:
// 154 marcas residuo-pixel-apos-limpeza, 135 pintados com
// limpeza parcial e nenhuma cobertura (render.mascara vazio) —
// apos apagar a sobra, remedida ainda !ok e nenhum cover aplicado.
// Caixa branca: 163/318 pintados opacos; mangaJapaneseCoverPlan
// pintava branco/preto puro ignorando a cor amostrada bg.css.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evidencePaginasSaida, exportarEvidenceJson }
  from '../assets/evidence-record.js';
import { mangaJapaneseCoverPlan } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };

t('evidence por pagina de saida: nunca pacote vazio com pagina', () => {
  const regs = evidencePaginasSaida([
    { number: 1, bytes: 1000, hash: 'a'.repeat(64), width: 100,
      height: 200, regions: [{ id: 'p1-b1', type: 'fala' }],
      residuoJapones: 0, semTraducao: 0 },
    { number: 2, bytes: 900, hash: 'b'.repeat(64), width: 100,
      height: 200, regions: [{ id: 'p2-b1', type: 'fala' }],
      residuoJapones: 1, semTraducao: 1 },
    { number: 3, bytes: 800, hash: 'c'.repeat(64), width: 100,
      height: 200, regions: [], residuoJapones: 0, semTraducao: 0 },
  ], { version: '1.2.173', runId: 'run-campo' });
  assert.equal(regs.length, 3);
  assert.equal(regs[0].page.number, 1);
  assert.equal(regs[0].output.hash, 'a'.repeat(64));
  assert.equal(regs[0].output.bytes, 1000);
  // residuo medido = needs_review nomeado, nunca ok cosmetico
  assert.equal(regs[1].result, 'needs_review');
  assert.equal(regs[1].qc.provaNegativa.residuoJapones, 1);
  assert.equal(regs[1].qc.provaNegativa.estado, 'NAO_MEDIDO');
  // sem commit/modelo sha/QC zero: BLOCKED honesto, nao forja
  const pacote = JSON.parse(exportarEvidenceJson(regs).data);
  assert.equal(pacote.total, 3);
  assert.equal(pacote.gate, 'BLOCKED');
  assert.equal(pacote.proofStatus, 'NAO_PROVADO_CAMPO');
  assert.equal(pacote.ticketFechado, false);
});

t('evidence nao duplica pagina ja registrada na janela', () => {
  const existentes = [{ page: { number: 1 } }];
  const regs = evidencePaginasSaida([
    { number: 1, bytes: 1, hash: 'a'.repeat(64), regions: [] },
    { number: 2, bytes: 1, hash: 'b'.repeat(64), regions: [] },
  ], { version: '1.2.173', existentes });
  assert.deepEqual(regs.map(r => r.page.number), [2]);
});

t('cobertura opaca usa cor amostrada, nao branco puro', () => {
  const plano = mangaJapaneseCoverPlan({}, { css: 'rgb(240,230,200)',
    dark: false }, [{ x: 0, y: 0, width: 10, height: 10 }]);
  assert.equal(plano.css, 'rgb(240,230,200)');
  assert.equal(plano.alpha, 1);
  // sem amostra valida, cai no branco/preto nomeado de antes
  assert.equal(mangaJapaneseCoverPlan({}, { dark: true }, []).css,
    'rgba(17,17,17,1)');
  assert.equal(mangaJapaneseCoverPlan({}, { css: 'url(x)' }, []).css,
    'rgba(255,255,255,1)');
});

t('fiacao: pacote cria evidence da saida e sobra remedida cobre', () => {
  const manga = readFileSync(new URL('../assets/manga.js',
    import.meta.url), 'utf8');
  assert.match(manga, /evidencePaginasSaida\(/,
    'empacotamento sem evidence por pagina de saida');
  assert.match(manga, /sobra-remedida-coberta-cor-amostrada/,
    'sobra remedida !ok sem cobertura aplicada');
});
console.log('evidence-pacote-residuo-caixa-20270102 ok', ok);
