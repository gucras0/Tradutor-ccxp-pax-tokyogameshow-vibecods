import assert from 'node:assert';
import { readFileSync } from 'node:fs';
// canvasBytes null nao pode pendurar (externo v129)
const manga = await import('../assets/manga.js?v=1.2.14').catch(e=>{throw e});
assert.equal(typeof manga.canvasBytes,'function','canvasBytes exportado');
await assert.rejects(()=>manga.canvasBytes({toBlob(cb){cb(null)}}),/pagina-nao-codificada/);
await assert.rejects(()=>manga.canvasBytes({toBlob(){}},{timeoutMs:20}),/tempo|timeout/i);
const ok = await manga.canvasBytes({toBlob(cb){cb(new Blob([new Uint8Array([1,2])]))}});
assert.deepEqual([...ok],[1,2]);
// fontes timeout + pin commit, sem @main
const fontesSrc=readFileSync('assets/manga-fontes.js','utf8');
assert.ok(!fontesSrc.includes('@main'),'fonte sem @main');
assert.match(fontesSrc,/google\/fonts@[0-9a-f]{40}/);
const {carregarFontesManga}=await import('../assets/manga-fontes.js?v=1.2.14');
const st=await carregarFontesManga({timeoutMs:20,fetchFn:(u,o)=>new Promise((res,rej)=>{o?.signal?.addEventListener('abort',()=>rej(Object.assign(new Error('abort'),{name:'AbortError'})))}),FontFaceCtor:class{},fonts:{add(){},check:()=>true}});
assert.ok(st.fontes.every(f=>f.fallback&&/prazo|tempo|abort/i.test(f.erro)),JSON.stringify(st));
// unload timeout nao pendura desenho
const t0=Date.now(); await manga.descarregarMotorAntesDeDesenhar({descarregar:()=>new Promise(()=>{})},{timeoutMs:30});
assert.ok(Date.now()-t0<1000,'unload timeout');
// checkpoint timeout nomeado
const {mangaGravarCheckpointDesenho}=await import('../assets/checkpoint-desenho.js?v=1.2.14');
await assert.rejects(()=>mangaGravarCheckpointDesenho({set:()=>new Promise(()=>{})},1,{},{timeoutMs:20}),/prazo-esgotado/);
// pre-fase lida no ticket sensores
const sens=await import('../assets/sensores-ticket.js?v=1.2.14');
const s=await sens.coletarSensores({versao:'1.2.14',preFase:{pagina:4,total:15,fase:'encode',versao:'1.2.14',sequencia:9},nav:{},win:{},doc:{documentElement:{lang:'pt-BR'}}});
assert.match(sens.sensoresLinha(s),/preFase=encode\|prePagina=4\/15/);
assert.match(sens.sensoresHumano(s),/Última fase.*encode.*4\/15/);
console.log('canvas-nulo-1210 ok');
const ml=await import('../assets/modelo-local.js?v=1.2.14');
const g=ml.gatesQwenLocal({modeloId:'qwen3.5-0.8b-gguf',deviceMemory:4});
assert.equal(g.g1Memoria,'aviso-4gb-nao-bloqueia'); assert.ok(g.g0Escolhido&&g.g3TimeoutParar&&g.g4QuemNomeado);
console.log('gates qwen ok');
