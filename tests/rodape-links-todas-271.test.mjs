// LIC-271: portal quieto; rodapé sempre visível com link de todas as coisas.
import assert from 'node:assert'; import fs from 'node:fs';
const index = fs.readFileSync('index.html', 'utf8');
const footer = index.slice(index.indexOf('<footer>'), index.indexOf('</footer>'));
assert.ok(footer.length > 0, 'rodapé existe');
assert.ok(!footer.includes('<details'), 'rodapé sem recolhido/ver mais');
const links = [
  ['https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/', 'Tradutor'],
  ['https://gucras0.github.io/sala-de-agentes/chat.html', 'Sala de Agentes'],
  ['https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods', 'Código do Tradutor'],
  ['https://github.com/gucras0/sala-de-agentes', 'Código da Sala'],
  ['https://www.patreon.com/RubiksCubeHumanRights', 'Patreon'],
  ['https://humanrights.bio.link/', 'Banda'],
  ['https://gucras0.github.io/carrodogolpe.com/', 'carrodogolpe'],
];
for (const [href, texto] of links)
  assert.ok(footer.includes(`href="${href}"`) && footer.includes('>' + texto + '<'), texto + ' visível e tocável no rodapé');
assert.ok(footer.includes('Fix My Code (em construção)'), 'Fix My Code só texto em construção');
assert.ok(!/href="[^"]*fix-my-code/i.test(footer), 'sem URL inventada do Fix My Code');
console.log('rodape-links-todas-271 ok');
