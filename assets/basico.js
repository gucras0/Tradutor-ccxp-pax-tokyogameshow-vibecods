// Tradutor básico de 1 clique — a página principal depois de duas
// falhas de campo (08/12/2026): a tela antiga dependia de um app.js
// de 212 KB para mostrar onde adicionar o arquivo, e no Android do
// Gustavo nem o botão de arquivo aparecia. Agora o formulário é HTML
// puro no index.html (visível sem JavaScript) e este arquivo só liga
// o botão Traduzir. O motor pesado (api.js) carrega no clique.
// Núcleo, nas palavras dele: extrair todo o texto, traduzir com o
// glossário da carga de treinamento, colocar de volta no lugar
// página por página, baixar o PDF. Todo o resto é supérfluo e mora
// no branch experimental.
import { detectProvider, stripProviderHint, localEndpoint } from './providers.js?v=labs48';

// O que entra em 1 clique, detectado pelo arquivo: livro PDF,
// mangá/comics CBZ/ZIP/imagens, legenda SRT/VTT/ASS, texto/Markdown.
// O que não der, o assistente diz na hora, sem fingir.
export function detectKind(name = '') {
  if (/\.pdf$/i.test(name)) return 'livro';
  if (/\.(cbz|zip|png|jpe?g|webp|gif|bmp)$/i.test(name)) return 'manga';
  if (/\.(srt|vtt|ass|ssa)$/i.test(name)) return 'legenda';
  if (/\.(txt|md|markdown)$/i.test(name)) return 'texto';
  return null;
}
export const KIND_LABEL = { livro: 'livro PDF', manga: 'mangá/comics', legenda: 'legenda', texto: 'texto' };

export function validateBasic({ bookName = '', key = '' } = {}) {
  if (!bookName) return 'Primeiro toque em “Adicionar o arquivo”.';
  if (!detectKind(bookName)) return 'Esse arquivo eu não traduzo em 1 clique. Entra: livro PDF, mangá CBZ/imagens, legenda SRT/VTT/ASS, texto/Markdown.';
  if (!String(key).trim()) return 'Cole sua chave de IA. Sem chave, pegue uma grátis no Google AI Studio.';
  if (!detectProvider(key)) return 'Não reconheci essa chave. Confira se colou inteira — ou force a empresa com prefixo, ex.: gemini:SUA_CHAVE.';
  return '';
}

// Glossário da carga: texto de referência vira termos; PDF de
// referência é extraído só em texto (sem arte, pra não estourar a
// memória do Android). Sem carga, glossário vazio — a IA traduz sem
// termo inventado por nós, e a tela não promete o que não tem.
export async function glossaryFromTraining(api, file, onStage = () => {}) {
  if (!file) return [];
  onStage('Lendo a carga de treinamento…');
  if (/\.pdf$/i.test(file.name)) {
    const doc = await api.extractPdfDocument(file, { textOnly: true });
    return api.glossaryTermsFromReference(doc.pages.join('\n'), file.name);
  }
  const text = await file.text();
  const parsed = api.parseGlossary(text);
  return parsed.length ? parsed : api.glossaryTermsFromReference(text, file.name);
}

export const MULTI_LANGUAGES = ['português brasileiro','guarani','inglês','espanhol','japonês','hebraico','alemão','francês','italiano','russo','chinês','coreano','árabe','tupi'];

// Estimativa honesta em faixa, a partir do texto já extraído:
// entrada + saída + prompt do glossário. Não é preço: preço depende
// da empresa e do modelo da chave da pessoa.
export function estimateTokens(chars = 0, languages = 1) {
  const per = [Math.round(chars / 4 * 1.8), Math.round(chars / 3 * 2.4)];
  return { perLanguage: per, total: [per[0] * languages, per[1] * languages] };
}
export const formatTokens = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' milhões'
  : n >= 1e3 ? Math.round(n / 1e3) + ' mil' : String(n);

