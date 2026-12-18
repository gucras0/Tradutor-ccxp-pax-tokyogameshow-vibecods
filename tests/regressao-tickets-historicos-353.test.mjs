// Regressão da rodada atual: tickets históricos são sintomas de famílias
// já corrigidas no main; este teste garante que o contrato não regrida.
// Não fecha ticket nem substitui campo frio.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { exportBookFormats } from '../assets/api.js';

const translated = 'Maitei. Pe rokẽ hovy ojepe’a.';
const source = 'Hello world. The blue door is open.';

function project(extra = {}) {
  return {
    parts: [{
      index: 0, start: 1, end: 1,
      source, translation: translated,
      status: 'pronto',
    }],
    pages: [source],
    targetLanguage: 'guarani',
    sourceLanguage: 'english',
    gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
    verifyFix: { ok: true },
    suspectParts: [],
    pendingRepair: [],
    ...extra,
  };
}

// Família Guardado/Retomar: lista vazia de preTranslations não pode
// esconder um savedTranslations válido.
{
  const p = project({
    parts: [{ index: 0, start: 1, end: 1, source, translation: '' }],
    gateRecords: undefined,
    savedTranslations: [`<!-- página 1 -->\n${translated}`],
  });
  const files = await exportBookFormats(p, ['txt'], {
    preTranslations: [],
    enforceExportGate: true,
  });
  const txt = new TextDecoder().decode(files[0].data);
  assert.match(txt, /Maitei/);
  assert.equal(p.parts[0].translation.includes('Maitei'), true);
}

// Família Gate/Exportação: texto hidratado não herda ACEITA de texto
// anterior; o gate reavalia o conteúdo atual.
{
  const p = project({
    parts: [{ index: 0, start: 1, end: 1, source, translation: '' }],
    savedTranslations: [`<!-- página 1 -->\n${source}`],
  });
  await assert.rejects(
    () => exportBookFormats(p, ['txt', 'pdf'], { enforceExportGate: true }),
    /suspeita|cópia idêntica|gate/i
  );
}

// Pronto continua subordinado ao artefato retornado pelo gate.
{
  const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
  assert.match(app, /exportBookFormats\(state\.project,[\s\S]*enforceExportGate:true/);
  const rota = app.slice(app.indexOf('Exportando o livro já traduzido'));
  assert.ok(
    rota.indexOf('deliveredExportReady') <
      rota.indexOf('download(f.name,f.data,f.mime)'),
    'decisão final do Pronto antes do download'
  );
  assert.ok(
    rota.indexOf('download(f.name,f.data,f.mime)') <
      rota.indexOf("`Pronto: baixei"),
    'Pronto não pode ser anunciado antes do download'
  );
}

// PDF: a rota de entrega usa a segunda porta pós-artefato.
{
  const gate = await readFile(new URL('../assets/gate.js', import.meta.url), 'utf8');
  assert.match(gate, /assertExportedPdfGate/);
  assert.match(gate, /PDF não foi reaberto e conferido/);
  assert.match(gate, /pdfReal\?\.complete !== true/);
}

console.log('regressao-tickets-historicos-353 OK');
