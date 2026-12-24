// SPDX-License-Identifier: AGPL-3.0-only
// #181 v1.2.31: pagina 9/30 espera segunda leitura 16-96s e clique
// baixar Qwen durante corrida. Causas: espera dormia inteira sem
// responder Parar; segunda leitura esperava chave em cooldown sem
// girar p/ chave livre; UI Qwen montada durante corrida nascia
// destravada (trava so no inicio) e handlers reabilitavam botoes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mangaEscolherChaveLivre } from '../assets/manga.js';
const agora = 100000;
assert.equal(mangaEscolherChaveLivre([agora+60000, agora-1], 0, agora), 1, 'gira p/ chave livre');
assert.equal(mangaEscolherChaveLivre([agora-1, agora+60000], 0, agora), 0, 'atual livre fica');
assert.equal(mangaEscolherChaveLivre([agora+60000, agora+30000], 0, agora), -1, 'nenhuma livre nomeado');
const manga = await readFile(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /esperaSegunda>95000/, 'cooldown longo adia nomeado, nao espera 95s p/ martelar');
assert.match(manga, /restam \$\{Math\.ceil\(restante \/ 1000\)\}s/, 'espera mostra contagem util');
assert.match(manga, /Math\.min\(1000, restante\)/, 'espera em fatias responde Parar');
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /'modelo-local-abrir'/, 'abrir Qwen tambem trava');
assert.match(basico, /travarMotores\(motoresTravados\)/, 'UI montada durante corrida reaplica trava');
assert.match(basico, /dataset\.motoresTravados/, 'trava visivel p/ modulo Qwen');
const modelo = await readFile(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
assert.match(modelo, /motoresTravadosUi\(\)/, 'handler Qwen consulta trava');
assert.match(modelo, /baixar Qwen durante a traducao nao comeca/, 'erro/feedback nomeado sem baixar paralelo');
assert.doesNotMatch(modelo, /finally \{ btnB\.disabled = false; \}/, 'fim download nao destrava durante corrida');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(index.indexOf('id="modelo-local-ui"') < index.indexOf('id="mais-opcoes"'), 'Qwen visivel fora de Mais opcoes');
assert.match(basico, /Qwen obrigatoria se o Google travar/, 'estado/papel claro um toque');
assert.match(manga, /soonest - now > 30000/, 'cooldown longo nao espera repetido: adia p/ OCR+Qwen nomeado');
console.log('ticket181-qwen-espera-1228: ok');
// NLLB configuracao: codigos ingles/ISO, WASM q8 1 fio, destino real
import { nllbCode, NLLB_CONFIG } from '../assets/local-ia.js';
assert.equal(nllbCode('Japanese'), 'jpn_Jpan');
assert.equal(nllbCode('Brazilian Portuguese'), 'por_Latn');
assert.equal(nllbCode('ja'), 'jpn_Jpan');
assert.equal(nllbCode('pt-BR'), 'por_Latn');
assert.equal(nllbCode('español'), 'spa_Latn');
assert.deepEqual(NLLB_CONFIG, { device: 'wasm', dtype: 'q8', threads: 1 });
const cascata = await readFile(new URL('../assets/nllb-qwen-cascata.js', import.meta.url), 'utf8');
assert.doesNotMatch(cascata, /const destino=\/english/, 'destino nao cai p/ portugues por padrao');
assert.match(cascata, /catch\(e\)\{ erroRascunho=e; \}[\s\S]*const descargaNllb=await nllb\.unloadNllb\(\)/, 'NLLB descarrega mesmo com erro, com confirmacao');
assert.match(cascata, /nllb-rascunho-fallback-qwen-falhou/, 'Qwen nao carrega: rascunho fica nomeado');
