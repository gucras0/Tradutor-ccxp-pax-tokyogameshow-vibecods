import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { avaliarMusicaSnapshot, testarMusicaSozinha, pluginTesteMusica } =
  await import('../assets/musica-plugin-teste.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1. Tocando mudo antes do toque: player provado, som NAO provado.
let r = avaliarMusicaSnapshot({ enabled:true, loaded:true, ready:true, playing:true,
  soundOn:false, interacted:false, watchdogAtivo:true, playerState:'playing', muted:true });
ok(r.estado === 'tocando-mudo-antes-do-toque' && r.ok === true, 'mudo antes toque nomeado');
ok(r.naoProvado.includes('som-audivel-no-aparelho'), 'som audivel nao fingido');

// 2. Tocando com som confirmado.
r = avaliarMusicaSnapshot({ enabled:true, loaded:true, ready:true, playing:true,
  soundOn:true, interacted:true, watchdogAtivo:true, playerState:'playing', muted:false });
ok(r.estado === 'tocando-com-som-confirmado' && r.falhas.length === 0, 'som confirmado');

// 3. Desligada pela pessoa: plugin nao religa sozinho.
let loads = 0;
r = await testarMusicaSozinha({ enabled:false, load:()=>loads++,
  status:()=>({ enabled:false, loaded:false, ready:false, playing:false,
    soundOn:false, interacted:false, watchdogAtivo:false, playerState:'nao-carregado', muted:'nao-medido' }) },
  { tentativas:3, esperaMs:0, sleep:async()=>{} });
ok(r.estado === 'desligada-pela-pessoa' && loads === 0, 'desligada respeitada sem load');

// 4. Ligada e parada: plugin chama load uma vez e espera sozinha ate tocar.
let seq = [
  { enabled:true, loaded:false, ready:false, playing:false, soundOn:false, interacted:false, watchdogAtivo:false, playerState:'nao-carregado', muted:'nao-medido' },
  { enabled:true, loaded:true, ready:true, playing:false, soundOn:false, interacted:false, watchdogAtivo:true, playerState:'paused', muted:true },
  { enabled:true, loaded:true, ready:true, playing:true, soundOn:false, interacted:false, watchdogAtivo:true, playerState:'playing', muted:true },
];
loads = 0;
r = await testarMusicaSozinha({ enabled:true, load:()=>loads++, status:()=>seq.shift() || seq.at(-1) },
  { tentativas:5, esperaMs:0, sleep:async()=>{} });
ok(loads === 1 && r.estado === 'tocando-mudo-antes-do-toque' && r.tentativasUsadas === 3, 'testa sozinha load uma vez');

// 5. Nunca toca: falha nomeada, sem declarar pronto.
r = await testarMusicaSozinha({ enabled:true, load:()=>{},
  status:()=>({ enabled:true, loaded:true, ready:true, playing:false, soundOn:false,
    interacted:true, watchdogAtivo:true, playerState:'paused', muted:false }) },
  { tentativas:2, esperaMs:0, sleep:async()=>{} });
ok(r.ok === false && r.falhas.includes('player-nao-tocou-no-tempo-do-teste'), 'timeout nomeado');

// 6. Plugin tem identidade e nao promete campo/calor.
ok(pluginTesteMusica.id === 'musica-teste-sozinha' && typeof pluginTesteMusica.testar === 'function', 'plugin identidade');
ok(r.naoProvado.includes('campo-frio-moto-g15') && r.naoProvado.includes('calor-memoria'), 'campo calor nao provados');

// 7. Fiação real: musica expoe status medido, basico so com ?musica-teste=1, SW guarda plugin.
const musica = readFileSync('assets/musica.js','utf8');
const basico = readFileSync('assets/basico.js','utf8');
const sw = readFileSync('sw.js','utf8');
ok(musica.includes('status()') && musica.includes('watchdogAtivo') && musica.includes('playerState'), 'status medido musica');
ok(basico.includes("musica-teste") && basico.includes('musica-plugin-teste.js?v=1.1.489'), 'basico plugin sob demanda');
ok(sw.includes("'musica-plugin-teste'"), 'sw core plugin');
console.log(`musica-plugin-472 ${n}/${n}`);
