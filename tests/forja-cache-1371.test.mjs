import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const versao = read('versao.txt').trim();
test('links internos de pagina levam ?v= da versao (cache nao segura pagina velha)', () => {
  for (const pagina of ['index.html', 'forja.html', 'swarm.html', 'mesa-livre.html', 'tux-math.html', 'vtt.html']) {
    const html = read(pagina);
    for (const alvo of ['forja.html', 'swarm.html', 'mesa-livre.html', 'tux-math.html']) {
      assert.doesNotMatch(html, new RegExp(`href="${alvo}"`), `${pagina}: link sem ?v= para ${alvo}`);
      assert.doesNotMatch(html, new RegExp(`github\\.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/${alvo}(?![?\\w])`), `${pagina}: link absoluto sem ?v= para ${alvo}`);
    }
  }
  const forja = read('forja.html');
  assert.ok(forja.includes(`forja.html?v=${versao}`), 'forja linka a si mesma versionada');
  assert.ok(forja.includes('AGUARDANDO PROVA DE CAMPO'), 'pergunta1 aguardando campo');
});
