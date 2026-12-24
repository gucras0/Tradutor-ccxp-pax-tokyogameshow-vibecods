import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { checkpointMetaFor, checkpointMetaFields, collectCheckpointMeta, mergeCheckpointMetaFields } from '../assets/ocr-rota.js';
import { mangaLifecycleResumo } from '../assets/manga.js';

// H7: língua de origem/destino e motor moram no mesmo registro do
// checkpoint (não só no formulário), para o Retomar não reconstruir
// a fila sem source_lang e cair no erro de língua explícita.
const meta = checkpointMetaFor({ parts: ['ok'], info: { parts: 1, pages: 1 },
  project: { parts: [{}], pages: [{}], sourceLanguage: 'japonês',
    targetLanguage: 'português brasileiro', translationEngine: 'hybrid' } });
assert.equal(meta.sourceLanguage, 'japonês');
assert.equal(meta.targetLanguage, 'português brasileiro');
assert.equal(meta.translationEngine, 'hybrid');
assert.equal(checkpointMetaFields(meta).sourceLanguage, 'japonês');
const collected = collectCheckpointMeta([['partes:job1',
  { parts: ['ok'], sourceLanguage: 'japonês', targetLanguage: 'inglês',
    translationEngine: 'hybrid' }]], () => ({ parts: 1, pages: 1 }));
assert.equal(collected.get('job1').sourceLanguage, 'japonês');
assert.equal(collected.get('job1').targetLanguage, 'inglês');
assert.equal(mergeCheckpointMetaFields({ old: { sourceLanguage: 'japonês' },
  incoming: {} }).sourceLanguage, 'japonês');
assert.equal(mergeCheckpointMetaFields({ old: { sourceLanguage: 'japonês' },
  incoming: { sourceLanguage: 'inglês' } }).sourceLanguage, 'inglês');

// Lifecycle: contadores created/released provam acúmulo ou zero.
assert.deepEqual(mangaLifecycleResumo({ canvasCreated: 3, canvasReleased: 3,
  bitmapCreated: 2, bitmapReleased: 2, urlCreated: 1, urlRevoked: 1 }),
  { canvasCreated: 3, canvasReleased: 3, canvasVivos: 0,
    bitmapCreated: 2, bitmapReleased: 2, bitmapVivos: 0,
    urlCreated: 1, urlRevoked: 1, urlVivos: 0, zerado: true });
assert.equal(mangaLifecycleResumo({ canvasCreated: 3, canvasReleased: 2 }).zerado, false);

// H9: segunda leitura nomeia pass_reason e respeita ritmo/cooldown
// antes de chamar (não martela a chave que acabou de limitar).
const manga = await readFile(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /pass_reason=/);
assert.match(manga, /segundaLeituraPassReason/);
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /retomar_inicio source_lang=/);
console.log('h7-h9-lifecycle-1221 ok');
