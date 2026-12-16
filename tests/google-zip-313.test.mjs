// Google lendo ZIP: lazyEbook etapa presa, wireDirect hash relógio,
// reconstructBoxes obstacles abaixo + validador boxFitted.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reconstructBoxes, diagramacaoOriginalCheck } from '../assets/layout.js';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /pronto — abre o arquivo novo/, 'lazyEbook atualiza etapa');
assert.doesNotMatch(basico, /prev\.h===h/, 'wireDirect sem hash com relógio');
assert.match(basico, /stageKey/, 'wireDirect chave estável etapa+erro');
// caixa cresce mas para antes da foto abaixo
const ocr=[{text:'Hello world this is a long line here.',x:.1,y:.2,width:.3,height:.02}];
const foto={x:.1,y:.27,width:.4,height:.2};
const boxes=reconstructBoxes(ocr,595,842,1,[foto]);
assert.ok(boxes[0].y+boxes[0].height <= foto.y*842+1, `não invade foto abaixo: ${boxes[0].y+boxes[0].height} vs ${foto.y*842}`);
// validador acusa boxFitted colidindo
const page={width:595,height:842,images:[{x:60,y:200,width:200,height:150}],figures:[],covers:[]};
const layout={columns:1,placed:[{text:'texto',x:70,y:220,width:100,size:10,boxFitted:true}]};
const check=diagramacaoOriginalCheck(page,layout,1);
assert.equal(check.ok,false,'boxFitted colidindo reprova');
console.log('google-zip-313 ok');
