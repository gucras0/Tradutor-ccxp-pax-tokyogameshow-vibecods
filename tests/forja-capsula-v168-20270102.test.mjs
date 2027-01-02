import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const f = readFileSync(new URL('../forja.html', import.meta.url), 'utf8');
const versao = readFileSync(new URL('../versao.txt', import.meta.url), 'utf8').trim();

test('forja: cápsula gerada na versão local atual, sem contradições', () => {
  assert.match(f, new RegExp(`SWARM TRADUTOR v${versao.replaceAll('.', '\\.')} — CAPSULA FORJADA`));
  assert.match(f, /publicada segue v1\.2\.167 d538dc0, CI #401 e Pages #2023 sucesso mesmo commit/);
  for (const termo of ['buildIdentity', 'ticket #197', 'buildTicket', 'classificacao de tickets', 'retro-tickets', 'espinha V6/QC'])
    assert.ok(f.includes(termo), `capsula sem ${termo}`);
  assert.doesNotMatch(f, /Qwen0\.6 residente|Qwen residente revisa|pool 8-12/);
  assert.match(f, /um motor residente por vez/);
  assert.match(f, /pesado 1 por vez/);
  for (const arq of ['evidence-record.js','sensores-ticket.js','checkpoint-desenho.js','idb-checkpoint.js','manga-fila-leve.js','manga-balao-rede.js','manga-reconstrucao-textura.js'])
    assert.ok(f.includes(arq), `arvore sem ${arq}`);
  assert.doesNotMatch(f, /Actions\/Pages da versao atual no mesmo commit/);
  assert.match(f, /rodape e execucao v1\.2\.167 no Moto G15/);
});

test('forja: quadro e cards na fila atual do Tradutor', () => {
  assert.doesNotMatch(f, /conferir o rodapé v1\.2\.166/);
  assert.match(f, /Retomar as 55 páginas/);
  assert.match(f, /Atualizado na v1\.2\.168/);
  assert.match(f, /Card Tradutor:<\/strong> v1\.2\.168 local preparada/);
  assert.match(f, /21\. publicação mesmo commit CI Pages link direto versão aparelho:<\/strong> feito v1\.2\.167 mesmo commit/);
});

test('forja: botão de música da banda ligado de verdade, sem fingir', () => {
  assert.match(f, /id="musica"/);
  assert.match(f, /ligarBotaoMusicaPagina/);
  const musica = readFileSync(new URL('../assets/musica.js', import.meta.url), 'utf8');
  assert.match(musica, /Música da banda sempre/);
  assert.match(musica, /setEnabled\(on, true\)/);
  assert.match(f, /youtube\.com https:\/\/www\.youtube-nocookie\.com/);
});
