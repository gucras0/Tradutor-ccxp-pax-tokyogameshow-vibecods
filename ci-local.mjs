// CI local = mesmo roteiro do workflow do GitHub, rodável na mão:
//   node ci-local.mjs
// 1) sintaxe de todo assets/*.js  2) 23 testes do qualidade.js
// 3) suíte inteira  4) versão única (index x assets)  5) CSP mínima.
// Sai com código != 0 se qualquer etapa falhar. Sem dependência.
import { execFile, execFileSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
const execFileP = promisify(execFile);
import { readdirSync, readFileSync, existsSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const run = (label, args) => {
  console.log('\n== ' + label + ' ==');
  execFileSync(process.execPath, args, { stdio: 'inherit' });
};
let failed = 0;
const falhasCi = [];
// CI GitHub 1.2.5 falhou 2m37 e a anotacao so dizia exit code 1:
// cada falha vira ::error nomeada + resumo diagnostico, sem esconder.
const anotarFalha = (label, e) => {
  const msg = String(e?.message || e).slice(0, 30000);
  falhasCi.push(label + ': ' + msg);
  console.error('FALHOU: ' + label + ' — ' + msg);
  if (process.env.GITHUB_ACTIONS)
    console.log('::error title=CI ' + label.replace(/[%\r\n]/g, ' ') + '::' +
      msg.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A'));
};
const step = (label, fn) => { try { fn(); console.log('ok: ' + label); } catch (e) { failed++; anotarFalha(label, e); } };
const stepAsync = async (label, fn) => { try { await fn(); console.log('ok: ' + label); } catch (e) { failed++; anotarFalha(label, e); } };
// CI GitHub 5m22 sequencial (727 testes): pool multi-threading com
// teto de consumo — nucleos da maquina, maximo 8, CI_CONCURRENCY
// ajusta (1 volta ao sequencial). Falhas coletadas todas, ordenadas.
const CONC = Math.max(1, Math.min(8,
  Number(process.env.CI_CONCURRENCY) || availableParallelism()));
async function pool(items, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(CONC, items.length) },
    async () => { while (i < items.length) { const k = i++;
      out[k] = await fn(items[k]); } }));
  return out;
}
console.log('CI concorrencia: ' + CONC + ' (CI_CONCURRENCY ajusta)');

await stepAsync('sintaxe assets/*.js', async () => {
  const falhas = (await pool(
    readdirSync('assets').filter(f => f.endsWith('.js')),
    async f => { try {
      await execFileP(process.execPath, ['--check', 'assets/' + f]);
      return null;
    } catch { return f; } })).filter(Boolean);
  if (falhas.length) throw new Error('sintaxe: ' + falhas.join(', '));
});
step('qualidade.js: 23 testes', () => run('node --test tests/qualidade.test.mjs', ['--test', 'tests/qualidade.test.mjs']));
await stepAsync('suíte inteira', async () => {
  // Frente 0 (12/12/2026): o for abortava no 1º teste que falhava e
  // mascarava todos os seguintes ("1 etapa falhou" escondia o resto).
  // Agora roda TODOS, coleta cada falha e lista no fim; exit != 0
  // continua. maxBuffer: pipe padrão de 1 MB virava ENOBUFS = falha
  // falsa em teste com saída grande.
  const arquivos = readdirSync('tests')
    .filter(f => f.endsWith('.test.mjs')).sort();
  // Testes com teto de tempo medido nao competem por CPU no pool:
  // faixa serial depois, senao o relogio mente (flaky de consumo).
  const SERIAIS = new Set(['abertura-kiss-velocidade.test.mjs',
    'auditoria-qwen-1170.test.mjs', 'fazer-tarefas-229.test.mjs',
    'multilingue.test.mjs', 'olho-canvas-encaixe-11138.test.mjs',
    'passo4-catalogo-7322-11136.test.mjs',
    'pool-chaves-workstealing.test.mjs',
    'perfis-benchmark-11147.test.mjs',
    'sete-mil-linguas-vizine.test.mjs',
    'ticket13-referencia-leve.test.mjs',
    'tickets-mobi-foto-manga-310.test.mjs',
    'vlm-layout-optin-11139.test.mjs',
    'workers-glossario-vivo-11144.test.mjs',
    // CI #116 remota: 4 importadores pesados de manga.js falharam
    // no pool (local verde); seriais, sem competir por CPU/memoria.
    'parcial21-433.test.mjs','parcial26-436.test.mjs',
    'ping-local-183.test.mjs','qwen-contexto-1235.test.mjs',
    // CI publico v1.2.165 #397: pagina3 cancelou no pool; teste de
    // prazo/relógio nao compete por CPU (serial, como os acima).
    'pagina3-600-seis-12158.test.mjs']);
  const rodar = async f => {
    try {
      await execFileP(process.execPath, ['tests/' + f],
        { maxBuffer: 64 * 1024 * 1024 });
      return null;
    } catch (e) {
      const msg = [e?.stderr, e?.stdout].map(b => b ? String(b).trim() : '')
        .filter(Boolean).join(' | ') || String(e?.message || e);
      const linhas=msg.split('\n').filter(Boolean);
      const trecho=linhas.length<=10?linhas:[...linhas.slice(0,5),'...',...linhas.slice(-5)];
      return `${f}: ${trecho.join(' | ')}`;
    }
  };
  const falhas = (await pool(
    arquivos.filter(f => !SERIAIS.has(f)), rodar)).filter(Boolean);
  for (const f of arquivos.filter(f => SERIAIS.has(f))) {
    const falha = await rodar(f);
    if (falha) falhas.push(falha);
  }
  falhas.sort();
  if (falhas.length)
    throw new Error(`${falhas.length} arquivo(s) falharam:\n  ` + falhas.join('\n  '));
});
step('contrato do ticket (Qwen)', () => run('node tests/ticket-contract.mjs', ['tests/ticket-contract.mjs']));
step('versão única index x assets', () => {
  const index = readFileSync('index.html', 'utf8');
  const m = index.match(/\?v=(\d+\.\d+\.\d+)/);
  if (!m) throw new Error('index sem ?v=X.Y.Z');
  const v = m[1];
  for (const dir of ['assets', '.']) {
    for (const f of readdirSync(dir)) {
      if (!/\.(js|html)$/.test(f)) continue;
      const text = readFileSync(dir + '/' + f, 'utf8');
      const other = [...text.matchAll(/\?v=([0-9][A-Za-z0-9.]*)/g)].map(x => x[1]).filter(x => x !== v);
      if (other.length) throw new Error(`${dir}/${f} cita ${other[0]}, index é ${v}`);
    }
  }
  // docs de estado atual declarando outro build também barram (labs65:
  // a divergência real era a documentação em labs44, não os imports)
  execFileSync(process.execPath, ['tests/version-consistency.test.mjs'], { stdio: 'pipe' });
});
step('CSP mínima do navegador', () => {
  const index = readFileSync('index.html', 'utf8');
  for (const need of ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "'wasm-unsafe-eval'", 'worker-src'])
    if (!index.includes(need)) throw new Error('CSP sem ' + need);
});

