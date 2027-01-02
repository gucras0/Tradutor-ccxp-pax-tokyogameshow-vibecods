import assert from 'node:assert/strict';
import { mangaOcrFragmentacaoGate } from '../assets/manga.js';
// Campo v165 p17: 131 baloes, 126 fracos, 54 rede, 52s != leitura boa
let g=mangaOcrFragmentacaoGate({detectadas:131,fracas:126,recuperadasRede:54,ms:52015,orcamentoMs:30000});
assert.equal(g.estado,'needs_review'); assert.equal(g.ok,false);
assert.ok(g.motivos.includes('fragmentacao-alta')); assert.ok(g.motivos.includes('orcamento-estourado'));
// zero denominador nao e pagina limpa
g=mangaOcrFragmentacaoGate({detectadas:0,fracas:0,ms:100});
assert.equal(g.estado,'NAO_MEDIDO'); assert.equal(g.ok,false);
// leitura boa dentro orcamento
g=mangaOcrFragmentacaoGate({detectadas:14,fracas:1,ms:3000,orcamentoMs:30000});
assert.equal(g.ok,true); assert.equal(g.estado,'ok');
// telemetria quebrada nao apaga resultado: gate puro nao muta entrada
const entrada={detectadas:5,fracas:0,ms:10}; mangaOcrFragmentacaoGate(entrada);
assert.deepEqual(entrada,{detectadas:5,fracas:0,ms:10});
console.log('ocr-fragmentacao-orcamento-p0-165 ok');
