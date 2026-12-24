import assert from 'node:assert/strict';
const term=await import('../assets/terminal.js');
// A: schema nomeia campos; B: sanitizador preserva; C: linha renderiza
assert.ok(term.LOG_SCHEMA_ABC?.A?.includes('nGpuLayers'));
assert.ok(term.LOG_SCHEMA_ABC?.B?.includes('fallback'));
assert.ok(term.LOG_SCHEMA_ABC?.C?.includes('quem-trabalhou'));
const e=term.sanitizeLogEntry('quem-trabalhou',{quemTrabalhou:['wllama-qwen06-wllama-webgpu-parcial'],runtime:'wllama-webgpu-parcial',gpu:'adapter-obtido',device:'obtido',adapter:'arm-mali',fallback:'nenhum',nGpuLayers:4,threadsMotor:1,nucleos:8,chave:'segredo-nao-entra'});
assert.equal(e.data.nGpuLayers,4); assert.equal(e.data.adapter,'arm-mali');
assert.equal(e.data.fallback,'nenhum'); assert.equal(e.data.chave,undefined);
const linha=term.logEvent('pt',e.kind,e.data,0);
assert.match(linha,/n_gpu_layers=4/); assert.match(linha,/adapter=arm-mali/);
assert.match(linha,/fallback=nenhum/); assert.doesNotMatch(linha,/\?/);
console.log('log-schema-abc-1222 ok');
