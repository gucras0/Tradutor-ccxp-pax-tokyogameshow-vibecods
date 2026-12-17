// Qwen raw 16/12/2026: CSP sem script inline, entrada alinhada ao
// detectKind, comentários sem drift; relay/fila/sonda já corrigidos
// localmente entram como regressão nomeada.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectKind } from '../assets/basico.js';
import { handleSambaNovaRelay } from '../../../../../sala-agentes/relay/sambanova-worker.mjs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const index = read('../index.html');
const sw = read('../sw.js');
const gate = read('../assets/gate.js');
const fanout = read('../assets/fanout.js');
const credits = read('../CREDITS.md');
const notice = read('../NOTICE.md');

const csp = index.match(/Content-Security-Policy" content="([^"]+)"/)[1];
const directive = name => csp.split(';').find(d => d.trim().startsWith(name + ' ')) || '';
assert.doesNotMatch(directive('script-src'), /'unsafe-inline'/,
  'script-src sem unsafe-inline: boot mora em arquivo próprio');
assert.doesNotMatch(index, /<script(?![^>]*\bsrc=)[^>]*>/,
  'index sem script inline');
const version = JSON.parse(read('../package.json')).version;
assert.ok(index.includes(`<script type=module src="./assets/boot.js?v=${version}"></script>`),
  'boot externo versionado');
for (const host of ['https://cdn.jsdelivr.net', 'https://www.youtube.com',
  'https://translate.google.com', 'https://translate.googleapis.com'])
  assert.ok(directive('script-src').includes(host), `script-src nomeia ${host}`);
assert.ok(directive('style-src').includes('https://www.gstatic.com'),
  'style do Google Tradutor opcional nomeado, sem abrir https: inteiro');
assert.ok(directive('frame-src').includes('https://translate.google.com'),
  'frame do Google Tradutor opcional nomeado');
assert.match(sw, /'boot'/, 'boot no inventário de módulos do SW');
assert.match(sw, /v\('assets\/boot\.js'\)/, 'boot no precache essencial');

const accept = index.match(/id="livro"[^>]*accept="([^"]+)"/)[1]
  .split(',').map(s => s.trim().replace(/^\./, '')).sort();
const supported = ['pdf', 'epub', 'cbz', 'zip', 'cbr', 'rar', 'cb7', '7z', 'cbt', 'tar',
  'tgz', 'tar.gz', 'tar.bz2', 'tar.xz', 'tar.zst', 'png', 'jpg', 'jpeg', 'webp',
  'gif', 'bmp', 'srt', 'vtt', 'ass', 'ssa', 'txt', 'md', 'markdown'].sort();
assert.deepEqual(accept, supported,
  'seletor oferece exatamente o que detectKind sabe traduzir');
for (const ext of supported)
  assert.ok(detectKind('arquivo.' + ext), `detectKind reconhece .${ext}`);
for (const ext of ['mobi', 'docx']) // epub de mangá entra desde a 370
  assert.equal(detectKind('arquivo.' + ext), null,
    `.${ext} é saída, não entrada prometida`);
assert.match(index, /Entra PDF\/mangá\/EPUB\/legenda\/texto · Sai PDF\+EPUB\+MOBI/,
  'tela separa entrada de saída sem prometer EPUB/MOBI/DOCX de entrada');

assert.doesNotMatch(gate, /NÃO publicado/, 'gate publicado não se diz não publicado');
assert.doesNotMatch(fanout, /NÃO publicado/, 'fanout no raw não se diz não publicado');

const upstream = async () => new Response('{"error":{"message":"lotado"}}', {
  status: 429,
  headers: { 'Content-Type': 'application/json', 'Retry-After': '7',
    'x-ratelimit-remaining-requests': '0' },
});
const relay = await handleSambaNovaRelay(new Request(
  'https://relay.example/v1/chat/completions', {
    method: 'POST',
    headers: { Origin: 'https://gucras0.github.io',
      Authorization: 'Bearer chave-da-pessoa', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-oss-120b',
      messages: [{ role: 'user', content: 'oi' }] }),
  }), upstream);
assert.equal(relay.status, 429);
assert.equal(relay.headers.get('Retry-After'), '7', 'relay repassa Retry-After');
assert.equal(relay.headers.get('x-ratelimit-remaining-requests'), '0');
assert.match(relay.headers.get('Access-Control-Expose-Headers') || '',
  /Retry-After/, 'navegador consegue ler a espera');
for (const name of ['Qwen', 'Google/Gemini', 'Perplexity', 'GitHub Copilot',
  'ChatGPT', 'DeepSeek', 'Nemotron', 'Claude Code', 'Grok', 'Hayaku'])
  assert.ok(credits.includes(name), `créditos citam ${name}`);
assert.match(notice, /CREDITS\.md/, 'NOTICE aponta créditos');
console.log('qwen raw CSP/entrada/drift OK');
