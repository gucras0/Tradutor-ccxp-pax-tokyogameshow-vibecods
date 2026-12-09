// Engenharia de linguagem não: low-resource, Segmenter, IPA, conlang.
import assert from 'node:assert/strict';
import { graphemes, isCaseSensitiveTerm, containsTerm, weightedChars, buildPrompt } from '../assets/api.js';
import { toVisualOrder } from '../assets/layout.js';

// Intl.Segmenter: grafema não parte marca combinante nem ZWJ
assert.deepEqual(graphemes('éx'), ['é', 'x']);
assert.equal(graphemes('áb').length, 2);
// Clique IPA é letra do termo, fronteira funciona
assert.ok(containsTerm('o ǃaqui fala', 'ǃaqui'));
assert.ok(!containsTerm('xǃaqui', 'ǃaqui'));
// Klingon caixa-sensível: Q ≠ q, maiúscula interna exata
assert.ok(isCaseSensitiveTerm('tlhIngan') && isCaseSensitiveTerm("Qapla'"));
assert.ok(containsTerm('tlhIngan Hol', 'tlhIngan'));
assert.ok(!containsTerm('tlhingan hol', 'tlhIngan'), 'caixa dobrada não casa Klingon');
assert.ok(!containsTerm("qapla'", "Qapla'"));
assert.ok(containsTerm('Espada longa', 'espada'), 'termo comum segue insensível');
// PUA (pIqaD): caractere de palavra, casa exato e com fronteira
assert.ok(isCaseSensitiveTerm('\uf8d0'));
assert.ok(containsTerm('a \uf8d0 b', '\uf8d0'));
assert.ok(!containsTerm('x\uf8d0y', '\uf8d0'), 'PUA dentro de palavra não casa solto');
// Low-resource: peso por grafema, IPA/PUA denso, combinante não dobra
assert.equal(weightedChars('abc'), 3);
assert.equal(weightedChars('é'), 1, 'grafema tonal conta um');
assert.ok(weightedChars('ǃǂ') >= 3, 'clique IPA pesa denso');
assert.ok(buildPrompt({ source: "Qapla'" }, [], {}).includes('Q≠q'), 'prompt preserva caixa/IPA/PUA');
// RTL visual sem partir grafema combinante
assert.ok(toVisualOrder('אב é').includes('é'));
console.log('linguagem-nao-engenharia OK');
