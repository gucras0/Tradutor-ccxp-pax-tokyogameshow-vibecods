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
  { ext: '.cbz / .zip / imagens', rank: 5,
    pt: 'Mangá/comics: o mais pesado (imagens). Divida por capítulo se passar de ~100 MB.',
    en: 'Manga/comics: the heaviest (images). Split by chapter past ~100 MB.' },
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
    pt: ['Toque em Adicionar o arquivo (ou solte o arquivo na tela).', 'Mais leve: .txt/.md. PDF scan é o pesado.', 'Pode adicionar vários de uma vez.'],
    en: ['Tap Add the file (or drop the file on the screen).', 'Lightest: .txt/.md. Scanned PDF is the heavy one.', 'You can add several at once.'] },
  { id: 'referencia', anchor: 'carga-bloco',
    pt: ['Referência é opcional: glossário ou livro anterior com os termos certos.', 'Serve pra IA não inventar tradução de termo.', 'Arquivo leve .txt/.md/.csv funciona melhor que PDF scan.'],
    en: ['Reference is optional: a glossary or earlier book with the right terms.', 'It stops the AI inventing term translations.', 'A light .txt/.md/.csv beats a scanned PDF.'] },
  { id: 'chave', anchor: 'chave',
    pt: ['Sem chave? aistudio.google.com → Get API key → Create API key. Grátis, sem cartão.', 'Cole a chave aqui: começa com AIza ou AQ. — o site reconhece sozinho.', 'A chave vai direto do seu navegador pra IA; nunca cole chave em ticket.'],
    en: ['No key? aistudio.google.com → Get API key → Create API key. Free, no card.', 'Paste the key here: it starts with AIza or AQ. — the site detects it.', 'The key goes straight from your browser to the AI; never paste a key in a ticket.'] },
  { id: 'lingua', anchor: 'lingua',
    pt: ['Escolha a língua de saída.', 'Várias línguas (386) fica no Avançado — é o livro 386 vezes, confira a estimativa antes.', 'Língua fora da lista: campo ISO no Avançado, ex. ISO:ukr.'],
    en: ['Pick the output language.', 'Many languages (386) is in Advanced — that is the book 386 times, check the estimate first.', 'Language not listed: ISO field in Advanced, e.g. ISO:ukr.'] },
  { id: 'juramentado', anchor: 'juramentado',
    pt: ['Ligue pra termo exato, nada omitir/inventar, [N. do T.] quando não há equivalente.', 'Fé pública é ato do tradutor juramentado (TPIC) — o site não promete isso.', 'Sai laudo com SHA-256 pra conferir os arquivos.'],
    en: ['Turn on for exact terms, nothing omitted/invented, [N. do T.] when no equivalent exists.', 'Public faith is the sworn translator act (TPIC) — this site does not promise it.', 'You get a report with SHA-256 to verify the files.'] },
  { id: 'avancado', anchor: 'avancado',
    pt: ['Espelho ONU: original e tradução lado a lado.', 'OCR local: lê PDF scan no aparelho (lento).', 'Estação Espacial: sem rede, IA local. Consenso: até 3 IAs nas partes críticas (gasta mais).', 'Enterprise: até 16 partes por vez, a vazão é a da sua conta.'],
    en: ['UN Mirror: original and translation side by side.', 'Local OCR: reads scanned PDF on-device (slow).', 'Space Station: no network, local AI. Consensus: up to 3 AIs on critical parts (costs more).', 'Enterprise: up to 16 parts at once, throughput is your account\u2019s.'] },
  { id: 'previa', anchor: 'previa-vm',
    pt: ['A prévia mostra a página e as IAs trabalhando, ao vivo.', 'Texto que forma é rascunho — o final sai no download.', 'Pode desligar a prévia se o celular estiver lento.'],
    en: ['The preview shows the page and the AIs working, live.', 'Forming text is a draft — the final is in the download.', 'Turn the preview off if the phone is slow.'] },
  { id: 'missao', anchor: 'avancado',
    pt: ['Modo Missão (no Avançado): nada gravado no aparelho, só memória da aba.', 'Fechar/matar a aba perde o não baixado — baixe o parcial sempre que der.', 'Destruição forense apaga guardado/chaves/caches deste app e recarrega limpo.'],
    en: ['Mission Mode (in Advanced): nothing stored on the device, tab memory only.', 'Closing/killing the tab loses anything not downloaded — download partials often.', 'Forensic destruction clears this app\u2019s saved data/keys/caches and reloads clean.'] },
  { id: 'ticket', anchor: 'relatar-problema',
    pt: ['Deu defeito? Contribua doando tokens e submetendo tickets: monta o ticket sem chave e sem livro.', 'Você lê a prévia, edita e envia em 1 clique pro GitHub.', 'Sem conta: crie grátis com login do Google, ou copie o ticket.'],
    en: ['Something broke? Report a problem builds the ticket with no key and no book.', 'You read the preview, edit, and send in 1 click to GitHub.', 'No account: create one free with Google sign-in, or copy the ticket.'] },
  { id: 'folgado', anchor: 'botao-folgado',
    pt: ['Botão do folgado da IA: cola quantas chaves quiser (20+, NEC, IBM, desconhecida via gateway:URL|MODELO|CHAVE).', 'Sua IA monta textos/ordem/tema/glossário num molde seguro — código executável nunca; custo dito antes, teto de chamadas, prévia e desfazer.', 'Mar Morto: transcrição leve + juramentado + [lacuna]. Boleto: confira número/código antes de mandar texto pra IA.'],
    en: ['Lazy-AI button: paste as many keys as you want (20+, NEC, IBM, unknown via gateway:URL|MODEL|KEY).', 'Your AI sets up texts/order/theme/glossary in a safe template — never executable code; cost stated first, call cap, preview and undo.', 'Dead Sea: light transcription + sworn + [lacuna]. Bill: check numbers/barcode before sending text to an AI.'] },
  { id: 'log-eta', anchor: 'progresso',
    pt: ['A barra só anda com parte pronta (peso = tamanho da parte); esperando IA ela para e mostra os segundos.', 'ETA sai do ritmo real depois da 1ª parte pronta — antes disso, "estimando".', 'O log mostra cada chamada: provedor/modelo/chave, TTFT, streaming, 429, tempo. Sem chave e sem texto do livro; dá pra copiar.'],
    en: ['The bar only moves with finished parts (weight = part size); waiting for the AI it holds and shows the seconds.', 'ETA comes from the real pace after the first finished part — before that, "estimating".', 'The log shows each call: provider/model/key, TTFT, streaming, 429, timing. No key, no book text; you can copy it.'] },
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
  // Guia de arquivos visível junto do upload.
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
      ? 'Practical cap: past ~100 MB the original is not stored on the device (resume needs re-adding the file). Reference/training load is optional.'
      : 'Teto prático: acima de ~100 MB o original não fica guardado no aparelho (retomar pede adicionar de novo). Referência/carga é opcional.';
    guideBody.append(ul, ex, cap); });
  $('livro-lista')?.after(guide);
  // Tutoriais em todas as opções, recolhidos (KISS), aria no summary.
  for (const t of TUTORIALS) {
    const anchor = $(t.anchor); if (!anchor) continue;
    const d = details('como-faz-' + t.id, 'Como faz?', 'How does it work?');
    d.querySelector('summary').setAttribute('aria-label',
      'Como faz: ' + t.id + ' / How it works: ' + t.id);
    const ol = document.createElement('ol'); d.append(ol);
    renderers.push(lang => { ol.textContent = '';
      for (const step of t[lang]) { const li = document.createElement('li');
        li.textContent = step; ol.append(li); }
      if (!String(document.documentElement.lang || 'pt').toLowerCase().startsWith('pt')
        && !String(document.documentElement.lang || '').toLowerCase().startsWith('en')) {
        const li = document.createElement('li');
        li.textContent = '(tutorials in PT/EN for now)'; ol.append(li); } });
    const host = anchor.closest('section,details,footer') || anchor;
    host.append(d);
  }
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
  if (entrar) entrar.after(bar); else document.querySelector('h1')?.before(bar);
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
      say(`Conta @${githubUser.login} conferida neste aparelho. O site não lê sua sessão do GitHub — quem envia o ticket é você, logado lá.`);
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
