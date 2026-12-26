// SPDX-License-Identifier: AGPL-3.0-only
// Ordem do Gustavo 26/12/2026: "Eu nao bloqueei nada nao, voce tem
// que fazer todas essas coisas que faltam." Config preenchida com
// essa ordem; portao injetado nao e confiado (reavalia da evidencia).
import assert from 'node:assert/strict';
import { decisoes, limiares } from '../assets/config-decisoes.js';
import { avaliarPortaoProducao } from '../assets/gates-g31-g33.js';

assert.equal(decisoes.mapaGates, 'g34-publicacao-verificada-g35-campo-palavra');
assert.equal(decisoes.motorG32, 'wasm-texlyre-busytex-xelatex');
assert.match(decisoes.ordemPublicacao, /nao bloqueei nada/);
assert.equal(limiares.overflowMax, 0);
assert.deepEqual([...limiares.whitelistJapones], ['onomatopeia-legenda-numerada-rodape']);
assert.ok(Object.values(limiares.qcMax).every(v => v === 0 || v === 2));
assert.equal(limiares.qcMax.japaneseResidual, 0);
assert.equal(limiares.qcMax.diffGeometria, 2);

// portao fabricado injetado e ignorado: sem evidencia crua, bloqueia
const forjado = { pronto: true, bloqueios: [] };
const r = avaliarPortaoProducao({ g31: forjado, g32: forjado, g33: forjado, g34: forjado, g35: forjado });
assert.equal(r.pronto, false);
assert.ok(r.bloqueios.length > 0);
console.log('motor-limiar-1344 ok');
