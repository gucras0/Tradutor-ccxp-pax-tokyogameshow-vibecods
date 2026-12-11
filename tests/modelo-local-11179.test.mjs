import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODELOS_LOCAIS, textoConfirmacaoDownload, fatiarParaModeloLocal, promptTraducaoLocal, traduzirComModeloLocal, carregarMotorVerificado, WEBLLM_RUNTIME_SHA256 } from '../assets/modelo-local.js';
import { fillMissingLocally } from '../assets/basico.js';

// Catálogo completo por ordem de peso (Gustavo 11/12/2026)
assert.equal(MODELOS_LOCAIS.length, 66);
assert.ok(MODELOS_LOCAIS.every((m, i) => i === 0 || MODELOS_LOCAIS[i - 1].memoriaMB <= m.memoriaMB), 'ordenado por peso');
assert.equal(new Set(MODELOS_LOCAIS.map(m => m.modelId)).size, 66);
assert.ok(MODELOS_LOCAIS.every(m => m.aparelho && m.qualidade && m.licenca));
assert.match(MODELOS_LOCAIS.find(m => m.id === 'smollm2-360m').aparelho, /celular talvez/);
assert.match(MODELOS_LOCAIS[MODELOS_LOCAIS.length - 1].aparelho, /NASA da tia que fugiu da Iugoslávia/);
assert.match(textoConfirmacaoDownload('qwen2.5-1.5b'), /880 MB/);
assert.match(textoConfirmacaoDownload('smollm2-360m'), /qualidade fraca/);
assert.ok(fatiarParaModeloLocal('a '.repeat(3000)).every(x => x.length <= 2201));
assert.match(promptTraducaoLocal('Hello 42', { language: 'português brasileiro', glossary: [{original:'Armor',translation:'Armadura'}] }), /Armor = Armadura/);
const fake = { gerar: async ({prompt}) => prompt.includes('Hello') ? 'Olá 42' : '' };
assert.equal(await traduzirComModeloLocal(fake, 'Hello 42', {language:'português brasileiro'}), 'Olá 42');
await assert.rejects(() => traduzirComModeloLocal(fake, 'Bye', {}), /vazia/);
// hash divergente não importa
let importou=false;
await assert.rejects(() => carregarMotorVerificado({
  fetchImpl: async () => ({ok:true, arrayBuffer: async () => new TextEncoder().encode('x').buffer}),
  importImpl: async () => { importou=true; },
}), /SHA-256 divergiu/);
assert.equal(importou,false);
assert.match(WEBLLM_RUNTIME_SHA256, /^[0-9a-f]{64}$/);
// restrito sem modelo carregado: download bloqueado, sem rede
const project={parts:[{source:'Hello',translation:''}]};
await assert.rejects(() => fillMissingLocally(project,{language:'português brasileiro',localModelId:'smollm2-360m',localRestricted:true,localClient:{modeloCarregado:null}}), /download bloqueado/);
assert.equal(project.parts[0].translation,'');
// sem confirmação: nada baixa
await assert.rejects(() => fillMissingLocally(project,{language:'português brasileiro',localModelId:'smollm2-360m',localClient:{modeloCarregado:null}}), /nada baixado/);
const index=readFileSync(new URL('../assets/modelo-local.js',import.meta.url),'utf8');
assert.match(index,/Usar modelo local primeiro — sem fichinha \(desligado\)/);
assert.match(index,/modelo-local-apagar/);
assert.doesNotMatch(index,/id="modelo-local"[^>]*checked/);
console.log('modelo-local-11179 ok');
