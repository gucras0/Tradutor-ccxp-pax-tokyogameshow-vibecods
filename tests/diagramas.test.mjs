import assert from 'node:assert';
import {buildDiagram,diagramSvg,diagramFileName,wrapTitle,escXml} from '../assets/diagramas.js';
import {createGraph,recordNode,linkNodes} from '../assets/aprender.js';

const graph=createGraph();
recordNode(graph,{title:'Dados Selvagens',status:'aprendido'});
recordNode(graph,{title:'Benny & <Sorte>',status:'aprendendo'});
recordNode(graph,{title:'Abalo',status:'aprendendo'});
linkNodes(graph,'Dados Selvagens','Benny & <Sorte>');
const passos=[{titulo:'Dados Selvagens'},{titulo:'Abalo',preRequisito:'Dados Selvagens'}];

const mapa=buildDiagram({graph,passos,topic:'Savage Worlds',goal:'Mestrar',type:'mapa'});
assert.equal(mapa.total,3);assert.equal(mapa.learned,1);
assert.ok(mapa.edges.length>=2,'ligações do grafo e do fluxo');
const svg=diagramSvg(mapa);
assert.ok(svg.startsWith('<svg')&&svg.includes('viewBox'));
assert.ok(svg.includes('Savage Worlds')&&svg.includes('1/3 aprendidos'));
assert.ok(svg.includes('Benny &amp; &lt;Sorte&gt;'),'escapa XML, sem injeção');
assert.ok(!svg.includes('<Sorte>'));
assert.ok(svg.includes('o livro oficial manda'));

const fluxo=buildDiagram({graph,passos,topic:'Savage Worlds',type:'fluxo'});
assert.ok(fluxo.height>mapa.height/2&&fluxo.nodes[1].y>fluxo.nodes[0].y,'fluxo desce em ordem');
assert.ok(diagramSvg(fluxo).includes('Fluxo dos conceitos'));

const vazio=buildDiagram({});
assert.equal(vazio.total,0);
assert.ok(diagramSvg(vazio).includes('Nenhum conceito ainda'));
assert.equal(diagramFileName(mapa,'png'),'diagrama-mapa-savage-worlds.png');
assert.ok(wrapTitle('Um conceito com nome bem comprido demais para a caixa').length<=3);
assert.equal(escXml('<a>&"\''), '&lt;a&gt;&amp;&quot;&apos;');
console.log('diagramas ok');
