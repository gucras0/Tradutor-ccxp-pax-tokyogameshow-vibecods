import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

// Perplexity #3 — saver: aviso "guardado" só depois do oncomplete da
// transação; erro sobe (onError/say), nunca "salvou" fingido.
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
const camadaIdb = await readFile(new URL('../assets/idb-checkpoint.js', import.meta.url), 'utf8');
assert.ok(camadaIdb.includes('tx.oncomplete = () => { db.close(); resolve(req?.result); };'),
  'idbOp resolve só no oncomplete');
assert.ok(camadaIdb.includes("reject(tx.error || new Error('gravação falhou'))"),
  'idbOp rejeita no onerror');
const saveProgress = basico.slice(basico.indexOf('const saveProgress'),
  basico.indexOf('const saveSoon'));
assert.ok(saveProgress.indexOf('await idbOp') < saveProgress.indexOf('paintGuardado(snap)'),
  'paintGuardado depois do await (oncomplete), não antes');
assert.match(saveProgress, /Não consegui guardar/, 'falha de snapshot avisa na tela');
const partsSaver = basico.slice(basico.indexOf('const partsSaver'),
  basico.indexOf('const savePartsOnly'));
assert.match(partsSaver, /onError:/, 'partsSaver tem onError');
assert.match(partsSaver, /não salvou/, 'partsSaver avisa não salvou');

