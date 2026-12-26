import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planoDiagramacaoProfissional } from '../assets/manga.js';
const baixa = planoDiagramacaoProfissional({ width: 800, professional: true });
assert.equal(baixa.aplicar, true); assert.equal(baixa.larguraAlvo, 3840); assert.equal(baixa.obrigatorio, true);
assert.equal(baixa.retratamento, 'real-esrgan-animevideov3-onnx-ia');
assert.equal(planoDiagramacaoProfissional({ width: 3840, professional: true }).aplicar, false);
assert.equal(planoDiagramacaoProfissional({ width: 800, professional: false }).aplicar, true); // obrigatorio baixa definicao
const app = readFileSync(new URL('../assets/app.js', import.meta.url),'utf8');
assert.match(app, /Diagramação profissional gráfica/); assert.match(app, /upscale IA 4K obrigatório/);
assert.match(app, /professionalLayout/);
const doc = readFileSync(new URL('../docs/diagramacao-profissional-upscale.md', import.meta.url),'utf8');
assert.match(doc, /Real-ESRGAN.*BSD-3-Clause/s);
assert.match(doc, /financiamento coletivo.*decisão de Gustavo/is);
console.log('diagramacao-profissional-upscale-1310 ok');
