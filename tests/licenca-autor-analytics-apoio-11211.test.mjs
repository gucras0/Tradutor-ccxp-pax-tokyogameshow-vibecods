// 1.1.212 ponto cego (docs Google): LICENSE AGPL com autor seguro
// (pseudônimo/banda, nunca nome completo), CI sem rastreador de
// analytics, texto de apoio sem vantagem/desbloqueio. Mock sem rede.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8');

// LICENSE segue o texto integral da AGPL-3.0 (não editar a licença);
// o aviso de autor do projeto mora no NOTICE, com nome seguro.
const lic = read('LICENSE');
assert.ok(lic.includes('GNU AFFERO GENERAL PUBLIC LICENSE'));
assert.ok(lic.includes('Version 3, 19 November 2007'));
const notice = read('NOTICE.md');
assert.match(notice, /Copyright \(C\) 2026 guca0/);
assert.ok(notice.includes("Rubik's Cube Human Rights"));
assert.ok(notice.includes('AGPL-3.0'));

// Nenhum rastreador de analytics de terceiro no site nem no CI.
const TRACKERS = ['google-analytics.com', 'googletagmanager.com', '\\bgtag\\s*\\(',
  'plausible.io', 'umami', 'matomo', 'mixpanel', 'hotjar', 'clarity.ms',
  'connect.facebook.net', 'fbevents'];
const files = ['index.html', 'ci-local.mjs',
  ...readdirSync('assets').filter(f => f.endsWith('.js')).map(f => 'assets/' + f),
  ...readdirSync('.').filter(f => f.endsWith('.html'))];
for (const f of files) {
  if (f === 'ci-local.mjs') continue; // a trava lista os domínios p/ barrar
  const t = read(f).toLowerCase();
  for (const d of TRACKERS) assert.ok(!new RegExp(d).test(t), `${f} com rastreador ${d}`);
}
assert.ok(read('ci-local.mjs').includes('sem rastreador de analytics'),
  'ci-local sem trava anti-rastreador');

// Estatística própria segue agregada e desligável: opt-out, DNT e
// GPC barram o envio (decisão opt-in continua do Gustavo, não muda aqui).
const { shouldSendStats } = await import('../assets/privacidade.js');
const off = { getItem: k => k === 'tradutor-sem-estatisticas' ? '1' : null };
assert.equal(shouldSendStats({ storage: off, nav: {} }), false);
assert.equal(shouldSendStats({ storage: null, nav: { globalPrivacyControl: true } }), false);
assert.equal(shouldSendStats({ storage: null, nav: { doNotTrack: '1' } }), false);

// Apoio não compra vantagem: "donate for more" fora de todos os
// READMEs; PT/EN dizem explicitamente que apoiar não desbloqueia nada.
for (const f of readdirSync('.').filter(f => /^README(\..+)?\.md$/.test(f)))
  assert.ok(!read(f).toLowerCase().includes('donate for more'), `${f} promete vantagem`);
assert.ok(read('README.md').includes('não desbloqueia nada'));
assert.ok(read('README.en.md').includes('unlocks nothing'));
// Ranking Google auditado: MOBI mantido (decisão do Gustavo, aparelho
// dele), PDF sem promessa Tagged/PDF-UA, e nenhuma tela manda limpar
// dados do site nem usar aba anônima (isso apaga livro/progresso).
assert.ok(read('assets/exportar.js').includes('export function exportMobi'));
assert.ok(read('index.html').includes('PDF+EPUB+MOBI'));
for (const f of ['README.md','README.en.md','index.html'])
  assert.ok(!/tagged|pdf\/ua/i.test(read(f)), `${f} promete Tagged/PDF-UA`);
for (const f of readdirSync('assets').filter(f => f.endsWith('.js')))
  assert.ok(!/(?<!não )limpe os dados do site|use (uma )?aba anônima|abra (uma )?aba anônima/i.test(read('assets/'+f)),
    `${f} manda limpar dados/aba anônima`);
console.log('licenca-autor-analytics-apoio-11211: ok');
