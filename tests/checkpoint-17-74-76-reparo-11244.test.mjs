import assert from 'node:assert/strict';
import {
  resumeStateDecision,
  checkpointMetaFor,
  collectCheckpointMeta,
  mergeCheckpointRecords,
  cleanMetaSidecar,
} from '../assets/ocr-rota.js';

// Ticket #88/#89: 17 partes conferem; 74 marcadores reconhecidos
// contra registro de 76 páginas. Marcador e cobertura são métricas
// diferentes: divergência de páginas não pode travar o livro inteiro,
// mas também não pode sumir — vira aviso + suspeita pontual.
const markerText = (part, count) => Array.from(
  { length: count },
  (_, i) => `<!-- página ${part * 10 + i} --> texto traduzido da parte ${part}`,
).join('\n');
const saved = Array.from({ length: 88 }, () => '');
for (let part = 1; part <= 17; part++) {
  const markers = part <= 6 ? 5 : 4;
  saved[part - 1] = markerText(part, markers);
}
assert.equal(
  saved.join('\n').match(/<!-- página \d+ -->/g).length,
  74,
  'fixture: 74 marcadores',
);

let page = 1;
const projectParts = Array.from({ length: 88 }, (_, i) => {
  const len = i < 8 ? 5 : i < 17 ? 4 : 3;
  const part = { start: page, end: page + len - 1, source: 'fonte', translation: saved[i] };
  page = part.end + 1;
  return part;
});
assert.equal(
  projectParts.slice(0, 17).reduce((n, p) => n + p.end - p.start + 1, 0),
  76,
  'fixture: cobertura das 17 partes = 76 páginas',
);

let plan = resumeStateDecision({
  saved,
  totalParts: 88,
  totalPages: 301,
  expectedReadyParts: 17,
  expectedReadyPages: 76,
  projectParts,
});
assert.equal(plan.blocked, false, '17/74 x 17/76 não bloqueia o livro inteiro');
assert.equal(plan.prontas, 17);
assert.equal(plan.faltam, 71, 'Retomar só as 71 faltantes, sem regastar as 17');
assert.equal(plan.pageDivergence?.markerPages, 74);
assert.equal(plan.pageDivergence?.coveragePages, 76);
assert.equal(plan.pageDivergence?.expectedPages, 76);
assert.equal(plan.pageDivergence?.missingMarkers, 2);
assert.deepEqual(plan.suspectParts, [7, 8], 'só as partes com marcador a menos viram suspeitas');
assert.match(plan.message, /74 marcador.*76|marcadores.*cobertura/i);

// Sem projeto/intervalo (pré-checagem antes de extrair): partes
// iguais também não bloqueiam só por páginas; cobertura fica
// desconhecida, nunca inventada.
plan = resumeStateDecision({
  saved,
  totalParts: 88,
  totalPages: 301,
  expectedReadyParts: 17,
  expectedReadyPages: 76,
});
assert.equal(plan.blocked, false);
assert.equal(plan.pageDivergence?.markerPages, 74);
assert.equal(plan.pageDivergence?.coveragePages, null);
assert.deepEqual(plan.suspectParts, []);

// Parte realmente faltando continua bloqueio duro antes do gasto.
const missingOne = [...saved];
missingOne[16] = '';
plan = resumeStateDecision({
  saved: missingOne,
  totalParts: 88,
  totalPages: 301,
  expectedReadyParts: 17,
  expectedReadyPages: 76,
  projectParts,
});
assert.equal(plan.blocked, true, '16 partes contra registro de 17 bloqueia');
assert.match(plan.message, /Cópia progresso.*nada foi gasto/i);

// Divisão maior que o livro continua bloqueio duro.
plan = resumeStateDecision({
  saved: [...saved, 'extra'],
  totalParts: 88,
  totalPages: 301,
  expectedReadyParts: 17,
  expectedReadyPages: 76,
});
assert.equal(plan.blocked, true);

// Completo em partes com divergência de marcador: só reparo/QA,
// nunca retraduzir pronto nem declarar completo limpo.
const full = saved.map((text, i) => text || markerText(i + 1, 1));
plan = resumeStateDecision({
  saved: full,
  totalParts: 88,
  totalPages: 301,
  expectedReadyParts: 88,
  expectedReadyPages: 301,
  projectParts,
});
assert.equal(plan.blocked, false);
assert.equal(plan.onlyRepair, true);
assert.ok(plan.suspectParts.includes(7) && plan.suspectParts.includes(8));

// Meta nova guarda as duas métricas separadas; readyPages legado
// continua existindo para compatibilidade, com unidade declarada.
const meta = checkpointMetaFor({
  parts: saved,
  info: { parts: 17, pages: 76 },
  project: { parts: projectParts, pages: Array.from({ length: 301 }) },
  old: { readyParts: 17, readyPages: 76 },
});
assert.equal(meta.readyParts, 17);
assert.equal(meta.readyPages, 76);
assert.equal(meta.coveragePages, 76);
assert.equal(meta.markerPages, 74);
assert.equal(meta.readyPagesUnit, 'coverage+markers-separated');

// Meta legada sem unidade: não ganha unidade por suposição.
const collected = collectCheckpointMeta([
  ['partes:livro|pt', {
    parts: saved,
    totalParts: 88,
    totalPages: 301,
    readyParts: 17,
    readyPages: 76,
  }],
]);
assert.equal(collected.get('livro|pt').markerPages, 74);
assert.equal(collected.get('livro|pt').coveragePages, null);
assert.equal(collected.get('livro|pt').readyPagesUnit, 'legacy-unknown');

// Sidecar/Cópia preserva as métricas separadas sem mudar parts.
const sidecar = cleanMetaSidecar(meta);
assert.equal(sidecar.coveragePages, 76);
assert.equal(sidecar.markerPages, 74);
assert.equal(sidecar.readyPagesUnit, 'coverage+markers-separated');

// Merge de duas abas não mistura as métricas nem perde o maior.
const merged = mergeCheckpointRecords(
  { parts: saved, totalParts: 88, totalPages: 301, readyParts: 17, readyPages: 76, coveragePages: 76, markerPages: 74, readyPagesUnit: 'coverage+markers-separated' },
  { parts: saved.slice(0, 8), totalParts: 88, totalPages: 301, readyParts: 8, readyPages: 40, coveragePages: 40, markerPages: 38, readyPagesUnit: 'coverage+markers-separated' },
);
assert.equal(merged.readyParts, 17);
assert.equal(merged.coveragePages, 76);
assert.equal(merged.markerPages, 74);
assert.equal(merged.readyPagesUnit, 'coverage+markers-separated');

console.log('checkpoint 17/74 x 17/76 reparo 1.1.244 ok');
