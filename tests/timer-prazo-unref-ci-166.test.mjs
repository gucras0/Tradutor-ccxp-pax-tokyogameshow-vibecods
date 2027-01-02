import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
// Regressao CI v1.2.165: timer.unref() no prazo obrigatorio deixava
// o Node cancelar o teste (event loop sem handle) em vez de rejeitar
// com erro nomeado. Filho isolado: so o timer segura o processo.
const codigo = `
import { executarComPrazoQuarentena } from './assets/upscale-ia.js';
try {
  await executarComPrazoQuarentena(() => new Promise(() => {}), 25, 'ERR_UPSCALE_TILE_TIMEOUT');
  console.log('SEM-ERRO');
} catch (e) { console.log(e.message); }
`;
const saida = execFileSync(process.execPath,
  ['--input-type=module', '-e', codigo], { encoding: 'utf8', timeout: 10000 });
assert.match(saida, /ERR_UPSCALE_TILE_TIMEOUT tetoMs=25/);
console.log('timer prazo sem unref ok');
