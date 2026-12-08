// Testes do qualidade.js (23 testes, node --test): revisão externa +
// língua indígena com exemplos em guarani. Mesmo arquivo nos dois repos.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as q from '../assets/qualidade.js';

// Formas explícitas para não depender de como o editor compõe o Unicode.
const G_TIL='g\u0303';            // g̃ (guarani: não existe pré-composto)
const E_TIL_NFD='e\u0303';        // ẽ decomposto
const E_TIL_NFC='\u1EBD';         // ẽ composto

test('fnv1a: valores conhecidos', () => {
  assert.equal(q.fnv1a(''), '811c9dc5');
  assert.equal(q.fnv1a('a'), 'e40c292c');
});

test('golden: igual, deslocado e golden só com hash', () => {
  const plan = {pages:[{width:595,height:842,lines:[{x:10,y:20,size:12,text:'ag'+'\u0303'+'ua'}]}]};
  assert.ok(q.compareGolden(plan, plan).ok);
  const moved = {pages:[{width:595,height:842,lines:[{x:10.5,y:20,size:12,text:'ag\u0303ua'}]}]};
  const r = q.compareGolden(moved, {hash:q.goldenSnapshot(plan).hash});
  assert.equal(r.ok, false);
  assert.ok(!r.diff[0].includes('undefined'));
});

test('storageCheck: sem espaço', () => {
  const r = q.storageCheck({quota:100e6,usage:99e6}, 50e6);
  assert.equal(r.ok, false);
  assert.match(r.message, /Falta espaço/);
});

test('ensureStorage: não chama persist() se já persistente', async () => {
  let called = false;
  const nav = {storage:{persisted:async()=>true,persist:async()=>{called=true;return true},
    estimate:async()=>({quota:1e9,usage:1e8})}};
  const r = await q.ensureStorage(nav, 1e6);
  assert.equal(called, false);
  assert.equal(r.persisted, true);
  assert.ok(r.ok);
});

test('versionSkew: ignora externo, acusa divergência local', () => {
  const ok = q.versionSkew({'a.html':'<script src="./app.js?v=3"></script><a href="https://youtube.com/watch?v=abc123">',
    'sw.js':"import './qualidade.js?v=3&amp;x=1'"});
  assert.ok(ok.ok); assert.deepEqual(ok.versions, ['3']);
  const bad = q.versionSkew({'a.html':'<script src="app.js?v=3">','b.js':"import './x.css?v=4'"});
  assert.equal(bad.ok, false);
});

test('i18nAudit: japonês sem espaço não é falso positivo; palavra latina gigante é', () => {
  const ja = 'あ'.repeat(60);
  const big = 'x'.repeat(50);
  const r = q.i18nAudit({pt:{a:'ola',b:'oi'}, ja:{a:ja,b:'ok'}, en:{a:big,b:'ok'}}, 'pt');
  assert.deepEqual(r.issues.filter(i=>i.startsWith('ja:')), []);
  assert.ok(r.issues.some(i=>i.startsWith('en: a tem palavra de 50')));
});

test('i18nAudit: placeholders, chaves do protótipo e valor não-texto', () => {
  const r = q.i18nAudit({pt:{a:'Olá {nome}', constructor:'x', n:'t'}, gn:{a:'Mba\'éichapa', n:3}}, 'pt');
  assert.ok(r.issues.some(i=>i.includes('gn: a com placeholders diferentes')));
  assert.ok(r.issues.includes('gn: falta constructor'));
  assert.ok(r.issues.includes('gn: n não é texto'));
});

test('rtlCssIssues: pega os casos novos, ignora classes e comentários', () => {
  const css = `/* margin-left:0 */ .left:hover{color:red} a{text-align:left;border-left-width:1px;border-top-left-radius:4px;float:right;left:0}`;
  const out = q.rtlCssIssues(css).join('\n');
  for (const k of ['text-align:left','border-left-width:','border-top-left-radius:','float:right','left:'])
    assert.ok(out.includes(k), k);
  assert.ok(!out.includes('margin-left'));
  assert.deepEqual(q.rtlCssIssues('a{margin-inline-start:1px;inset-inline-start:0;text-align:start}'), []);
  // Físico intencional/simétrico não é falso positivo; misto continua barrado.
  assert.deepEqual(q.rtlCssIssues('[dir=ltr] .code{margin-left:1px;text-align:left}'), []);
  assert.deepEqual(q.rtlCssIssues(':dir(rtl) .x{left:0}'), []);
  assert.equal(q.rtlCssIssues('.a,[dir=ltr] .code{margin-left:1px}').length, 1);
  assert.deepEqual(q.rtlCssIssues('a::before{content:"margin-left: 1px"}'), []);
  assert.deepEqual(q.rtlCssIssues('a{/* rtl:ignore */ margin-left:1px}'), []);
  assert.deepEqual(q.rtlCssIssues('a{left:0;right:0;margin-left:2px;margin-right:2px}'), []);
  assert.equal(q.rtlCssIssues('a{left:0;right:4px}').length, 2);
});

