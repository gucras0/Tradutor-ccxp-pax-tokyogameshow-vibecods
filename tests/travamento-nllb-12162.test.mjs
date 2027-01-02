import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { comPrazoLocal } from '../assets/local-ia.js?v=1.2.171';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// Mock da pagina real: motor nunca resolve. Ultimo estagio tem que
// sair nomeado por prazo, nao ficar "processando" para sempre.
await assert.rejects(
  comPrazoLocal(() => new Promise(() => {}),
    { ms: 25, nome: 'nllb-inferencia-pagina-3' }),
  e => e.code === 'ERR_LOCAL_TIMEOUT' &&
    /nllb-inferencia-pagina-3/.test(e.message));
assert.equal(await comPrazoLocal(async () => 'ok', { ms: 1000 }), 'ok');

const manga = read('assets/manga.js');
const local = read('assets/local-ia.js');
// NLLB so carrega no primeiro balao que realmente precisa; cache/
// visao valida nao paga download nem espera de 600 MB.
assert.match(manga, /let pipeNllbPromise = null/);
assert.match(manga, /const garantirPipeNllb = \(\) => pipeNllbPromise \|\|=/);
assert.equal((manga.match(/localIa\.loadNllb/g) || []).length, 1);
assert.ok(manga.indexOf('garantirPipeNllb') < manga.indexOf('localIa.loadNllb'));
// O lote ja passava timeoutMs=75000; a rota NLLB ignorava o prazo.
assert.match(manga, /localTranslateBatch = async \(textos, opts = \{\}\)/);
assert.match(manga, /prazoLoteMs/);
assert.match(local, /semProgressoMs/);
assert.match(local, /ERR_LOCAL_TIMEOUT/);
console.log('travamento-nllb-12162 ok');
