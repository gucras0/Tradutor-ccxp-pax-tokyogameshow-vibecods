// LIC-232: atividades/música — um player só mesmo com toque duplo
// antes do idle, e watchdog não roda com a música desligada
// (celular fraco não esquenta à toa). Mock sem rede/fichinha.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const musica = readFileSync(new URL('../assets/musica.js', import.meta.url), 'utf8');

// Corrida: startBackground é async e só guardava `if (music)`.
// Toque duplo (ou toque + idle) antes do import resolver criava
// dois createMusic = dois players/watchdogs e dois timers de capa.
assert.match(basico, /backgroundPromise|musicLoading/,
  'startBackground precisa de guarda em voo (toque duplo = um player só)');
assert.match(basico, /if \(music \|\| backgroundPromise\) return backgroundPromise|if \(music \|\| musicLoading\) return/,
  'segunda chamada espera a primeira em vez de importar de novo');

// Desligada: watchdog de 1s não pode ficar acordando para sempre.
assert.match(musica, /clearInterval\?\.\(watchdog\)/,
  'setEnabled(false) limpa o watchdog');
assert.match(musica, /watchdog = null/,
  'watchdog volta a null para poder religar');

// LIC-234: se import/createMusic falhar, a guarda em voo não pode
// ficar resolvida com music=null para sempre — clique novo tenta de novo.
assert.match(basico, /catch \{[^}]*backgroundPromise = null/,
  'falha no import limpa backgroundPromise para o próximo toque tentar de novo');
// 02/01/2027: capas separadas da musica; falha da capa limpa o
// timer dela sem derrubar o player.
assert.match(basico, /\.catch\(\(\) => \{ clearInterval\(coverTimer\)/,
  'falha depois da capa limpa o timer de capa');

console.log('atividades-musica-232 ok (mock, sem rede, economia NÃO MEDIDA)');
