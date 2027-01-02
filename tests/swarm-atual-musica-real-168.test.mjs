import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ligarBotaoMusicaPagina } from '../assets/musica.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('swarm atual: quadro, card e capsula na v1.2.174 local (publicada v1.2.173)', () => {
  const swarm = read('swarm.html');
  assert.doesNotMatch(swarm, /conferir o rodapé v1\.2\.166/);
  assert.doesNotMatch(swarm, /Voltar ao Tradutor v1\.2\.166/);
  assert.doesNotMatch(swarm, /Card Tradutor:<\/strong> v1\.2\.166/);
  assert.match(swarm, /Card Tradutor:<\/strong> v1\.2\.174 local preparada \(publicada v1\.2\.173/);
  assert.match(swarm, /Atualizado na v1\.2\.174/);
  assert.match(swarm, /21\. publicação mesmo commit[^<]*v1\.2\.173 publicada 1f82d73, CI #415 conclusão NÃO LIDA, Pages #2037 verde no mesmo commit/);
  assert.match(swarm, /Fazendo agora: v1\.2.174 local preparada/);
  assert.match(swarm, /Retomar a sessão guardada de 55 páginas/);
  assert.match(swarm, /<strong>Próxima atividade do usuário<\/strong>: aprovar a publicação da v1\.2\.174 no cartão/);
  assert.match(swarm, /Estado v1\.2\.174 local preparada \(publicada v1\.2\.173/);
  // Historico preservado, mas recolhido: pagina curta no celular.
  assert.match(swarm, /<details><summary>Histórico v1\.2\.166/);
  const forja = read('forja.html');
  assert.match(forja, /SWARM TRADUTOR v1\.2\.174/);
  assert.doesNotMatch(forja, /SWARM TRADUTOR v1\.2\.166/);
});

test('botao musica swarm/forja e player real da banda, nao texto fingindo', () => {
  for (const pagina of ['swarm.html', 'forja.html']) {
    const html = read(pagina);
    assert.match(html, /Música sempre/, pagina);
    assert.match(html, /ligarBotaoMusicaPagina/, pagina + ' liga helper real');
    assert.match(html, /assets\/musica\.js\?v=1\.2\.174/, pagina + ' importa musica.js');
    assert.doesNotMatch(html, /function alternarMusica/, pagina + ' sem toggle falso');
    assert.match(html, /script-src[^"]*https:\/\/www\.youtube\.com/, pagina + ' CSP script youtube');
    assert.match(html, /frame-src[^"]*https:\/\/www\.youtube-nocookie\.com/, pagina + ' CSP frame youtube');
  }
  const musica = read('assets/musica.js');
  assert.match(musica, /youtube-nocookie\.com/);
  assert.match(musica, /tradutor-musica/);
});

test('ligarBotaoMusicaPagina respeita desligada guardada e alterna de verdade', async () => {
  const mk = pref => {
    const store = new Map(pref ? [['tradutor-musica', pref]] : []);
    let click = null, criados = 0;
    const btn = { textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener(ev, fn) { if (ev === 'click') click = fn; } };
    const doc = { getElementById: id => id === 'musica' ? btn : null,
      querySelector: () => null, body: {} };
    const win = { localStorage: { getItem: k => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v) } };
    const criarMusica = ({ enabled }) => { criados++;
      return { enabled, loaded: false, setEnabled(on) { this.enabled = on; if (on) this.loaded = true; } }; };
    const ctl = ligarBotaoMusicaPagina({ doc, win, criarMusica });
    return { btn, store, ctl, click: () => click(), criados: () => criados };
  };
  const off = mk('off');
  assert.equal(off.criados(), 0, 'desligada guardada nao carrega player');
  assert.match(off.btn.textContent, /desligada/);
  assert.equal(off.btn.attrs['aria-pressed'], 'false');
  await off.click();
  assert.equal(off.criados(), 1, 'tocar liga player real');
  assert.equal(off.store.get('tradutor-musica'), 'on');
  assert.match(off.btn.textContent, /ligada/);
  await off.click();
  assert.equal(off.store.get('tradutor-musica'), 'off');
  assert.match(off.btn.textContent, /desligada/);

  const on = mk(null);
  assert.equal(on.criados(), 1, 'sem preferencia: musica sempre carrega');
  assert.match(on.btn.textContent, /Música da banda sempre \(ligada\)/);
});

test('licencas completas prometidas no swarm', () => {
  const lic = read('THIRD-PARTY-LICENSES.md');
  assert.match(lic, /Real-ESRGAN animevideov3 ONNX[\s\S]*BSD-3-Clause/);
  assert.match(lic, /ONNX Runtime Web 1\.25\.1[\s\S]*MIT/);
  assert.match(lic, /WebLLM \(`@mlc-ai\/web-llm` 0\.2\.89\)[\s\S]*Apache-2\.0/);
  assert.match(lic, /WebLLM \(`@mlc-ai\/web-llm` 0\.2\.79\)[\s\S]*Apache-2\.0/);
});
