// v1 congelada: install do service worker só com o caminho de
// 1 botão; extras carregam sob uso e seguem no pré-cache completo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sw = readFileSync('sw.js', 'utf8');
const core = sw.slice(sw.indexOf('const CORE_ESSENTIAL'), sw.indexOf('const CORE ='));
for (const m of ['basico', 'ocr-rota', 'providers', 'terminal', 'sensores-ticket', 'api', 'layout', 'cdn', 'zip', 'exportar', 'audiolivro', 'concordancia', 'diagrama', 'srd', 'qualidade', 'token-base'])
  assert.ok(core.includes(`v('assets/${m}.js')`), `${m} no núcleo de 1 botão`);
// 1.1.226: fecho estático entra; só dinâmico fica fora.
for (const m of ['interop', 'guia', 'multilingue', 'modelo-local', 'musica', 'p2p'])
  assert.ok(!core.includes(`assets/${m}.js`), `${m} fora do install`);
assert.ok(!core.includes('docs/'), 'documentos fora do install');
// Extras continuam existindo no pré-cache completo (botão offline).
const modules = sw.slice(sw.indexOf('const MODULES'), sw.indexOf('const LANGUAGES'));
for (const m of ['audiolivro', 'srd', 'zip', 'exportar', 'diagrama'])
  assert.ok(modules.includes(`'${m}'`), `${m} segue no completo`);
console.log('v1 sw enxuto ok: install só 1 botão, extras sob uso/completo');