test('axeLite: alt, tabindex, lang, aria-live e outline', () => {
  const html = `<html><body><img data-alt="x" src=a.png><img alt src=b.png><img alt="" src=c.png><div tabindex='2'></div><p id="status"></p></body></html>`;
  const r = q.axeLite({html, css:'a:focus{outline:none}'});
  const t = r.issues.join('\n');
  assert.ok(t.includes('img sem alt') && t.includes('data-alt'));
  assert.equal(r.issues.filter(i=>i.startsWith('img sem alt')).length, 1);
  assert.ok(t.includes('tabindex positivo 2'));
  assert.ok(t.includes('<html> sem lang'));
  assert.ok(t.includes('sem aria-live'));
  assert.ok(t.includes('outline removido'));
  const good = q.axeLite({html:'<html lang="gn"><body><div role="status"></div><img alt="x" src="a"></body></html>', css:'a:focus-visible{outline:2px solid}'});
  assert.ok(good.ok, good.issues.join('|'));
  // Página estática sem status não precisa de aria-live; com status, precisa.
  assert.ok(q.axeLite({html:'<html lang="pt"><body><p>oi</p></body></html>', css:'a:focus-visible{}'}).ok);
  assert.ok(q.axeLite({html:'<html lang="pt"><body><p id="status"></p><!-- aria-live --></body></html>', css:'a:focus-visible{}'}).issues.includes('sem aria-live: status não é anunciado'));
  assert.ok(q.axeLite({html:'<html lang="pt"><body></body></html>', css:'a:focus-visible{}', dynamic:true}).issues.includes('sem aria-live: status não é anunciado'));
  assert.ok(q.axeLite({html:'<html lang="pt"><body><p id="status"></p></body></html>', css:'a:focus-visible{}', dynamic:false}).ok);
});

test('withCleanup: espera cleanup assíncrono, ordem certa, roda no erro', async () => {
  const log = [];
  await q.withCleanup({cleanup:async()=>{await new Promise(r=>setTimeout(r,5));log.push('cleanup')},destroy:()=>log.push('destroy')}, async()=>1);
  assert.deepEqual(log, ['cleanup','destroy']);
  const log2 = [];
  const res = {cleanup:()=>Promise.reject(new Error('x')),destroy:async()=>{log2.push('destroy')},url:'blob:x'};
  await assert.rejects(q.withCleanup(res, async()=>{throw new Error('boom')}), /boom/);
  assert.deepEqual(log2, ['destroy']);
  // Limpeza quebrada não troca o resultado; recurso nulo não quebra.
  assert.equal(await q.withCleanup({cleanup:()=>{throw new Error('c')},destroy:async()=>{throw new Error('d')}}, async()=>42), 42);
  assert.equal(await q.withCleanup(null, async r=>r===null?'ok':'?'), 'ok');
  // Revoke entra por último, depois de cleanup e destroy.
  const log3 = [], origRevoke = URL.revokeObjectURL;
  URL.revokeObjectURL = u=>log3.push('revoke:'+u);
  try {
    await q.withCleanup({cleanup:()=>log3.push('cleanup'),destroy:()=>log3.push('destroy'),url:'blob:teste'}, async()=>1);
  } finally { URL.revokeObjectURL = origRevoke; }
  assert.deepEqual(log3, ['cleanup','destroy','revoke:blob:teste']);
});

test('repairCache: respeita prefixo', async () => {
  const store = new Map([['qualidade-v1',1],['outro-app',1],['qualidade-v2',1]]);
  const fake = {keys:async()=>[...store.keys()],delete:async n=>store.delete(n)};
  const r = await q.repairCache(fake, {prefix:'qualidade-'});
  assert.deepEqual(r.deleted.sort(), ['qualidade-v1','qualidade-v2']);
  assert.deepEqual(r.kept, ['outro-app']);
  assert.equal((await q.repairCache(null)).ok, false);
});

// ───── língua indígena ─────
test('nfc: junta ẽ decomposto; g̃ continua válido', () => {
  assert.equal(q.nfc('\u00F1'+'e\''+E_TIL_NFD), '\u00F1e\''+E_TIL_NFC);
  assert.equal(q.nfc('a'+G_TIL+'ua'), 'a'+G_TIL+'ua');
});

test('unicodeAudit: guarani correto passa', () => {
  const r = q.unicodeAudit(`a${G_TIL}ua mba'e py\u0169 \u00F1e'${E_TIL_NFC}`);
  assert.ok(r.ok, r.issues.join('|'));
});

