import assert from 'node:assert/strict';
const m = await import('../assets/medicoes-ticket.js');
const r = m.coletarMedicoes({ nav:{deviceMemory:4,hardwareConcurrency:8},
  perf:{memory:{usedJSHeapSize:20*1048576,totalJSHeapSize:30*1048576,jsHeapSizeLimit:512*1048576}},
  tempos:{paginaMs:1200,ocrMs:800,motorMs:3000,desenhoMs:450}, pressao:'serious' });
assert.equal(r.ramGB,4); assert.equal(r.heapUsadoMB,20); assert.equal(r.calor,'pressao-serious');
assert.match(m.medicoesTexto(r),/RAM.*4 GB/); assert.match(m.medicoesTexto(r),/heap.*20 MB/);
assert.match(m.medicoesTexto(r),/página 1200 ms/); assert.match(m.medicoesTexto(r),/OCR 800 ms/);
const sem = m.coletarMedicoes({nav:{},perf:{},tempos:{}});
assert.equal(sem.heapUsadoMB,'nao-medido'); assert.equal(sem.calor,'calor-nao-medido');
assert.match(m.medicoesTexto(sem),/NÃO MEDIDO/);
const s = await import('../assets/sensores-ticket.js');
const sens = await s.coletarSensores({versao:'1.2.4',nav:{deviceMemory:4,hardwareConcurrency:8,language:'pt-BR'},win:{innerWidth:400,innerHeight:800},doc:{documentElement:{lang:'pt-BR'}},medicoes:{tempos:{paginaMs:10,ocrMs:5,motorMs:7},perf:{memory:{usedJSHeapSize:1048576}}}});
assert.match(s.sensoresHumano(sens),/Medições/); assert.match(s.sensoresLinha(sens),/heapMB:1/);
console.log('medicoes-ticket-124 ok');
