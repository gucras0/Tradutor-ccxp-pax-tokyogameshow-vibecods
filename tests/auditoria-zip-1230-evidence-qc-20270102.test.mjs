// Campo 02/01/2027 12:30 (ZIP v1.2.174, 55 paginas): Evidence
// saiu com 55 registros e hash/bytes certos, MAS residuoJapones=0
// em todas, result ok em 53 e needsReview total 2, enquanto o QC
// final do proprio pacote marcou gate FAIL em 53 paginas, 242
// regioes de japones vivo em 46 paginas e fora-mascara > 0.
// Causa: empacotamento contava so residuoAposLimpeza pre-portugues
// excluindo coberto, ignorando stats.pixelQc ja medido. E a flag
// residuoCoberto sem coverRects isentava o QC de residuo mesmo
// com remedida !ok (apagar traco parcial nao e cobrir).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evidencePaginasSaida } from '../assets/evidence-record.js';
import { mangaJapaneseResidueQC } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };

t('evidence consome QC final: gate FAIL nunca result ok', () => {
  const [r] = evidencePaginasSaida([
    { number: 2, bytes: 1000, hash: 'a'.repeat(64), width: 1370,
      height: 2000,
      regions: Array.from({ length: 9 }, (_, i) =>
        ({ id: `p2-b${i + 1}`, type: 'legenda' })),
      residuoJapones: 0, semTraducao: 0,
      qcFinalResiduo: 3, detectorPosRemocao: 0,
      foraMascaraAlterados: 5502, qcGate: 'FAIL' },
  ], { version: '1.2.174' });
  assert.equal(r.result, 'needs_review');
  assert.equal(r.qc.provaNegativa.residuoJapones, 3);
  assert.equal(r.qc.provaNegativa.foraMascaraAlterados, 5502);
  assert.ok(r.denominator.needsReview >= 3);
  assert.ok(r.denominator.sucessos < r.denominator.total);
});

t('evidence gate FAIL sem residuo tambem needs_review', () => {
  const [r] = evidencePaginasSaida([
    { number: 1, bytes: 10, hash: 'b'.repeat(64),
      regions: [{ id: 'p1-b1', type: 'legenda' }],
      residuoJapones: 0, semTraducao: 0, qcFinalResiduo: 0,
      foraMascaraAlterados: 984, qcGate: 'FAIL' },
  ], { version: '1.2.174' });
  assert.equal(r.result, 'needs_review');
  assert.ok(r.denominator.needsReview >= 1);
});

t('flag coberto sem coverRects nao isenta residuo remedido', () => {
  const qc = mangaJapaneseResidueQC([{
    text: '滅像士様', translation: 'Senhor Destruidor',
    type: 'fala', action: 'paint',
    residuoAposLimpeza: { ok: false, tinta: 500, total: 10000 },
    residuoCoberto: true, japaneseCovered: true,
    coverRects: [], maskRects: [{ x: 0, y: 0, width: 100, height: 100 }],
    bbox: { x0: 0, y0: 0, x1: 100, y1: 100 },
  }]);
  assert.equal(qc.ok, false);
  assert.equal(qc.sobrou.length, 1);
  assert.equal(qc.sobrou[0].motivo, 'residuo-pixel-apos-limpeza');
});

t('fiacao: empacotamento le stats.pixelQc da pagina', () => {
  const manga = readFileSync(new URL('../assets/manga.js',
    import.meta.url), 'utf8');
  assert.match(manga, /stats\.pixelQc/,
    'evidence do pacote sem QC final medido');
  assert.match(manga, /qcFinalResiduo:/,
    'evidence do pacote sem residuo final');
});
console.log('auditoria-zip-1230-evidence-qc-20270102 ok', ok);
