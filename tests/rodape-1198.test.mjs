// 1.1.106: rodapé sempre expandido/visível, um botão de ticket,
// música discreta.
import assert from 'node:assert'; import fs from 'node:fs';
const index = fs.readFileSync('index.html', 'utf8');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
const footer = index.slice(index.indexOf('<footer>'), index.indexOf('</footer>'));
assert.ok(!footer.includes('<details'), 'rodapé sem recolhido');
for (const link of ['Fonte AGPL', 'Licença', 'Validar', 'Termos', 'Suporte', 'Sala de Agentes', 'Patreon'])
  assert.ok(footer.includes('>' + link + '<'), link + ' visível no rodapé');
assert.ok(basico.includes("foot.id = 'relatar-problema'"), 'um botão de ticket no rodapé');
assert.ok(!basico.includes('relatar-problema-erro'), 'sem segundo botão');
assert.ok(footer.includes('id="musica"') && footer.includes('>🎵</button>'), 'música discreta');
assert.ok(!footer.includes('🎵música'), 'sem texto chamativo');
assert.ok(basico.includes("musicBtn.textContent = on ? '🎵' : '🎵✕'"), 'estado discreto');
assert.ok(basico.includes('aria-label'), 'música acessível');
console.log('rodape-1198 ok');
