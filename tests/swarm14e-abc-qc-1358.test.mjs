import assert from 'node:assert';
import * as m from '../assets/manga-page-pipeline.js';
// C glossario: substring latina nao e termo relevante; termo inteiro e CJK entram
assert.equal(m.filtrarGlossarioRelevante(['Kirukolandia heroes'], 'Kiruko = Kiruko; hero = heroi'), '');
assert.equal(m.filtrarGlossarioRelevante(['Kiruko hero 村へ'], 'Kiruko = Kiruko; hero = heroi; 村 = aldeia'),
  'Kiruko = Kiruko; hero = heroi; 村 = aldeia');
// A lettering: onomatopeia nao vira dialogo dentro do balao; legenda de rodape
const sfx = m.letteringFit('estrondo', { x0: 0, y0: 0, x1: 200, y1: 80 }, { tipo: 'onomatopeia' });
assert.equal(sfx.modo, 'legenda-rodape');
assert.equal(sfx.cabe, false);
assert.equal(m.letteringFit('Oi', { x0: 0, y0: 0, x1: 200, y1: 80 }, { tipo: 'fala' }).cabe, true);
// B QC: SFX sem politica e glifo cruzando contorno barram Pronto
assert.equal(m.qcPorTipo([{ tipo: 'onomatopeia', destino: 'nota', translation: 'estrondo' }]).pronto, false);
assert.equal(m.qcPorTipo([{ tipo: 'onomatopeia', destino: 'nota', translation: 'estrondo', politicaSfx: 'legenda' }]).pronto, true);
assert.equal(m.qcPorTipo([{ tipo: 'sfx', destino: 'nota', translation: 'estrondo', sfxPolicy: 'manter' }]).pronto, true);
assert.equal(m.qcPorTipo([{ tipo: 'fala', destino: 'balao', translation: 'Oi', glifoCruzaContorno: true }]).pronto, false);
assert.equal(m.qcPorTipo([{ tipo: 'fala', destino: 'balao', translation: 'Oi', qc: { glifoCruzaContorno: 1 } }]).pronto, false);
// Amostragem honesta: categoria com menos de 5 e nao-medido, sem inventar aprovacao
const qc = m.qcPorTipo([{ tipo: 'fala', destino: 'balao', translation: 'Oi' }]);
assert.equal(qc.porTipo.fala.amostragem, 'nao-medido');
console.log('swarm14e abc qc ok');
