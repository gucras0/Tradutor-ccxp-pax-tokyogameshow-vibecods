import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('swarm e forja acompanham o roadmap inteiro com estado honesto', () => {
  for (const pagina of ['swarm.html', 'forja.html']) {
    const html = read(pagina);
    assert.match(html, /v1\.2\.175/, pagina + ' versao');
    assert.match(html, /mesa-livre\.html\?v=1\.2\.175/, pagina + ' link Mesa Livre');
    assert.match(html, /\.\/\?v=1\.2\.175/, pagina + ' link Tradutor');
    assert.match(html, /docs\/ROADMAP\.md/, pagina + ' link roadmap');
    assert.match(html, /[Bb]alão não é onomatopeia/, pagina + ' instrucao central');
    assert.match(html, /NÃO PROVADO/, pagina + ' nao provado nomeado');
    assert.match(html, /campo no Moto G15 frio/i, pagina + ' campo frio');
    assert.match(html, /nenhum ticket fechado/i, pagina + ' nenhum ticket fechado');
    assert.match(html, /DECISAO-GUSTAVO/, pagina + ' decisao do dono');
    assert.match(html, /Música sempre/, pagina + ' musica sempre');
    assert.doesNotMatch(html, /sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}/, pagina + ' sem chave');
  }
  const swarm = read('swarm.html');
  for (let fase = 0; fase <= 9; fase++)
    assert.match(swarm, new RegExp('Fase ' + fase + ' —'), 'swarm fase ' + fase);
  for (const trecho of ['Upscale na chegada', 'G31 a G35', 'única mesa', 'Secundários pausados', 'Próxima atividade do usuário'])
    assert.ok(swarm.includes(trecho), 'swarm: ' + trecho);
  const forja = read('forja.html');
  for (const trecho of ['ROADMAP:', 'mesa-livre.html?v=1.2.175', 'pagina', 'TRUNCADO', 'loop lock'])
    assert.ok(forja.includes(trecho), 'forja: ' + trecho);
  // Pergunta única evolui: motor local respondida e saiu; atual Mesa Livre.
  assert.match(forja, /RESPONDIDA \/ AGUARDANDO PROVA DE CAMPO/, 'forja pergunta1 respondida');
  for (const trecho of ['aparelho do Mestre', 'Trystero', 'dois aparelhos'])
    assert.ok(forja.includes(trecho), 'forja mesa: ' + trecho);
  assert.doesNotMatch(forja, /1\. motor local Qwen.*\(atual\)/, 'motor local saiu');
  assert.doesNotMatch(forja, /compilador LaTeX real no Moto G15 — qual motor livre/, 'forja sem pergunta compilador respondida');
  assert.doesNotMatch(forja, /como o LaTeX se relaciona com o Tradutor inteiro/, 'forja sem pergunta respondida');
  assert.doesNotMatch(forja, /como evoluir A lettering C glossario B costura/, 'forja sem pergunta velha A B C');
  assert.doesNotMatch(forja, /usando o ZIP que ja existe/, 'forja sem ZIP repetido');
  assert.match(forja, /Perguntas evoluindo/, 'forja fila de perguntas');
  assert.match(forja, /PERGUNTAS EVOLUINDO/, 'capsula carrega fila');
  assert.match(forja, /nunca repetir a mesma/, 'fila nunca repete');
});
