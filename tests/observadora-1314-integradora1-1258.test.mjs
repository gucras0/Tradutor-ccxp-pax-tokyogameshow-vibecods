import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { orcamentoContextoLote, planoContextoQwen } from '../assets/manga-page-pipeline.js';
import { criarSequenciaMotores } from '../assets/motor-sequencia.js';

const ctx = [{ ordem:1, kind:'fala', bbox:{x0:0,y0:0,x1:9,y1:9}, previousRegion:'a', nextRegion:'b' }];
const semCtx = orcamentoContextoLote(['こんにちは'], { contextoTokens:512 });
const comCtx = orcamentoContextoLote(['こんにちは'], { contextoTokens:512, contextos:ctx, glossario:'termo = termo' });
assert.ok(comCtx.promptTokensEstimados > semCtx.promptTokensEstimados, 'contexto/glossario entram na conta');
assert.equal(comCtx.tokensMedidos, null);
const grande = planoContextoQwen(['あ'.repeat(900)], { contextoTokens:512, contextos:ctx });
assert.equal(grande.acao, 'needs_review-sem-corte');
assert.equal(grande.cabe, false);
assert.equal(grande.tokensMedidos, null);
assert.equal(planoContextoQwen(['a','b'], { contextoTokens:512 }).acao, 'chamar');
assert.equal(planoContextoQwen(Array(20).fill('あ'.repeat(40)), { contextoTokens:512 }).acao, 'repartir');

let eventos=[]; const seq=criarSequenciaMotores({ descansoMs:0, sleep:async()=>{}, onEvento:e=>eventos.push(e.tipo), motores:[
 {id:'qwen',confirmado:true,carregar:async()=>{},traduzir:async()=>'ok',descarregar:async()=>{throw new Error('unload falhou')}},
 {id:'hy',confirmado:true,carregar:async()=>{},traduzir:async()=>'ok2',descarregar:async()=>{}}
]});
await seq.carregarMotor('qwen');
const fechado=await seq.descarregarAtual('parar-ou-fechar');
assert.equal(fechado.confirmado,false);
assert.equal(fechado.motorId,'qwen');
assert.equal(seq.estado().residente,null);
assert.ok(!eventos.includes('descarregado'), 'falha nao vira descarregado');
assert.ok(eventos.includes('descarregar-erro'));

const modelo=readFileSync(new URL('../assets/modelo-local.js',import.meta.url),'utf8');
assert.match(modelo,/planoContextoQwen/);
assert.match(modelo,/contexto-estourado-sem-corte/);
assert.match(modelo,/descarregarMotorLocalProduto[\s\S]*return sequenciaProduto\.descarregar/);
console.log('observadora-1314-integradora1-1258 ok');
