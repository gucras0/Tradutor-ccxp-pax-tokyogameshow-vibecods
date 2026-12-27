import assert from 'node:assert';
import { coletarMedicoes, medicoesTexto } from '../assets/medicoes-ticket.js';
const m=coletarMedicoes({nav:{deviceMemory:4,hardwareConcurrency:8,userAgent:'Mozilla Android aarch64'},perf:{memory:{usedJSHeapSize:104857600}}});
assert.equal(m.arquitetura,'arm64'); assert.equal(m.ramGB,4); assert.equal(m.desempenho,'fraco-ram4');
const x=coletarMedicoes({nav:{userAgentData:{architecture:'x86',bitness:'64'}},perf:{}});
assert.equal(x.arquitetura,'x86_64'); assert.equal(x.ramGB,'nao-medido'); assert.equal(x.desempenho,'nao-medido');
assert.match(medicoesTexto(m),/arquitetura arm64/);
console.log('arm ram ok');
