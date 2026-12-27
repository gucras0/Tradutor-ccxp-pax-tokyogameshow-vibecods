// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
// Analise externa LaTeX v1.2.118 (14 niveis) auditada no codigo:
// LaTeX compoe texto/geometria ja decididos; nao le, nao detecta,
// nao traduz, nao amplia. O contrato do pagePlan era frouxo:
// regiao vazia, caixa fora da pagina, fonte inventada/ignorada,
// sem ordem de leitura, tamanho absurdo, contagem ausente e
// pagina duplicada passavam e viravam .tex silencioso.
import { gerarTexDeterministico, validarPlanoLatexPagina,
  registroEscalaPagina } from '../assets/latex-pr1-pr2.js';

const reg = { id: 'r1', tipo: 'fala', ordem: 1,
  bbox: { x0: 10, y0: 10, x1: 210, y1: 110 },
  textoOriginal: 'あ', traducao: 'Oi', fonte: 'Patrick Hand',
  tamanhoBp: 12 };
const pag = { pagina: 1, origW: 1000, origH: 1500,
  tratW: 4000, tratH: 6000, upscaleAplicado: true,
  artePath: 'p001-arte.png', detectados: 1, descartados: [],
  regioes: [reg] };
const comReg = extra => ({ ...pag, regioes: [{ ...reg, ...extra }] });

assert.equal(validarPlanoLatexPagina(pag).ok, true, 'plano completo passa');
// fonte do plano e a fonte do .tex, nao a da classe por cima
assert.match(gerarTexDeterministico([pag]), /\\fontspec\{Patrick Hand\}/,
  'fonte do pagePlan entra no tex');
// registro de escala: original x leitura, sem inventar medicao
assert.deepEqual(registroEscalaPagina(pag), {
  original: { w: 1000, h: 1500 }, leitura: { w: 4000, h: 6000 },
  escala: { x: 4, y: 4 }, upscaleAplicado: true });
assert.deepEqual(registroEscalaPagina({ origW: 626, origH: 900 }), {
  original: { w: 626, h: 900 }, leitura: null,
  escala: null, upscaleAplicado: null });

for (const [nome, plano, padrao] of [
  ['original vazio', comReg({ textoOriginal: ' ' }), /textoOriginal-vazio/],
  ['traducao vazia', comReg({ traducao: '' }), /traducao-vazia/],
  ['caixa fora', comReg({ bbox: { x0: 900, y0: 10, x1: 2000, y1: 110 } }),
    /bbox-fora-da-pagina/],
  ['fonte inventada', comReg({ fonte: 'Fonte Inventada' }),
    /fonte-fora-da-allowlist/],
  ['sem ordem', comReg({ ordem: undefined }), /ordem-invalida/],
  ['tamanho absurdo', comReg({ tamanhoBp: 10000 }), /tamanhoBp-invalido/],
  ['fonte maior que a caixa', comReg({ tamanhoBp: 40 }),
    /tamanhoBp-maior-que-caixa/],
  ['sem contagem', { ...pag, detectados: undefined },
    /detectados-ausente/],
  ['descartados nao lista', { ...pag, descartados: null },
    /descartados-invalido/],
  ['caminho inseguro', { ...pag, artePath: '../segredo.png' },
    /caminho-fora-da-allowlist/],
  ['trat invalido', { ...pag, tratW: 0 }, /dimensoes-leitura-invalidas/],
  ['upscale nao booleano', { ...pag, upscaleAplicado: 'sim' },
    /upscaleAplicado-invalido/],
]) {
  const v = validarPlanoLatexPagina(plano);
  assert.equal(v.ok, false, nome + ' barra');
  assert.match(v.erros.join(','), padrao, nome + ' nomeado');
}
// ordem duplicada: leitura RTL nao se decide por desempate de id
const dupOrdem = { ...pag, detectados: 2, regioes: [reg,
  { ...reg, id: 'r2', bbox: { x0: 300, y0: 10, x1: 500, y1: 110 } }] };
assert.match(validarPlanoLatexPagina(dupOrdem).erros.join(','),
  /ordem-duplicada/);
// pagina duplicada nao vira duas paginas no PDF
assert.throws(() => gerarTexDeterministico([pag, pag]),
  /pagina-duplicada/);
console.log('latex-contrato-1368 ok');
