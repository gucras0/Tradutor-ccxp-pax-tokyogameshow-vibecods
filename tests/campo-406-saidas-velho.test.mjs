// Campo 19/12/2026 14:45: Pages serviu index/basico novos com
// saidas.js velho (sem gateScreen) e o import nomeado derrubou o app.
// Regra: módulo velho na propagação nunca mata a abertura; fallback
// local barra Pronto igual, ready continua vindo do gate.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
// saidas.js velho simulado: sem gateScreen, sem renderStatusCardText.
const saidasVelho = { utilityDownloadName: (n, c = 'utilidade') => c + '-' + n };
function extrai(src, nome) {
  const m = src.match(new RegExp('// fallback-406:' + nome + ':start([\\s\\S]*?)// fallback-406:' + nome + ':end'));
  assert.ok(m, 'fallback ' + nome + ' ausente');
  return m[1];
}
test('nenhum import nomeado de saidas.js no caminho de abertura', () => {
  assert.doesNotMatch(basico, /import\s*\{[^}]*\}\s*from\s*'\.\/saidas\.js/);
  assert.doesNotMatch(app, /import\s*\{[^}]*\}\s*from\s*'\.\/saidas\.js/);
  assert.match(basico, /import \* as \w+ from '\.\/saidas\.js\?v=/);
  assert.match(app, /import \* as \w+ from '\.\/saidas\.js\?v=/);
});
test('fallback gateScreen com saidas velho: barrado nunca Pronto, 100% não basta', () => {
  const gateScreen = new Function('saidasMod', extrai(basico, 'gateScreen') + ';return gateScreen;')(saidasVelho);
  const s = gateScreen({ stage: 'Pronto!', detail: 'PDF validado', pct: 100, ready: false });
  assert.doesNotMatch(s.etapa, /Pronto/); assert.doesNotMatch(s.detalhe, /validado/i);
  assert.equal(s.barra, 99); assert.equal(s.prontoVisual, false);
  const ok = gateScreen({ stage: 'Pronto!', detail: 'PDF validado', pct: 100, ready: true });
  assert.match(ok.etapa, /Pronto/); assert.equal(ok.barra, 100); assert.equal(ok.prontoVisual, true);
});
test('fallback renderStatusCardText com saidas velho: cartão barrado sem Pronto', () => {
  const renderStatusCardText = new Function('saidasMod', extrai(app, 'renderStatusCardText') + ';return renderStatusCardText;')(saidasVelho);
  assert.doesNotMatch(renderStatusCardText({ status: 'Pronto!', ready: false, progress: 99 }), /Pronto/);
  assert.match(renderStatusCardText({ status: 'Pronto!', ready: true, progress: 100 }), /Pronto/);
});
test('sw CORE_ESSENTIAL traz o fecho de abertura junto', () => {
  const core = sw.split('CORE_ESSENTIAL')[1].split('];')[0];
  for (const m of ['saidas', 'app', 'acessibilidade', 'biblioteca', 'idioma', 'privacidade', 'tipos'])
    assert.match(core, new RegExp("v\\('assets/" + m + "\\.js'\\)"), m + ' fora do CORE_ESSENTIAL');
});