test('unicodeAudit: NFD, apóstrofos misturados e padrão exigido', () => {
  const nfd = q.unicodeAudit('\u00F1e\''+E_TIL_NFD);
  assert.ok(nfd.issues.some(i=>i.includes('fora de NFC')));
  const mix = q.unicodeAudit("mba'e mba\u2019e mba\u02BCe");
  assert.ok(mix.issues.some(i=>i.includes('mistura de apóstrofos')));
  const std = q.unicodeAudit("mba'e mba\u2019e", {apostrophe:"'"});
  assert.ok(std.issues[0].includes('U+2019 ×1'));
  assert.ok(q.unicodeAudit("mba'e mba'e").ok);
});

test('unicodeAudit: FFFD, mojibake, uso privado, invisíveis, acento solto', () => {
  const t = (s, frag) => assert.ok(q.unicodeAudit(s).issues.some(i=>i.includes(frag)), frag);
  t('ab\uFFFDc', 'U+FFFD');
  t('pÃ£o', 'mojibake');
  t('a\uE001b', 'uso privado');
  t('mba\u00ADe', 'invisível');
  t('mba \u0303e', 'diacrítico solto');
});

test('missingGlyphs: exige base e marca combinante', () => {
  const font = 'agua\u0303 ';
  const r = q.missingGlyphs('ag\u0303ua ñ', font);
  assert.deepEqual(r.missing.map(m=>m.code), ['U+00F1']);
  assert.ok(q.missingGlyphs('agua', c=>true).ok);
  assert.ok(q.missingGlyphs('ab', new Set(['a','b'])).ok);
  assert.ok(q.missingGlyphs('ab', ['ab']).ok);
  // Entrada inválida não quebra a auditoria: sem cobertura conhecida,
  // tudo falta (nunca finge que a fonte cobre).
  for (const bad of [42, true, {}, null, undefined, ()=>{throw new Error('x')}]) {
    const m = q.missingGlyphs('ab', bad);
    assert.equal(m.ok, false);
    assert.deepEqual(m.missing.map(x=>x.char), ['a','b']);
  }
});

test('tokenizeWords: \\w racha palavra guarani, a nossa não', () => {
  const txt = "Ñe'ẽ mba'e pytũ-guasu!";
  assert.deepEqual("mba'e pytũ".match(/\w+/g), ['mba','e','pyt']);
  assert.deepEqual(q.tokenizeWords(txt), ["Ñe'ẽ", "mba'e", 'pytũ-guasu']);
  assert.equal(q.wordCount(txt), 3);
  assert.deepEqual(q.tokenizeWords("mba\u02BCe"), ["mba\u02BCe"]);
});

test('glossaryConsistency: termo aprovado, aglutinação e wholeWord', () => {
  const gl = {yvy:'terra'};
  const segs = [{src:'Yvy porã', tgt:'Terra bela'},{src:'Yvy guasu', tgt:'Mundo grande'},{src:'yvykuéra', tgt:'as terras'}];
  const r = q.glossaryConsistency(segs, gl);
  assert.deepEqual(r.issues.map(i=>i.index), [1]);
  assert.match(r.issues[0].message, /"yvy" deve virar "terra"/);
  const w = q.glossaryConsistency([{src:'yvykuéra', tgt:'mundos'}], gl, {wholeWord:true});
  assert.ok(w.ok);
  const multi = q.glossaryConsistency([{src:'yvy',tgt:'chão'}], {yvy:['terra','chão']});
  assert.ok(multi.ok);
  // wholeWord usa a mesma fronteira do tokenizeWords: apóstrofo/hífen
  // entre letras é parte da palavra; entre aspas, é pontuação.
  assert.ok(q.glossaryConsistency([{src:"mba'e",tgt:'mundo'}], {mba:'terra'}, {wholeWord:true}).ok);
  assert.ok(q.glossaryConsistency([{src:"mba'e",tgt:'terra'}], {"mba'e":'terra'}, {wholeWord:true}).ok);
  assert.equal(q.glossaryConsistency([{src:"'mba'",tgt:'mundo'}], {mba:'terra'}, {wholeWord:true}).ok, false);
  assert.ok(q.glossaryConsistency([{src:'pytũ-guasu',tgt:'x'}], {'pytũ':'noite'}, {wholeWord:true}).ok);
  assert.ok(q.glossaryConsistency([{src:'pytũ-guasu',tgt:'noite grande'}], {'pytũ-guasu':'noite grande'}, {wholeWord:true}).ok);
});

test('provenanceReport', () => {
  const r = q.provenanceReport([{origin:'mt'},{origin:'revisado'},{},{origin:'xx'},{origin:'comunidade'}]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.unlabeled, [2]); assert.deepEqual(r.unknown, [3]);
  assert.equal(r.pendingReview, 1);
  assert.equal(r.reviewedRatio, 2/5);
  assert.ok(q.provenanceReport([{origin:'manual'}]).ok);
});