// Catch vazio em persistência: inventário com status. Linha nova de
// catch vazio tocando persistência fora do inventário reprova —
// quem adicionar classifica aqui: cache (regasto só), preferência,
// leitura (parse), contador verificado por fora, ou defeito.
const INVENTARIO = [
  // arquivo, trecho, status
  ['basico.js', "idbOp('readwrite', store => store.put(record, cacheKey)).catch(() => {})", 'cache-extraido: falha só regasta extração'],
  ['basico.js', "idbOp('readwrite', store => store.delete(fileKey(file))).catch(() => {})", 'limpeza-original: falha deixa blob órfão, não perde tradução'],
  ['basico.js', "idbOp('readwrite', store => store.put({ terms:", 'cache-glossario: falha só regasta treino'],
  ['basico.js', "idbOp('readwrite', store => store.put(text, 'ocr-local:'", 'cache-ocr: falha só regasta OCR'],
  ['basico.js', "idbOp('readwrite',st=>st.put(v,vKey(p))).catch(()=>{})", 'migracao-cache-visao: falha só relê a chave antiga na próxima, não perde página'],
  ['basico.js', "idbOp('readwrite', store => store.delete(checkpointKey(jobKey))).catch(() => {})", 'limpeza-checkpoint-pos-pronto: falha pode ressuscitar Retomar, não perde pronto'],
  ['app.js', '.catch(()=>{})', 'legado-app: memória/biblioteca/fila — DEFEITO conhecido, fora do caminho basico; não fingir salvo'],
  ['acessibilidade.js', 'setItem(A11Y_KEY', 'preferência a11y: falha perde só a preferência'],
  ['app.js', 'localStorage.setItem(', 'legado-app preferência/estado/stats: fora do caminho basico'],
  ['app.js', 'catch{}', 'legado-app: DEFEITO conhecido fora do caminho basico'],
  ['basico.js', 'storage.setItem(storageKey', 'diagnóstico sessão/heatmap: falha perde só diagnóstico'],
  ['basico.js', "sessionStorage.setItem('tradutor-suspiro-run'", 'diagnóstico suspiro: falha perde só o marcador'],
  ['basico.js', "localStorage.setItem('tradutor-modelo-escolhido'", 'preferência modelo: falha perde só a escolha'],
  ['basico.js', "localStorage.setItem('tradutor-folgado'", 'plano folgado: falha perde só o plano, não a tradução'],
  ['basico.js', "localStorage.removeItem('tradutor-folgado')", 'limpeza plano folgado'],
  ['basico.js', "localStorage.setItem('tradutor-github-entrou'", 'flag guia: falha repete o guia'],
  ['guia.js', 'tradutor-github-entrou', 'flag guia: falha repete o guia'],
  ['privacidade.js', 'storage?.setItem(key', 'flag privacidade: DEFEITO potencial — falha pode reverter escolha; inventariado'],
  ['basico.js', 'setItem(LEDGER_OPTIN_KEY', 'flag opt-in ledger: falha perde só a escolha'],
  ['terminal.js', 'setItem(LAST_BREATH_KEY', 'diagnóstico suspiro: falha perde só diagnóstico'],
  ['basico.js', "localStorage.setItem('tradutor-rodada-ativa'", 'flag multiaba: falha perde só o aviso de 2ª aba, lock segue valendo'],
  ['basico.js', "localStorage.removeItem('tradutor-rodada-ativa')", 'limpeza flag multiaba: expira em 15s'],
  ['basico.js', "localStorage.setItem('tradutor-tempo-v1'", 'histórico tempo provedor/job: falha perde só estimativa'],
  ['basico.js', "localStorage.removeItem('tradutor-tempo-v1')", 'poda histórico tempo no apagar guardado'],
  ['basico.js', "localStorage.setItem('tradutor-aviso-guardado-tirado'", 'preferência aviso tirado: falha só mostra o aviso de novo, guardado intacto'],
  ['basico.js', "localStorage.setItem('tradutor-ticket-hy-mt3'", 'relato ticket Hy-MT3: falha perde só o relato local, estado visível segue na tela'],
  ['modelo-local.js', "sessionStorage.setItem('tradutor-hy-mt3-ativo'", 'flag sessao Hy: falha so nao reutiliza motor'],
  ['modelo-local.js', "sessionStorage.removeItem('tradutor-hy-mt3-ativo')", 'flag sessao Hy erro: falha so mantem flag'],
  ['modelo-local.js', "setItem?.('tradutor-hy-mt3-carregando'", 'marcador carga Hy: falha so nao reduz apos queda'],
  ['modelo-local.js', "removeItem?.('tradutor-hy-mt3-carregando')", 'limpeza marcador Hy: falha reduz proxima carga, guardado intacto'],
  ['link-manga.js', "localStorage.setItem('tradutor-link-manga-v1'", 'metadado link Retomar: falha perde so o atalho, paginas na sessao e guardado intactos'],
  ['basico.js', "localStorage.setItem('tradutor-ticket-completo'", 'relato ticket completo: falha perde so copia local, download .md segue'],
  ['diagramacao-ml.js', 'storage?.setItem(ML_STORE_KEY', 'cache-treino-ml: falha só perde exemplos medidos, padrão manda'],
  ['musica.js', "localStorage?.setItem('tradutor-musica'", 'preferência música da banda ligada/desligada: falha perde só a preferência, estado da sessão segue no botão'],
];
const PERSIST = /localStorage|setItem|idbOp|store\.(put|delete|clear)|saveAll|resumeStore\.save|library\.save|queueStore|graphStore|sessionStore/;
const VAZIO = /catch\s*\{\s*\}|\.catch\(\(\)\s*=>\s*\{\}\)/;
const assets = new URL('../assets/', import.meta.url);
let achados = 0;
for (const f of (await readdir(assets)).filter(x => x.endsWith('.js') && !x.includes('i18n'))) {
  const linhas = (await readFile(new URL(f, assets), 'utf8')).split('\n');
  linhas.forEach((linha, i) => {
    if (!VAZIO.test(linha) || !PERSIST.test(linha)) return;
    if (/getItem|JSON\.parse/.test(linha)) return; // leitura/parse, não escrita
    achados++;
    const conhecido = INVENTARIO.some(([arq, trecho]) => arq === f && linha.includes(trecho));
    assert.ok(conhecido, `catch vazio de persistência fora do inventário: ${f}:${i + 1} ${linha.trim().slice(0, 120)}`);
  });
}
assert.ok(achados > 0, 'inventário enxerga os catches reais');
console.log('verde perplexity3 tradutor, catches inventariados:', achados);