// Soberania: nenhum fetch novo fora do ponto único de saída. Linha
// nova com rede precisa entrar aqui com justificativa — e, se leva
// texto da pessoa, passar por assertEgressUrl antes.
const EGRESS_ALLOW=[
  ['app.js',/fetch\('funcionalidades\.html'\)/,'página local do próprio site'],
  ['app.js',/fetch\(STATS_URL/,'estatística agregada, sem texto do livro'],
  ['app.js',/workers\.dev\/v1\/visitas/,'contador de visitas agregado, só leitura do total'],
  ['cdn.js',/fetch\(url\)/,'fonte Unicode pública, sem texto do livro'],
  ['manga-fontes.js',/fetchFn\(f\.url/,'fonte livre OFL publica, sem texto do livro'],
  ['idioma.js',/fetchFn=fetch/,'dicionário local do próprio site'],
  ['api.js',/fetchImpl = fetch/,'ponto único de saída, com assertEgressUrl'],
  ['api.js',/options\.fetch \|\| globalThis\.fetch/,'pesquisa de fontes, com egressAllowed antes'],
  ['audiolivro.js',/fetchImpl = fetch/,'TTS, com assertEgressUrl'],
  ['guia.js',/api\.github\.com\/users\//,'conta pública GitHub digitada pela pessoa, sem texto do livro/chave'],
  ['ticket-relay.js',/fetchImpl\(endpoint/,'ticket sanitizado no toque do botão, esquema fechado, sem livro/chave/arquivo'],
  ['vlm-layout.js',/callFetch\(url/,'VLM opt-in na chave da pessoa, bloqueado em restrito/Missão, com assertEgressUrl(meta,url) antes'],
  ['quantum-experimento.js',/callFetch\(plan\.endpoint/,'experimento quântico opcional desligado, amostra curta confirmada ao backend da pessoa, restrito/Missão bloqueado, assertEgressUrl antes'],
  ['basico.js',/fetch\('versao\.txt'/,'versão publicada do próprio site, sem texto do livro/chave'],
  ['link-manga.js',/fetchImpl = fetch/,'link de mangá autorizado colado pela pessoa, sem chave/guardado, CORS/login/CAPTCHA nomeados sem contorno'],
  ['modelo-local.js',/fetchImpl\(HY_MT3_PINOS\.url\)/,'download Hy-MT3 publico pinado so por escolha da pessoa, sem livro/chave/guardado'],
  ['hy-mt3-worker.js',/fetch\(pinos\.url[,)]/,'download Hy-MT3 pinado bytes/SHA so por escolha, retomada Range sem livro/chave'],
  ['qwen-gguf-worker.js',/fetchImpl: fetch/,'download Qwen GGUF Apache-2.0 pinado HF->OPFS so por toque/confirmacao, sem livro/chave/guardado'],
  ['catalogo-7000.js',/fetchImpl\('assets\/data\/iso639-3-mundo\.tsv/,'catálogo ISO 639-3 do próprio site, preguiçoso ao marcar várias línguas, sem texto do livro'],
];
step('soberania: fetch só no ponto único', () => {
  const bad = [];
  for (const f of readdirSync('assets').filter(f => f.endsWith('.js'))) {
    readFileSync('assets/' + f, 'utf8').split('\n').forEach((line, i) => {
      if (!/\bfetch\s*\(|sendBeacon|XMLHttpRequest|new WebSocket|EventSource/.test(line)) return;
      if (line.trim().startsWith('//')) return;
      if (!EGRESS_ALLOW.some(([file, re]) => file === f && re.test(line)))
        bad.push(`assets/${f}:${i + 1} ${line.trim().slice(0, 100)}`);
    });
  }
  if (bad.length) throw new Error('fetch fora do ponto único:\n' + bad.join('\n'));
});
// qualidade.js é o MESMO arquivo nos dois repos: o hash esperado é
// igual nos dois ci-local.mjs — mexeu num repo sem copiar pro outro
// (e sem atualizar os dois hashes), o CI barra.
step('qualidade.js hash sincronizado Tradutor+Sala', () => {
  const sha = createHash('sha256').update(readFileSync('assets/qualidade.js')).digest('hex');
  if (sha !== 'd3f8dbb05407d2048195377f2346427ddc0276e1d4b9f862e2b09afe188e8fd5') throw new Error('qualidade.js divergiu: ' + sha);
});

step('worker versão fonte única', () => {
  for (const f of readdirSync('assets').filter(f => f.endsWith('.js'))) {
    const text = readFileSync('assets/' + f, 'utf8');
    if (/worker\.js\?v=1\.1\./.test(text)) throw new Error(f + ' worker com versão hardcoded');
    if (text.includes("worker.js', import.meta")) throw new Error(f + ' worker sem ?v= derivado');
  }
});
step('sem rastreador de analytics', () => {
  const trackers = ['google-analytics.com','googletagmanager.com','\\bgtag\\s*\\(','plausible.io','umami','matomo','mixpanel','hotjar','clarity.ms','connect.facebook.net','fbevents'];
  const files = [...readdirSync('assets').filter(f => f.endsWith('.js')).map(f => 'assets/' + f),
    ...readdirSync('.').filter(f => f.endsWith('.html'))];
  for (const f of files) {
    const text = readFileSync(f, 'utf8').toLowerCase();
    for (const d of trackers) if (new RegExp(d).test(text)) throw new Error(`${f} com rastreador ${d}`);
  }
});
step('workflow presente e executando ci-local (C1-005/006/007)', () => {
  if (!existsSync('.github/workflows/ci.yml')) throw new Error('.github/workflows/ci.yml ausente: erro estrutural é falha, não aviso');
  const wf = readFileSync('.github/workflows/ci.yml', 'utf8');
  for (const need of ["node-version: '22'", 'cache: npm',
    'npm ci --ignore-scripts --no-audit --no-fund', 'node ci-local.mjs',
    'contents: read'])
    if (!wf.includes(need)) throw new Error('workflow sem ' + need);
  // Grok-02: actions pinadas por SHA completo, não tag móvel.
  for (const action of ['actions/checkout', 'actions/setup-node'])
    if (!new RegExp(action.replace('/', '\\/') + '@[0-9a-f]{40}').test(wf))
      throw new Error('workflow sem pin SHA completo de ' + action);
});
step('package-lock alinhado ao package.json', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  if (lock.version !== pkg.version || lock.packages?.['']?.version !== pkg.version)
    throw new Error(`package-lock ${lock.version}/${lock.packages?.['']?.version} != package.json ${pkg.version}`);
});
step('gate publicado e no CORE do SW', () => {
  if (!existsSync('assets/gate.js')) throw new Error('assets/gate.js ausente');
  const api = readFileSync('assets/api.js', 'utf8');
  const sw = readFileSync('sw.js', 'utf8');
  if (!/from ['"]\.\/gate\.js\?v=/.test(api)) throw new Error('api.js não importa gate.js com versão');
  if (!/CORE_ESSENTIAL[\s\S]*v\('assets\/gate\.js'\)/.test(sw)) throw new Error('sw CORE sem assets/gate.js');
});
// Trava: módulo importado pelo index tem que estar no CORE do SW.
step('sw CORE cobre módulos do index', () => {
  const idx = readFileSync('index.html', 'utf8');
  const sw = readFileSync('sw.js', 'utf8');
  for (const m of idx.matchAll(/assets\/([\w-]+)\.js/g))
    if (!sw.includes(`assets/${m[1]}.js`)) throw new Error('sw CORE sem ' + m[1]);
});
if (process.env.GITHUB_STEP_SUMMARY) {
  try { appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    '## CI diagnostico\n\n' + (falhasCi.length
      ? falhasCi.map(f => '- ' + f.replace(/\n/g, ' | ')).join('\n') + '\n'
      : 'Tudo verde.\n')); } catch {}
}
console.log(failed ? `\nCI local: ${failed} etapa(s) falharam.` : '\nCI local: tudo verde.');
process.exit(failed ? 1 : 0);
