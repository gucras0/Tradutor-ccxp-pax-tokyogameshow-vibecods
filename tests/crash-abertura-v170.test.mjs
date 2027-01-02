// SPDX-License-Identifier: AGPL-3.0-only
// Crash 02/01/2027 09:19 (print "Ah, nao!" do Chrome no Moto G15 ao
// abrir v1.2.170 com guardado de 55 paginas): causa exata do renderer
// NAO PROVADA. Caminhos pesados provados no codigo da abertura:
// 1) restaurar retinha snap.done[].data (saida pronta, ate 25 MB por
//    item) no doneCache a sessao inteira, mesmo sem baixar nada;
// 2) UI opcional de Avancado (ia-labs/vlm/perfis/diagramacao/motor-ia,
//    ~190 KB) + guia + link-manga importava na abertura, sem toque;
// 3) fundo/musica entrava em idle de 3 s com capa fullscreen trocando
//    a cada 8 s, competindo com a restauracao do guardado.
// Correcao: abertura leve — done preguicoso (data so no toque, merge
// preserva o guardado ao salvar), UI opcional adiada p/ idle longo ou
// 1o toque, fundo em idle de 15 s e capa a cada 30 s. Nada apagado:
// guardado/chaves/modelo intactos, Retomar igual.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressSnapshot, restoreSnapshot } from '../assets/basico.js';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1 done preguicoso: snapshot guarda bytes+marca sem data; restaurar
// nao retem data; salvar por cima funde com o 'atual' guardado.
const snap = progressSnapshot({ done: [{ cacheKey: 'k1', name: 'a.cbz', type: 'x', bytes: 123, preguicoso: 1 }] });
ok(snap.done[0].data === null && snap.done[0].bytes === 123 && snap.done[0].preguicoso === 1,
  'done preguicoso guarda bytes+marca, sem data');
const volta = restoreSnapshot(snap);
ok(volta.done[0].preguicoso === 1 && volta.done[0].bytes === 123,
  'restoreSnapshot preserva a marca preguicosa');
const restore = basico.slice(basico.indexOf('const restoredDb=await idbRestoreEntries'),
  basico.indexOf('const extraKeyRows'));
ok(/preguicoso: 1/.test(restore) && !/doneCache\.set\(d\.cacheKey, \{ name: d\.name, type: d\.type, data: d\.data \}\)/.test(restore),
  'restaurar nao retem data da saida pronta na memoria');
ok(basico.includes("store.get('atual')") && /preguicoso/.test(basico.slice(basico.indexOf('writeCheckpointRecords'), basico.indexOf('deleteCheckpoints'))),
  'salvar funde done preguicoso com o guardado (nao apaga a saida)');
ok(/doneHit\.preguicoso/.test(basico), 'toque/Retomar carrega data do done preguicoso sob demanda');

// 2 UI opcional adiada: helper de boot leve + imports dentro dele.
ok(basico.includes('adiarBoot'), 'helper adiarBoot existe');
for (const mod of ['ia-labs-documentos', 'vlm-layout', 'perfis-pdf', 'diagramacao-ml', 'motor-ia', 'guia', 'link-manga'])
  ok(new RegExp(`adiarBoot\\(\\(\\) =>[^;]*import\\('\\./${mod}\\.js|adiarBoot\\(\\(\\) => \\{[\\s\\S]{0,400}import\\('\\./${mod}\\.js`).test(basico)
    || basico.indexOf(`import('./${mod}.js`) > basico.indexOf('adiarBoot(() => {'),
    `${mod} fora da abertura imediata`);

// 3 fundo/musica: idle longo sem preferencia (v1.2.173: 'on'
// guardado entra em 4 s a pedido do Gustavo, musica de volta),
// capa devagar.
ok(/requestIdleCallback\(startBackground, \{ timeout: prefMusica === 'on' \? 4000 : 15000 \}\)/.test(basico),
  'fundo/musica idle 15 s sem preferencia, 4 s com on guardado');
ok(!/coverTimer = setInterval\([^,]+, 8000\)/.test(basico) && /coverTimer = setInterval\([^,]+, 30000\)/.test(basico),
  'capa fullscreen troca a cada 30 s, nao 8 s');

console.log(`crash-abertura-v170: ${n}/${n} ok`);
