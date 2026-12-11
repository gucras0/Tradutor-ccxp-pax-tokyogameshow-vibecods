// 1.1.158 DeepSeek segredos: heartbeat etapa + glossarioMatches passivos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ocrPagesWith } from '../assets/manga.js';
import { buildTicket } from '../assets/basico.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';
const phases=[];
await ocrPagesWith([1], { renderPage: async()=>({width:10,height:10}), recognize: async()=>({text:'Aeris 50'}), onProgress:p=>phases.push(p.phase) });
assert.deepEqual(phases,['cache','renderizando','reconhecendo','pronta']);
const stage=sanitizeLogEntry('ocr-stage',{what:'local',page:1,phase:'reconhecendo'});
assert.match(logEvent('pt','ocr-stage',stage.data),/ocr-etapa rota=local p\.1 etapa=reconhecendo/);
const gloss=sanitizeLogEntry('ocr-glossary',{pages:2,terms:3,matches:1});
const glossLine=logEvent('pt','ocr-glossary',gloss.data);
assert.match(glossLine,/ocr-glossario paginas=2 termos=3 glossarioMatches=1/);
const summary=logEvent('pt','ocr-summary',{what:'local',pages:2,ms:1000,maxMs:1000,coldMs:1000,coldMaxMs:1000,coldMedMs:1000,coldPages:2,cached:0,failures:0,partial:0,charsLt30:0,chars30:0,chars100:0,chars500:2,suspect:0});
const ticket=buildTicket({version:'1.1.158',browser:'Android Chrome',unifiedLog:[summary,glossLine].join('\n')});
assert.match(ticket.body,/\|ocrGloss=1\/3\|/);
assert.match(readFileSync('assets/basico.js','utf8'),/ocr-glossary/);
console.log('ocr-heartbeat-glossario-11158 ok');