export async function translateBasic(api, { book, training, key, language, doc: preDoc, glossary: preGlossary }, hooks = {}) {
  const { onStage = () => {}, signal } = hooks;
  const provider = detectProvider(key);
  const { key: cleanKey } = stripProviderHint(key);
  const endpoint = localEndpoint(key) || undefined;

  onStage('Extraindo o texto do livro…', 0);
  const doc = preDoc || await api.extractPdfDocument(book, {
    onProgress: p => onStage('Extraindo o texto do livro…', p?.page && p?.total ? Math.round(p.page / p.total * 15) : 0,
      p?.page ? `Página ${p.page} de ${p.total}` : '')
  });
  if (!doc.pages.some(p => p.trim())) throw new Error('Não achei texto nesse PDF. Se for livro escaneado (foto das páginas), ele precisa de OCR antes.');
  const glossary = preGlossary || await glossaryFromTraining(api, training, s => onStage(s, 16));
  const project = api.createProject({ pages: doc.pages, glossary, pdfName: book.name });
  project.layoutPages = doc.layoutPages; project.pageSizes = doc.pageSizes;
  const totalPages = doc.pages.length;
  onStage('Traduzindo…', 18, `${totalPages} páginas · ${glossary.length} termos da carga`);
  await api.automateTranslation(project, {
    provider, apiKey: cleanKey, endpoint, targetLanguage: language,
    signal, concurrency: 2, maxFixRounds: 1, fetchImpl: hooks.fetchImpl,
    onProgress: p => {
      const part = project.parts[p.part - 1];
      const pct = 18 + Math.round((p.part / p.total) * 72);
      onStage('Traduzindo…', pct,
        `Página ${part?.start ?? '?'}–${part?.end ?? '?'} de ${totalPages} · esperando a sua IA responder`);
    }
  });
  onStage('Colocando o texto de volta no lugar…', 94, 'Diagramando página por página');
  const pdfBytes = await api.exportPdfBook(project);
  onStage('Pronto!', 100, `${totalPages} páginas traduzidas para ${language}`);
  return { pdfBytes, project };
}

// Várias línguas: extração e glossário uma vez só, um PDF por língua
// num ZIP. Falha numa língua não mata as outras; o relatório diz qual.
export async function translateManyBasic(api, { book, training, key, languages, doc, glossary }, hooks = {}) {
  const { onStage = () => {}, signal } = hooks;
  const files = [], failures = [];
  for (let i = 0; i < languages.length; i++) {
    const language = languages[i];
    try {
      const { pdfBytes } = await translateBasic(api,
        { book, training, key, language, doc, glossary },
        { signal, onStage: (stage, pct, detail) =>
          onStage(`${language} (${i + 1} de ${languages.length}) — ${stage}`,
            Math.round((i + pct / 100) / languages.length * 100), detail) });
      files.push({ name: book.name.replace(/\.pdf$/i, '') + '-' + language.replace(/[^\p{L}\p{N}]+/gu, '-') + '.pdf', data: pdfBytes });
    } catch (error) {
      if (signal?.aborted) throw error;
      failures.push(`${language}: ${error?.message || error}`);
    }
  }
  if (!files.length) throw new Error('Nenhuma língua terminou. ' + failures.join(' · '));
  if (failures.length) files.push({ name: 'relatorio.txt', data: 'Não terminaram:\n' + failures.join('\n') });
  return { zipBytes: api.createZip(files), files: files.map(f => f.name), failures };
}

