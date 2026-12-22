// 1.1.51: Avançado explicado simples + tutoriais Google passo a passo
// (AI Studio grátis sem cartão AIza/AQ.; GitHub com login Google).
// 1.1.50: guia de arquivos + tutoriais "como faz?" em todas as opções
// (acessibilidade) + estado GitHub visível e honesto. Tutoriais pt/en;
// outras línguas caem em inglês por enquanto (declarado na tela e no
// diário — tradução total volta no fechamento, ritual do projeto).
export const FILE_GUIDE = [
  { ext: '.txt / .md', rank: 1, lightest: true,
    pt: '★ MAIS LEVE — recomendado. Transcrição/manuscrito: KB até poucos MB, abre instantâneo.',
    en: '★ LIGHTEST — recommended. Transcription/manuscript: KB to a few MB, opens instantly.' },
  { ext: '.srt / .vtt / .ass', rank: 2,
    pt: 'Legenda: dezenas de KB, bem leve.',
    en: 'Subtitles: tens of KB, very light.' },
  { ext: '.pdf (texto)', rank: 3,
    pt: 'Livro com texto selecionável: ~1–30 MB. Bom.',
    en: 'Book with selectable text: ~1–30 MB. Good.' },
  { ext: '.pdf (scan/foto)', rank: 4,
    pt: 'Scan é foto de página: 30–250 MB+, precisa OCR, lento e pesado no celular. Prefira transcrição .txt/.md; se só tiver scan, comprima ou divida em partes.',
    en: 'A scan is page photos: 30–250 MB+, needs OCR, slow and heavy on a phone. Prefer a .txt/.md transcription; if scan is all you have, compress or split it.' },
  { ext: '.cbz/.cbr/.cb7/.cbt / .zip/.rar/.7z/.tar / imagens', rank: 5,
    pt: 'Mangá/comics e pacote do cliente como veio: arquivo dentro de arquivo abre tudo (capítulos e PDFs um por um). O mais pesado (imagens); pasta de 400–600 imagens anda em lotes de 60 páginas.',
    en: 'Manga/comics and client packages as they come: archives inside archives open fully (chapters and PDFs one by one). The heaviest (images); a 400–600 image folder streams in 60-page batches.' },
  { ext: '.docx / .epub', rank: 6,
    pt: 'Não entram direto no 1 clique: exporte/converta pra .txt/.md (mais leve) ou PDF com texto.',
    en: 'Not accepted directly in 1-click: export/convert to .txt/.md (lightest) or text PDF.' },
];
export const DEAD_SEA = {
  pt: 'Exemplo — Manuscritos do Mar Morto: eu usaria a transcrição em .txt/.md (não o scan), um glossário de termos como Referência, modo juramentado ligado, Espelho ONU pra conferir lado a lado, e manteria [lacuna] onde o fragmento está quebrado — nunca completar o que falta.',
  en: 'Example — Dead Sea Scrolls: I would use the .txt/.md transcription (not the scan), a term glossary as Reference, sworn mode on, UN Mirror to check side by side, and keep [lacuna] where the fragment is broken — never fill in what is missing.',
};
// Cada tutorial: âncora na tela + passos simples pt/en.
export const TUTORIALS = [
  { id: 'arquivo', anchor: 'livro',
    pt: ['Toque em Adicionar o arquivo (ou solte o arquivo na tela).', 'Mais leve: .txt/.md. PDF scan é o pesado.', 'Pode adicionar vários de uma vez.', 'F5/fechar não perde: o guardado volta e Retomar continua sem regastar. Sai só o texto, pra IA da sua chave.'],
    en: ['Tap Add the file (or drop the file on the screen).', 'Lightest: .txt/.md. Scanned PDF is the heavy one.', 'You can add several at once.', 'Reload/close loses nothing: saved work returns and Resume continues without re-spending. Only the text leaves, to your key AI.'] },
  { id: 'manga', anchor: 'livro',
    pt: ['Mangá/quadrinhos: adicione o .cbz/.zip ou as imagens da página.',
      'Escolha a língua e toque em "Traduzir - estou com sorte". A visão da sua IA lê os balões; OCR local é só reserva.',
      'Diagramação: o site identifica todos os quadradinhos da página (painel, balão, legenda, placa) e lista no relatório/auditoria — quadradinho sem item lido aparece nomeado pra reler, nenhum some calado.',
      'Camada diplomática: a auditoria guarda, balão por balão, o texto original lido, a tradução, a caixa e quem trabalhou — restaurar não apaga a evidência.',
      'Português volta no mesmo lugar do japonês, sem fundo branco e do tamanho do quadradinho; onomatopeia desenhada fica com legenda no rodapé.',
      'Estação Espacial desligada lê melhor (visão ligada). Modelo local é reserva fraca e pode esquentar: só com celular frio.',
      'Saiu balão sem tradução ou com japonês sobrando? Toca em "Não funcionou? Clique aqui" — o ticket entra na hora e o código evolui dele.'],
    en: ['Manga/comics: add the .cbz/.zip or the page images.',
      'Pick the language and tap "Translate - I feel lucky". Your AI vision reads the balloons; local OCR is only a fallback.',
      'Layout: the site identifies every little box on the page (panel, balloon, caption, sign) and lists them in the report/audit — a box with no read item is named for re-reading, none vanish silently.',
      'Diplomatic layer: the audit keeps, balloon by balloon, the original text read, the translation, the box and who worked — restoring does not erase the evidence.',
      'Portuguese goes back where the Japanese was, no white background, exact box size; drawn sound effects stay with a footer legend.',
      'Space Station off reads better (vision on). The local model is a weak fallback and can heat the phone: cold phone only.',
      'A balloon came out untranslated or with Japanese left? Tap "Not working? Click here" — the ticket lands at once and the code evolves from it.'] },
  { id: 'referencia', anchor: 'carga-bloco',
    pt: ['Referência é opcional: glossário ou livro anterior com os termos certos.', 'Serve pra IA não inventar tradução de termo.', 'Arquivo leve .txt/.md/.csv funciona melhor que PDF scan.'],
    en: ['Reference is optional: a glossary or earlier book with the right terms.', 'It stops the AI inventing term translations.', 'A light .txt/.md/.csv beats a scanned PDF.'] },
  { id: 'chave', anchor: 'chave',
    pt: ['Chave grátis do Google, sem cartão: abre aistudio.google.com no navegador.', 'Entra com sua conta Google (a mesma do Gmail).', 'Toca em "Get API key" (pegar chave) e depois "Create API key" (criar chave). Se pedir projeto, aceita o que ele sugerir.', 'Copia a chave que aparece: ela começa com AIza ou AQ. — as duas servem aqui.', 'Volta nesta página e cola a chave no campo "Cole a chave". O site reconhece sozinho que é do Google.', 'A chave vai direto do seu navegador pra IA do Google. Nunca cole sua chave em ticket nem mande pra ninguém.', 'Outras chaves grátis sem cartão: freellms.org/?free=1&nocard=1 lista provedores grátis — é diretório de terceiros, confira limite e termos no provedor antes; a chave se pega no site do provedor, nunca nesse diretório.'],
    en: ['Free Google key, no card: open aistudio.google.com in your browser.', 'Sign in with your Google account (the same as Gmail).', 'Tap "Get API key", then "Create API key". If it asks for a project, accept the one it suggests.', 'Copy the key it shows: it starts with AIza or AQ. — both work here.', 'Come back to this page and paste the key into "Paste the key". The site detects it is Google on its own.', 'The key goes straight from your browser to Google AI. Never paste your key in a ticket or send it to anyone.', 'Other free no-card keys: freellms.org/?free=1&nocard=1 lists free providers — it is a third-party directory, check limits and terms at the provider first; get the key on the provider site, never from that directory.'] },
  { id: 'lingua', anchor: 'lingua',
    pt: ['Escolha a língua de saída.', 'Várias línguas (604) fica no Avançado — é o livro 604 vezes, confira a estimativa antes.', 'Língua fora da lista: campo ISO no Avançado, ex. ISO:ukr.'],
    en: ['Pick the output language.', 'Many languages (604) is in Advanced — that is the book 604 times, check the estimate first.', 'Language not listed: ISO field in Advanced, e.g. ISO:ukr.'] },
  { id: 'juramentado', anchor: 'juramentado',
    pt: ['Ligue pra termo exato, nada omitir/inventar, [N. do T.] quando não há equivalente.', 'Fé pública é ato do tradutor juramentado (TPIC) — o site não promete isso.', 'Sai laudo com SHA-256 pra conferir os arquivos.'],
    en: ['Turn on for exact terms, nothing omitted/invented, [N. do T.] when no equivalent exists.', 'Public faith is the sworn translator act (TPIC) — this site does not promise it.', 'You get a report with SHA-256 to verify the files.'] },
  { id: 'avancado', anchor: 'avancado',
    pt: ['Avançado é opcional: sem mexer aqui, o Traduzir já funciona. Liga só o que você entender e quiser.',
      'Espelho ONU: sai original e tradução lado a lado, pra conferir.',
      'OCR local: tenta ler PDF que é foto de página, aqui no aparelho. Lento, mas sem mandar a foto pra fora.',
      'IA Labs documentos (opcional, desligado): OCR na nuvem com sua conta/chave — Document AI (processor Enterprise Document OCR no seu Google Cloud, colar docai:PROJETO/LOCAL/PROCESSOR:TOKEN; estimativa em páginas/tokens antes, dinheiro só com preço informado pela pessoa) ou Gemini visão (sua chave Gemini, gasta tokens). Antes de enviar, o site mostra estimativa de páginas/blocos/tokens e pede confirmação; cancelar lê local e nada sai. Limite de páginas por lote e blocos ao mesmo tempo (1–3) é da pessoa; livro restrito/só local fica visível e bloqueado; Parar não inicia novos envios, mas o que já saiu pode terminar e ser cobrado; bloco pronto não reenvia ao retomar. Volta texto por página, sem layout/arte, trecho ilegível marcado. Chave/token não ficam guardados; Modo Missão barra.',
      'Estação Espacial: traduz sem internet, com IA neste aparelho. Mais fraca e lenta — é pra emergência.',
      'Consenso: pergunta pra até 3 IAs nas partes difíceis e fica com a resposta do meio. Gasta mais chave.',
      'Pivotamento: traduz primeiro pro inglês e depois pra língua final. Ajuda em língua rara, pode perder nuance.',
      'Enterprise: manda até 16 partes ao mesmo tempo. Só vale se sua conta de IA aguenta esse ritmo.',
      'Página primeiro: começa traduzindo pela página que você indicar (a que importa).',
      'Várias línguas (604): o mesmo livro em muitas línguas — gasta a chave uma vez por língua. Confere a estimativa.',
      'Modo Missão e gravar sessão também ficam aqui dentro.'],
    en: ['Advanced is optional: Translate already works without touching it. Turn on only what you understand and want.',
      'UN Mirror: original and translation side by side, to check.',
      'Local OCR: tries to read a PDF that is page photos, here on the device. Slow, but the photo never leaves.',
      'IA Labs documents (optional, off): cloud OCR with your account/key — Document AI (Enterprise Document OCR processor in your Google Cloud, paste docai:PROJECT/LOCATION/PROCESSOR:TOKEN; pages/tokens estimate first, money only with a price the person enters) or Gemini vision (your Gemini key, spends tokens). Before sending, the site shows a pages/chunks/tokens estimate and asks confirmation; cancel reads locally and nothing leaves. Pages-per-batch and chunks-at-a-time (1–3) limits are the person’s; restricted/local-only stays visible and blocked; Stop starts no new sends, but what already left may finish and be charged; finished chunks are not resent on Resume. Text per page returns, no layout/art, illegible spans marked. Key/token not saved; Mission Mode blocks it.',
      'Space Station: translates with no internet, AI on this device. Weaker and slower — for emergencies.',
      'Consensus: asks up to 3 AIs on hard parts and keeps the middle answer. Spends more key.',
      'Pivoting: translates into English first, then into the final language. Helps rare languages, can lose nuance.',
      'Enterprise: sends up to 16 parts at once. Only worth it if your AI account handles that pace.',
      'Page first: starts translating from the page you pick (the one that matters).',
      'Many languages (604): the same book in many languages — spends key once per language. Check the estimate.',
      'Mission Mode and session recording also live in here.'] },
  { id: 'previa', anchor: 'previa-vm',
    pt: ['A prévia mostra a página e as IAs trabalhando, ao vivo.', 'Texto que forma é rascunho — o final sai no download.', 'Pode desligar a prévia se o celular estiver lento.'],
    en: ['The preview shows the page and the AIs working, live.', 'Forming text is a draft — the final is in the download.', 'Turn the preview off if the phone is slow.'] },
  { id: 'missao', anchor: 'avancado',
    pt: ['Modo Missão (no Avançado): nada gravado no aparelho, só memória da aba.', 'Fechar/matar a aba perde o não baixado — baixe o parcial sempre que der.', 'Destruição forense apaga guardado/chaves/caches deste app e recarrega limpo.'],
    en: ['Mission Mode (in Advanced): nothing stored on the device, tab memory only.', 'Closing/killing the tab loses anything not downloaded — download partials often.', 'Forensic destruction clears this app\u2019s saved data/keys/caches and reloads clean.'] },
  { id: 'ticket', anchor: 'relatar-problema',
    pt: ['Deu defeito? Toca em "Não funcionou? Clique aqui" (rodapé): um toque e o ticket sanitizado (sem chave, sem livro, sem nome de arquivo) vai pro GitHub sozinho, sem conta e sem escrever nada.',
      'Chegou: a tela mostra o número da issue. Escrever na prévia é opcional, pra quem quiser.',
      'Se o envio automático falhar, a prévia abre com copiar/abrir no GitHub de reserva — nada é dado como enviado sem prova.',
      'Modo Missão, livro restrito ou gravar desligado: não envia sozinho; só copiar/manual.'],
    en: ['Something broke? Tap "Not working? Click here" (footer): one tap sends the sanitized ticket (no key, no book, no filename) to GitHub automatically, no account and nothing to write.',
      'Sent: the screen shows the issue number. Writing in the preview is optional.',
      'If automatic sending fails, the preview opens with copy/open-on-GitHub fallback — nothing is claimed as sent without proof.',
      'Mission Mode, restricted book or recording off: no automatic send; copy/manual only.'] },
  { id: 'folgado', anchor: 'botao-folgado',
    pt: ['Botão do folgado da IA: cola quantas chaves quiser (20+, NEC, IBM, desconhecida via gateway:URL|MODELO|CHAVE).', 'Sua IA monta textos/ordem/tema/glossário num molde seguro — código executável nunca; custo dito antes, teto de chamadas, prévia e desfazer.', 'Mar Morto: transcrição leve + juramentado + [lacuna]. Boleto: confira número/código antes de mandar texto pra IA.'],
    en: ['Lazy-AI button: paste as many keys as you want (20+, NEC, IBM, unknown via gateway:URL|MODEL|KEY).', 'Your AI sets up texts/order/theme/glossary in a safe template — never executable code; cost stated first, call cap, preview and undo.', 'Dead Sea: light transcription + sworn + [lacuna]. Bill: check numbers/barcode before sending text to an AI.'] },
  { id: 'log-eta', anchor: 'progresso',
    pt: ['A barra só anda com parte pronta (peso = tamanho da parte); esperando IA ela para e mostra os segundos.', 'ETA sai do ritmo real depois da 1ª parte pronta — antes disso, "estimando".', 'Um log só: progresso, cada chamada à IA (provedor/modelo/chave, tempos), etapa e erros, tudo na mesma caixa. Sem chave, sem texto do livro, sem nome de arquivo; dá pra copiar e ele vai sanitizado no ticket.'],
    en: ['The bar only moves with finished parts (weight = part size); waiting for the AI it holds and shows the seconds.', 'ETA comes from the real pace after the first finished part — before that, "estimating".', 'One single log: progress, each AI call (provider/model/key, timing), stage and errors, all in the same box. No key, no book text, no filename; you can copy it and it goes sanitized into the ticket.'] },
  { id: 'musica', anchor: 'musica',
    pt: ['Música da banda Rubik\u2019s Cube Human Rights de fundo.', 'Toque pra ligar/desligar; desligada não carrega o YouTube.'],
    en: ['Rubik\u2019s Cube Human Rights band music in the background.', 'Tap to turn on/off; off loads no YouTube at all.'] },
];
export const validGithubUser = name => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(String(name || '').trim());
export function githubUserFromApi(data, asked) {
  if (!data || !validGithubUser(data.login)) return null;
  if (asked && String(data.login).toLowerCase() !== String(asked).trim().toLowerCase()) return null;
  return { login: data.login,
    avatar: /^https:\/\/avatars\.githubusercontent\.com\//.test(data.avatar_url || '') ? data.avatar_url : '' };
}
const L = lang => String(lang || 'pt').toLowerCase().startsWith('en') ? 'en'
  : String(lang || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
export function mountGuia({ say = () => {}, missionOn = () => false } = {}) {
  const $ = id => document.getElementById(id);
  let githubUser = null;
  try { const raw = localStorage.getItem('tradutor-github-user');
    if (raw) githubUser = githubUserFromApi(JSON.parse(raw)); } catch {}
  const renderers = [];
  const rerender = () => renderers.forEach(fn => { try { fn(L(document.documentElement.lang)); } catch {} });
  const details = (id, titlePt, titleEn) => {
    const d = document.createElement('details'); d.id = id; d.className = 'como-faz';
    const s = document.createElement('summary'); d.append(s);
    renderers.push(lang => { s.textContent = lang === 'en' ? titleEn : titlePt; });
    return d;
  };
  // 1.1.106 KISS: ajuda UMA vez só, recolhida no fim. Antes eram 12
  // "Como faz?" repetidos + explicação do Avançado duplicando os
  // tutoriais de chave/ticket + barra GitHub no topo.
  const help = details('ajuda', 'Ajuda (como faz)', 'Help (how it works)');
  help.className = 'bolha';
  const footerEl = document.querySelector('footer');
  if (footerEl) footerEl.before(help); else document.querySelector('main')?.append(help);
  const TITLES = { arquivo: ['Arquivo', 'File'], manga: ['Mangá e quadradinhos', 'Manga and little boxes'], referencia: ['Referência (termos)', 'Reference (terms)'],
    chave: ['Chave de IA grátis', 'Free AI key'], lingua: ['Língua', 'Language'],
    juramentado: ['Tradução juramentada', 'Sworn translation'], avancado: ['Avançado, em palavras simples', 'Advanced, in plain words'],
    previa: ['Prévia', 'Preview'], missao: ['Modo Missão', 'Mission Mode'],
    ticket: ['Relatar problema (ticket)', 'Report a problem (ticket)'],
    folgado: ['Montar com sua IA', 'Set up with your AI'], 'log-eta': ['Progresso e tempo estimado', 'Progress and time estimate'],
    musica: ['Música', 'Music'] };
  const guide = details('guia-arquivos', 'Que arquivo eu ponho? (do mais leve ao mais pesado)',
    'Which file do I add? (lightest to heaviest)');
  const guideBody = document.createElement('div'); guide.append(guideBody);
  renderers.push(lang => { guideBody.textContent = '';
    const ul = document.createElement('ul');
    for (const f of FILE_GUIDE) { const li = document.createElement('li');
      li.textContent = `${f.ext} — ${f[lang]}`; if (f.lightest) li.style.fontWeight = '700';
      ul.append(li); }
    const ex = document.createElement('p'); ex.className = 'nota'; ex.textContent = DEAD_SEA[lang];
    const cap = document.createElement('p'); cap.className = 'nota';
    cap.textContent = lang === 'en'
      ? 'Folder totals can pass 100 MB: images/archives stream in batches up to 300 MB per file; PDF up to 100 MB per file. Reference/training load is optional.'
      : 'O total da pasta pode passar de 100 MB: imagem/compactado anda em lotes até 300 MB por arquivo; PDF até 100 MB por arquivo. Referência/carga é opcional.';
    guideBody.append(ul, ex, cap); });
  help.append(guide);
  for (const t of TUTORIALS) {
    const [titlePt, titleEn] = TITLES[t.id] || [t.id, t.id];
    const d = details('como-faz-' + t.id, titlePt, titleEn);
    const ol = document.createElement('ol'); d.append(ol);
    renderers.push(lang => { ol.textContent = '';
      for (const step of t[lang]) { const li = document.createElement('li');
        li.textContent = step; ol.append(li); }
      if (!String(document.documentElement.lang || 'pt').toLowerCase().startsWith('pt')
        && !String(document.documentElement.lang || '').toLowerCase().startsWith('en')) {
        const li = document.createElement('li');
        li.textContent = '(tutorials in PT/EN for now)'; ol.append(li); } });
    help.append(d);
  }
  // Links dos tutoriais de chave: VISÍVEIS na seção da chave da tela
  // principal (pedido de campo: enterrados na Ajuda recolhida ninguém
  // achava) e também dentro da Ajuda, com o tutorial passo a passo.
  (() => { const mkLink = (href, id) => { const a = document.createElement('a');
      a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.id = id;
      a.style.color = '#7ee787'; return a; };
    const KEY_LINKS = [
      ['https://aistudio.google.com/', 'link-ai-studio',
        'Google AI Studio (chave grátis, sem cartão)',
        'Google AI Studio (free key, no card)'],
      ['https://console.groq.com/keys', 'link-groq',
        'Groq (chave grátis)', 'Groq (free key)'],
      ['https://cloud.sambanova.ai/', 'link-sambanova',
        'SambaNova (chave grátis)', 'SambaNova (free key)'],
      ['https://openrouter.ai/keys', 'link-openrouter',
        'OpenRouter (chave)', 'OpenRouter (key)'],
      ['https://freellms.org/?free=1&nocard=1', 'link-freellms',
        'FreeLLMs (diretório de chaves grátis, terceiro)',
        'FreeLLMs (free-key directory, third party)'],
      ['https://github.com/signup', 'link-github-signup',
        'Criar conta no GitHub com o Google',
        'Create a GitHub account with Google']];
    const build = (idPrefix, short) => {
      const p = document.createElement('p'); p.className = 'nota';
      p.id = idPrefix + 'chave-links';
      const anchors = KEY_LINKS.map(([href, slug, pt, en]) => {
        const a = mkLink(href, idPrefix + slug);
        a.dataset.pt = short ? pt.split(' (')[0] : pt;
        a.dataset.en = short ? en.split(' (')[0] : en;
        return a; });
      anchors.forEach((a, i) => { if (i) p.append(document.createTextNode(' · ')); p.append(a); });
      renderers.push(lang => anchors.forEach(a => {
        a.textContent = lang === 'en' ? a.dataset.en : a.dataset.pt; }));
      return p; };
    help.append(build('', false));
    const keyBox = document.getElementById('chave-empresa');
    if (keyBox && !document.getElementById('principal-chave-links')) {
      const visible = build('principal-', true);
      const label = document.createElement('span');
      renderers.push(lang => { label.textContent = lang === 'en'
        ? 'No key? Get a free one: ' : 'Sem chave? Pega uma grátis: '; });
      visible.prepend(label);
      keyBox.after(visible);
    }
  })();
  // Estado GitHub visível e honesto: site estático NÃO lê sessão do
  // github.com (outra origem, sem backend). O que dá: marcar neste
  // aparelho + conferir conta pública pela API. Nunca fingir login.
  const bar = document.createElement('div'); bar.id = 'github-status';
  bar.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px';
  const status = document.createElement('span'); status.className = 'nota';
  status.setAttribute('aria-live', 'polite');
  const input = document.createElement('input'); input.id = 'github-usuario';
  input.type = 'text'; input.autocomplete = 'off'; input.style.width = '150px';
  const check = document.createElement('button'); check.type = 'button';
  check.className = 'mini'; check.id = 'github-conferir';
  const clear = document.createElement('button'); clear.type = 'button';
  clear.className = 'mini'; clear.id = 'github-trocar';
  const avatar = document.createElement('img'); avatar.alt = ''; avatar.width = 24; avatar.height = 24;
  avatar.style.borderRadius = '50%'; avatar.hidden = true;
  bar.append(avatar, status, input, check, clear);
  const entrar = $('entrar-github');
  if (entrar) help.append(entrar);
  help.append(bar);
  let clickedLogin = false;
  try { clickedLogin = localStorage.getItem('tradutor-github-entrou') === '1'; } catch {}
  document.addEventListener('tradutor-github-entrou', () => { clickedLogin = true;
    if (!missionOn()) try { localStorage.setItem('tradutor-github-entrou', '1'); } catch {}
    rerender(); });
  renderers.push(lang => {
    input.placeholder = lang === 'en' ? 'your GitHub user' : 'seu usuário GitHub';
    input.setAttribute('aria-label', input.placeholder);
    check.textContent = lang === 'en' ? 'Check account' : 'Conferir conta';
    clear.textContent = lang === 'en' ? 'Change/clear' : 'Trocar/apagar';
    clear.hidden = !githubUser && !clickedLogin;
    avatar.hidden = !githubUser?.avatar;
    if (githubUser?.avatar) avatar.src = githubUser.avatar;
    status.textContent = githubUser
      ? (lang === 'en' ? `GitHub: @${githubUser.login} — account checked on this device`
        : `GitHub: @${githubUser.login} — conta conferida neste aparelho`)
      : clickedLogin
        ? (lang === 'en' ? 'GitHub: you opened the login — type your user to check it here'
          : 'GitHub: você abriu o login — digite seu usuário pra conferir aqui')
        : (lang === 'en' ? 'GitHub: not checked on this device yet'
          : 'GitHub: ainda não conferido neste aparelho');
  });
  check.addEventListener('click', async () => {
    const name = input.value.trim();
    if (!validGithubUser(name)) { say('Usuário GitHub inválido: letras, números e hífen, até 39. / Invalid GitHub user.'); return; }
    try {
      const r = await fetch('https://api.github.com/users/' + encodeURIComponent(name),
        { headers: { accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(String(r.status));
      githubUser = githubUserFromApi(await r.json(), name);
      if (!githubUser) throw new Error('mismatch');
      if (!missionOn()) try { localStorage.setItem('tradutor-github-user',
        JSON.stringify({ login: githubUser.login, avatar_url: githubUser.avatar })); } catch {}
      say(`Conta @${githubUser.login} conferida neste aparelho. O site não lê sua sessão do GitHub — o ticket automático não precisa de conta.`);
    } catch { say('Não consegui conferir essa conta agora (rede ou usuário inexistente). O ticket funciona igual.'); }
    rerender();
  });
  clear.addEventListener('click', () => { githubUser = null; clickedLogin = false;
    try { localStorage.removeItem('tradutor-github-user');
      localStorage.removeItem('tradutor-github-entrou'); } catch {}
    rerender(); });
  new MutationObserver(rerender).observe(document.documentElement,
    { attributes: true, attributeFilter: ['lang'] });
  rerender();
  return { githubUser: () => githubUser?.login || '' };
}
