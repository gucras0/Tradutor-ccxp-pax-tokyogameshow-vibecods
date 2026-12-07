// Tela dos agentes: papéis, barra e documento ao vivo ligados ao progresso real.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
for (const role of ['planejar','traduzir','auditar','corrigir']) assert.ok(app.includes(`'${role}'`), role);
assert.ok(app.includes('Agentes editando o documento'));
assert.ok(app.includes('Barra de progresso'));
assert.ok(app.includes('agent-doc'));
assert.ok(app.includes("agentEvent(phase==='loop'?'corrigir'"));
assert.ok(app.includes('Papéis da sua IA, uma de cada vez'));
assert.ok(css.includes('.agents-card') && css.includes('.agent-chip.on'));
console.log('agentes-tempo-real ok');
