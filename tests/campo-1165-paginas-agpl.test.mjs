// 1.1.66: páginas AGPL do Gustavo (unificada + painel de conformidade),
// adaptadas: Q-050/Q-051 corrigidos, oferta fixada 8ec2b34, sem fonte
// externa (CSP style-src 'self' barraria jsdelivr), link no rodapé.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const licenca = readFileSync('licenca.html', 'utf8');
const painel = readFileSync('conformidade-agpl.html', 'utf8');
const index = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');

for (const [nome, html] of [['licenca', licenca], ['conformidade', painel]]) {
  assert.ok(html.includes('AGPL permite vender'), nome + ' sem esclarecimento');
  assert.ok(html.includes('não vender é decisão nossa, não cláusula'), nome + ' sem decisão');
  assert.ok(html.includes('/tree/8ec2b34'), nome + ' oferta não fixada');
  assert.ok(!html.includes('cdn.jsdelivr.net'), nome + ' com fonte/CDN externa');
  assert.ok(!html.includes('1.1.63') || html.includes('commit verificado da 1.1.63') || html.includes('(1.1.63)'),
    nome + ' citando 1.1.63 como atual');
  assert.ok(html.includes('Content-Security-Policy'), nome + ' sem CSP');
  assert.ok(html.trimEnd().endsWith('</html>'), nome + ' truncada');
}

// Unificada: SPA data-route com as 5 rotas e FAQ completo.
assert.ok(licenca.includes('AGPL-3.0 — licença, código-fonte e soberania'));
for (const rota of ['licenca', 'fonte', 'terceiros', 'soberania', 'registro'])
  assert.ok(licenca.includes(`data-page="${rota}"`), 'licenca sem rota ' + rota);
assert.ok(licenca.includes('Preciso de serviço proprietário para usar o caminho básico?'), 'FAQ cortado não completado');
assert.ok(licenca.includes('Checklist de publicação') && licenca.includes('data-pub='), 'licenca sem checklist da versão 19:05');
assert.ok(licenca.includes('/blob/8ec2b34/LICENSE'), 'licenca sem LICENSE fixada');
assert.ok(!licenca.includes('pendente publicar'), 'licenca ainda diz tag pendente');

// Painel: Q-050/Q-051 concluídos, não pendentes.
assert.ok(painel.includes('Q-051 · Fixar oferta de fonte'), 'painel sem Q-051');
assert.ok(painel.includes('Corrigido na 1.1.64'), 'painel sem correção 1.1.64');
assert.ok(painel.includes('pinned:true') || painel.includes('pinned: true') || painel.includes('id="pinned" checked'),
  'painel com oferta não fixada');
assert.ok(!painel.includes('>não fixada<'), 'painel ainda diz oferta não fixada');

// Rodapé linka a licença sem estourar o teto da abertura.
assert.ok(index.includes('href="agpl.html"'), 'index sem link agpl.html');
assert.ok(index.includes('/tree/8ec2b34">Fonte AGPL'), 'index sem fonte fixada');
assert.ok(Buffer.byteLength(index) < 10600, 'index acima do teto: ' + Buffer.byteLength(index));

// Offline: páginas no pré-cache completo do SW.
assert.ok(sw.includes("'licenca.html'") && sw.includes("'conformidade-agpl.html'"), 'SW sem páginas AGPL');

console.log('1.1.66 páginas AGPL: unificada + painel, oferta fixada, sem CDN, rodapé e SW ok');

assert.ok(existsSync('agpl.html'),'agpl.html canônica existe');
const agpl=readFileSync('agpl.html','utf8');
for(const m of ['matrixTable','exportMd','exportJson','versionInput','refInput','8ec2b34','Posso hospedar uma versão modificada']) assert.ok(agpl.includes(m),'agpl: '+m);
assert.ok(index.includes('href="agpl.html"'),'rodapé linka agpl.html');
