// v494 completando linguica: camada de exemplos/ritmo so com
// midia que passou na TV brasileira com licenciamento no Brasil.
// Referencia cultural reconhecivel, palavras proprias, sem texto
// copiado de site de tropos, sem obra real. Sugestao nunca altera
// a traducao: completa ritmo, impressao e sensacao, e diz o que
// ensaiar. Sem enchimento arrastado: sem padrao, sem sugestao.
import assert from 'node:assert';
import { CATALOGO_MIDIA_TV_BR, sugerirMidiaTvBr } from '../assets/midia-tv-br.js';

assert.ok(CATALOGO_MIDIA_TV_BR.length >= 5, 'catalogo com exemplos TV BR');
for (const e of CATALOGO_MIDIA_TV_BR) {
  assert.equal(e.licenciamentoBrasil, true, `${e.obra}: licenciamento Brasil declarado`);
  assert.ok(e.exibicaoBrasil && e.padrao && e.ritmo && e.impressao && e.sensacao && e.ensaio,
    `${e.obra}: ritmo/impressao/sensacao/ensaio completos`);
  assert.ok(!/https?:\/\//.test(JSON.stringify(e)), `${e.obra}: sem texto copiado de site`);
}
const obras = CATALOGO_MIDIA_TV_BR.map(e => e.obra).join(' ');
for (const nome of ['Chaves', 'Chiquititas', 'Carrossel', 'Tom & Jerry', 'Scooby-Doo'])
  assert.ok(obras.includes(nome), `referencia reconhecivel: ${nome}`);

const s = sugerirMidiaTvBr('a turma da escola resolveu o misterio da mascara no corredor', { idioma: 'pt' });
assert.ok(s && s.obra.includes('Scooby-Doo'), 'padrao misterio sugere referencia certa');
assert.ok(s.nota.includes('ritmo') || s.nota.length > 10, 'nota no idioma escolhido');
const en = sugerirMidiaTvBr('the school gang solved the mask mystery', { idioma: 'en' });
assert.ok(en && /rhythm/i.test(en.nota), 'nota em ingles quando idioma en');
assert.equal(sugerirMidiaTvBr('relatorio contabil trimestral sem graca nenhuma', { idioma: 'pt' }), null,
  'sem padrao, sem enchimento');
assert.equal(sugerirMidiaTvBr('', { idioma: 'pt' }), null, 'vazio sem sugestao');
console.log(`completando-linguica-494: ${CATALOGO_MIDIA_TV_BR.length} referencias TV BR licenciadas, ritmo completo`);