test('diceSimilarity e backTranslationFlags', () => {
  assert.equal(q.diceSimilarity('Yvy porã','yvy  PORÃ!'), 1);
  assert.ok(q.diceSimilarity('a casa é grande','a casa e grande') > 0.7);
  assert.ok(q.diceSimilarity('a casa é grande','o rio secou ontem') < 0.3);
  assert.equal(q.diceSimilarity('a','b'), 0);
  // Bigramas só de letras: espaço/pontuação fora, fronteira ignorada.
  assert.equal(q.diceSimilarity('abc def','abcdef'), 1);
  assert.ok(Math.abs(q.diceSimilarity('ab cd','abce') - 2/3) < 1e-9);
  assert.equal(q.characterBigramSimilarity, q.diceSimilarity);
  const r = q.backTranslationFlags([{src:'a casa é grande',back:'a casa e grande'},{src:'a casa é grande',back:'o rio secou ontem'}]);
  assert.deepEqual(r.flags.map(f=>f.index), [1]);
});

test('egressAllowed / assertEgress', () => {
  assert.ok(q.egressAllowed({restricted:true}, 'local').allowed);
  assert.equal(q.egressAllowed({restricted:true}, 'network').allowed, false);
  assert.equal(q.egressAllowed({localOnly:true}, 'api').allowed, false);
  assert.ok(q.egressAllowed({}, 'network').allowed);
  assert.throws(()=>q.assertEgress({restricted:true}, 'network'), /só local/);
  // Só loopback inequívoco é local: IPv6 em qualquer escrita, mapeado
  // 127.x e *.localhost entram; LAN, 0.0.0.0, :: e dúvida não entram.
  for (const u of ['http://localhost:11434','http://foo.localhost','http://127.5.0.9',
    'http://[::1]','http://[0:0:0:0:0:0:0:1]','http://[::ffff:127.0.0.1]',
    'ws://localhost:1234','assets/i18n/gn.json'])
    assert.equal(q.egressDestination(u), 'local', u);
  for (const u of ['','http://192.168.0.10:11434','http://[::ffff:192.168.0.1]',
    'http://0.0.0.0','http://[::]','//evil.example/x','ftp://localhost',
    'javascript:alert(1)','https://api.openai.com','http://localhost@evil.example'])
    assert.equal(q.egressDestination(u), 'network', u);
  assert.equal(q.assertEgressUrl({localOnly:true},'http://[::1]:11434/v1'), true);
  assert.throws(()=>q.assertEgressUrl({localOnly:true},'http://192.168.0.10:11434/v1'), /só local/);
});

test('toTMX: escapa XML, tira controle, normaliza NFC', () => {
  const x = q.toTMX([{src:'a&b <c> "d" \u0001'+'\u00F1e\''+E_TIL_NFD, tgt:'ok', origin:'revisado'}], {srcLang:'gn',tgtLang:'pt'});
  assert.match(x, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.ok(x.includes('a&amp;b &lt;c&gt; &quot;d&quot; \u00F1e\''+E_TIL_NFC));
  assert.ok(!x.includes('\u0001'));
  assert.ok(x.includes('<tuv xml:lang="gn">') && x.includes('<prop type="x-origin">revisado</prop>'));
  assert.ok(x.includes('<tmx version="1.4">') && x.endsWith('</tmx>\n'));
  // Código de língua normalizado (pt_BR → pt-BR); nome por extenso,
  // vazio ou com aspas é erro claro, não TMX inválido silencioso.
  const y = q.toTMX([{src:'a',tgt:'b'}], {srcLang:'GN',tgtLang:'pt_br'});
  assert.ok(y.includes('srclang="gn"') && y.includes('<tuv xml:lang="pt-BR">'));
  assert.ok(q.toTMX([{src:'a',tgt:'b'}], {srcLang:'gn-x-orto',tgtLang:'zh-TW'}).includes('xml:lang="zh-TW"'));
  for (const bad of ['', 'guarani brasileiro', 'gn"', 'pt--BR', null])
    assert.throws(()=>q.toTMX([], {srcLang:bad}), /srcLang inválido/);
  assert.throws(()=>q.toTMX([], {tgtLang:'português'}), /tgtLang inválido/);
});

test('toCSV: BOM, aspas duplicadas, sufixo com hífen protegido', () => {
  const c = q.toCSV([{src:'-kuéra', tgt:'plural "coletivo"', origin:'mt'}]);
  assert.ok(c.startsWith('\uFEFFsrc,tgt,origin\r\n'));
  assert.ok(c.includes('"\'-kuéra"'));
  assert.ok(c.includes('"plural ""coletivo"""'));
  assert.ok(q.toCSV([{src:'-kuéra',tgt:'x'}], {safeExcel:false}).includes('"-kuéra"'));
});