// Assistente é a tela principal: conversa simples, respostas locais
// e prontas, sem gastar chave — a chave só traduz. Ele diz o próximo
// passo em uma frase e explica a etapa durante a tradução.
export function nextStep({ hasBook = false, hasKey = false, done = false } = {}) {
  if (done) return 'Pronto! Baixa aí embaixo 👇 Quer traduzir outro? É só trocar o livro.';
  if (!hasBook) return 'Oi! Eu traduzo seu livro em 1 clique. Primeiro: coloca o livro aqui 👇';
  if (!hasKey) return 'Livro recebido! Agora cola sua chave de IA ali embaixo.';
  return 'Tudo pronto. Confere a língua e aperta Traduzir.';
}

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  let controller = null, downloadUrl = null, extracted = null, extractedFor = null;
  const say = text => { $('assistente').textContent = text; };
  const refresh = () => say(nextStep({
    hasBook: !!$('livro').files?.[0], hasKey: !!$('chave').value.trim() }));

  // Lista de várias línguas, visível ao marcar a caixinha.
  $('multi-lista').innerHTML = MULTI_LANGUAGES.map(lang =>
    `<label style="display:flex;gap:8px;align-items:center;min-height:40px"><input type="checkbox" class="multi-lang" value="${lang}" style="width:24px;height:24px"> ${lang}</label>`).join('');
  const chosenLanguages = () => $('varias').checked
    ? [...document.querySelectorAll('.multi-lang:checked')].map(i => i.value)
    : [$('lingua').value];
  const updateEstimate = () => {
    const langs = chosenLanguages();
    if (!extracted) { $('estimativa').textContent = 'Adicione o arquivo para ver a estimativa.'; return; }
    const chars = extracted.chars ?? extracted.pages.reduce((n, p) => n + p.length, 0);
    const est = estimateTokens(chars, Math.max(1, langs.length));
    $('estimativa').textContent = langs.length
      ? `Estimativa: ${formatTokens(est.perLanguage[0])}–${formatTokens(est.perLanguage[1])} tokens por língua · total ${formatTokens(est.total[0])}–${formatTokens(est.total[1])} para ${langs.length} língua(s).`
      : 'Marque pelo menos uma língua.';
  };
  $('varias').addEventListener('change', () => {
    $('multi').hidden = !$('varias').checked;
    $('lingua').disabled = $('varias').checked;
    updateEstimate();
  });
  $('multi-lista').addEventListener('change', updateEstimate);

  // Ao adicionar o livro, extrai uma vez só: serve pra estimativa e
  // pra tradução, sem extrair de novo no clique.
  $('livro').addEventListener('change', async () => {
    const files = [...($('livro').files || [])];
    const book = files[0];
    const kind = book ? detectKind(book.name) : null;
    $('livro-nome').textContent = book
      ? '📕 ' + (files.length > 1 ? files.length + ' arquivos' : book.name)
      : 'Adicionar o arquivo';
    extracted = null; extractedFor = null; updateEstimate();
    if (!book) { refresh(); return; }
    if (!kind) { say('Esse arquivo eu não traduzo em 1 clique. Entra: livro PDF, mangá CBZ/imagens, legenda SRT/VTT/ASS, texto/Markdown.'); return; }
    say(`Recebi: ${KIND_LABEL[kind]}. Deixa eu ler…`);
    try {
      if (kind === 'livro') {
        const api = await import('./api.js?v=labs48');
        extracted = await api.extractPdfDocument(book, {
          onProgress: p => say(`Lendo o livro… página ${p.page} de ${p.total}`) });
        extractedFor = book;
      } else if (kind === 'legenda' || kind === 'texto') {
        extracted = { chars: (await book.text()).length };
        extractedFor = book;
      } else {
        $('estimativa').textContent = 'Mangá: a estimativa só depois do OCR dos balões — cada página chama a sua IA.';
      }
      updateEstimate(); refresh();
      if (kind !== 'livro') say(`Recebi: ${KIND_LABEL[kind]}. Agora cola sua chave de IA ali embaixo.`);
    } catch (error) {
      $('erro').className = 'on';
      $('erro').textContent = 'Não consegui ler esse arquivo: ' + (error?.message || error);
      say('Esse arquivo não abriu. Tenta outro?');
    }
  });
  $('carga').addEventListener('change', () => {
    const f = $('carga').files?.[0];
    $('carga-nome').textContent = f ? '📚 ' + f.name : 'Adicionar referência (opcional)';
    if (f) say('Carga recebida — os termos dela mandam na tradução.');
  });
  $('chave').addEventListener('input', refresh);
  $('parar').addEventListener('click', () => controller?.abort());

  $('traduzir').addEventListener('click', async () => {
    const files = [...($('livro').files || [])], book = files[0], training = $('carga').files?.[0] || null;
    const key = $('chave').value, languages = chosenLanguages();
    let problem = validateBasic({ bookName: book?.name || '', key });
    if (!problem && !languages.length) problem = 'Marque pelo menos uma língua.';
    $('erro').className = problem ? 'on' : '';
    $('erro').textContent = problem;
    if (problem) { say(problem); return; }
    $('traduzir').disabled = true;
    $('baixar').className = '';
    $('progresso').className = 'bolha on';
    controller = new AbortController();
    const logLines = [];
    const onStage = (stage, pct = 0, detail = '') => {
      $('etapa').textContent = stage;
      // Terminal: progresso linha a linha com logs reais, últimas 6.
      const line = '> ' + stage + (detail ? ' ' + detail : '');
      if (logLines[logLines.length - 1] !== line) logLines.push(line);
      $('detalhe').textContent = logLines.slice(-6).join('\n');
      $('detalhe').style.whiteSpace = 'pre-line';
      $('barra').value = pct;
      say(stage + (detail ? ' ' + detail : ''));
    };
    try {
      onStage('Carregando o motor…', 2);
      const api = await import('./api.js?v=labs48');
      const doc = extractedFor === book ? extracted : null;
      const glossary = await glossaryFromTraining(api, training, s => onStage(s, 5));
      const kind = detectKind(book.name);
      const provider = detectProvider(key);
      const { key: cleanKey } = stripProviderHint(key);
      const endpoint = localEndpoint(key) || undefined;
      const base = book.name.replace(/\.[^.]+$/, '');
      // Uma língua, um arquivo de saída — pelo motor de cada tipo.
      const runOne = async language => {
        if (kind === 'livro') {
          const out = await translateBasic(api,
            { book, training, key, language, doc: doc?.pages ? doc : null, glossary },
            { onStage, signal: controller.signal });
          return { name: base + '-traduzido.pdf', data: out.pdfBytes, type: 'application/pdf' };
        }
        if (kind === 'legenda') {
          const { makeSubtitles } = await import('./legendas.js?v=labs48');
          const out = await makeSubtitles(files, { provider, apiKey: cleanKey, endpoint,
            targetLanguage: language, glossary, signal: controller.signal,
            onProgress: p => onStage('Traduzindo legendas…', Math.round(p.batch / p.total * 95),
              `lote ${p.batch} de ${p.total}`) });
          const f = out.files[0];
          return { name: f.name, data: new TextEncoder().encode(f.text), type: 'text/plain;charset=utf-8' };
        }
        if (kind === 'manga') {
          const { makeManga } = await import('./manga.js?v=labs48');
          const phases = { detectando: 'Detectando mangá ou quadrinhos', ocr: 'Lendo os balões (OCR)',
            traduzindo: 'Traduzindo balões', desenhando: 'Desenhando de volta', empacotando: 'Empacotando CBZ' };
          const out = await makeManga(files, { provider, apiKey: cleanKey, endpoint,
            targetLanguage: language, glossary, signal: controller.signal, title: base,
            onProgress: p => onStage((phases[p.phase] || p.phase) + '…',
              Math.round(p.page / p.total * 95), `página ${p.page} de ${p.total}`) });
          return { name: base + '-traduzido.cbz', data: out.cbzBytes, type: 'application/vnd.comicbook+zip' };
        }
        // texto/Markdown: mesmo motor do livro, saída no mesmo formato.
        const text = await book.text();
        const project = api.createProject({ pages: [text], glossary, pdfName: book.name });
        await api.automateTranslation(project, { provider, apiKey: cleanKey, endpoint,
          targetLanguage: language, signal: controller.signal, concurrency: 2, maxFixRounds: 1,
          onProgress: p => onStage('Traduzindo texto…', Math.round(p.part / p.total * 95),
            `parte ${p.part} de ${p.total}`) });
        const ext = /\.md$/i.test(book.name) ? '.md' : '.txt';
        return { name: base + '-traduzido' + ext,
          data: new TextEncoder().encode(api.exportMarkdown(project)), type: 'text/plain;charset=utf-8' };
      };
      let blob, filename;
      if (languages.length > 1) {
        const outs = [], failures = [];
        for (let i = 0; i < languages.length; i++) {
          try {
            const out = await runOne(languages[i]);
            outs.push({ name: out.name.replace(/(\.[^.]+)$/, '-' + languages[i].replace(/[^\p{L}\p{N}]+/gu, '-') + '$1'), data: out.data });
          } catch (error) {
            if (controller.signal.aborted) throw error;
            failures.push(`${languages[i]}: ${error?.message || error}`);
          }
        }
        if (!outs.length) throw new Error('Nenhuma língua terminou. ' + failures.join(' · '));
        if (failures.length) outs.push({ name: 'relatorio.txt', data: 'Não terminaram:\n' + failures.join('\n') });
        blob = new Blob([api.createZip(outs)], { type: 'application/zip' });
        filename = base + '-traduzido-varias-linguas.zip';
        if (failures.length) say('Terminei as que deram. Não terminaram: ' + failures.join(' · '));
      } else {
        const out = await runOne(languages[0]);
        blob = new Blob([out.data], { type: out.type });
        filename = out.name;
      }
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      downloadUrl = URL.createObjectURL(blob);
      const link = $('baixar');
      link.href = downloadUrl; link.download = filename; link.className = 'on';
      say(nextStep({ done: true }));
      link.click();
    } catch (error) {
      const aborted = error?.name === 'AbortError' || /abort|cancelada/i.test(error?.message || '');
      $('erro').className = 'on';
      $('erro').textContent = aborted
        ? 'Você parou a tradução. Aperta Traduzir para começar de novo.'
        : 'Não deu: ' + (error?.message || error);
      say(aborted ? 'Parei. Quando quiser, aperta Traduzir de novo.' : 'Deu um problema — olha a mensagem aqui embaixo.');
      onStage('Parado.', 0);
    } finally {
      $('traduzir').disabled = false;
      controller = null;
    }
  });
  // Fundo: um CD da banda de cada vez + música rolando, fora do
  // caminho crítico (idle/interação), um player só, texto opaco por
  // cima. ON/OFF discreto no rodapé; escolha guardada no aparelho.
  let music = null, coverTimer = null;
  const musicBtn = $('musica');
  const startBackground = async () => {
    if (music) return;
    try {
      const [{ CAPAS }, { createMusic }] = await Promise.all([
        import('./capas.js?v=labs48'), import('./musica.js?v=labs48')]);
      let i = Math.floor(Math.random() * CAPAS.length);
      const paint = () => { $('fundo-cd').style.backgroundImage = `url(${CAPAS[i % CAPAS.length]})`; i++; };
      paint();
      coverTimer = setInterval(() => { if (!document.hidden) paint(); }, 8000);
      music = createMusic({});
      const on = localStorage.getItem('tradutor-musica') !== 'off';
      music.setEnabled(on);
      musicBtn.textContent = on ? '🎵 música: ligada' : '🎵 música: desligada';
    } catch { musicBtn.textContent = '🎵 música: indisponível'; }
  };
  musicBtn.addEventListener('click', async () => {
    await startBackground();
    if (!music) return;
    const on = !music.enabled;
    music.setEnabled(on);
    localStorage.setItem('tradutor-musica', on ? 'on' : 'off');
    musicBtn.textContent = on ? '🎵 música: ligada' : '🎵 música: desligada';
  });
  if ('requestIdleCallback' in window) requestIdleCallback(startBackground, { timeout: 3000 });
  else setTimeout(startBackground, 1500);
  if ('serviceWorker' in navigator)
    addEventListener('load', () => navigator.serviceWorker.register('sw.js?v=labs48', { updateViaCache: 'none' }).catch(() => {}));
}
