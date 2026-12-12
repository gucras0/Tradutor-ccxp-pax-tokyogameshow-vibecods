// Frente D: duplo clique não duplica, sucesso PDF pronto não vira
// problema sem confirmação, DIAG sanitizado, relay sem token frontend.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTicket, ticketClickAllowed } from '../assets/basico.js';
import { sendTicketRelay } from '../assets/ticket-relay.js';
assert.equal(ticketClickAllowed(0,1000),true);
assert.equal(ticketClickAllowed(1000,1500),false,'duplo clique travado');
assert.equal(ticketClickAllowed(1000,1000+30000),false,'dedup 60s');assert.equal(ticketClickAllowed(1000,1000+61000),true,'depois de 60s pode');
const ok=buildTicket({version:'1.1.213',stage:'Pronto — baixar PDF',error:'',unifiedLog:'prova da ordem pages=10 ready=10 parts=10 pdfPages=10'});
assert.ok(!/^\[problema\]/.test(ok.title),'sucesso não vira problema: '+ok.title);
assert.match(ok.body,/DIAG:/);assert.ok(!/AIza|Bearer|livro\.pdf/.test(ok.body));
const bad=buildTicket({version:'1.1.213',stage:'Traduzindo',error:'falhou gemini:AIzaSyFAKE123456789 livro.pdf'});
assert.match(bad.title,/^\[problema\]/);assert.ok(!/AIzaSyFAKE|livro\.pdf/.test(bad.body));
// relay: mesmo envio concorrente = 1 fetch; sem token no frontend
let fetches=0;const fetchImpl=async()=>{fetches++;await new Promise(r=>setTimeout(r,10));
 return{ok:true,json:async()=>({ok:true,number:1,url:'https://github.com/gucras0/x/issues/1'})}};
const t={title:'[problema] x',body:'corpo do ticket com tamanho bastante aqui'};
const [a,b]=await Promise.all([sendTicketRelay(t,{fetchImpl}),sendTicketRelay(t,{fetchImpl})]);
assert.equal(fetches,1,'relay antiduplicado em voo');assert.equal(a.number,b.number);
const relay=readFileSync(new URL('../assets/ticket-relay.js',import.meta.url),'utf8');
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.ok(!/Authorization|token\s*[:=]\s*['"]/.test(relay),'relay sem token frontend (ghp_ só no sanitizador)');
assert.match(basico,/confirm\(/,'sucesso pede confirmação antes de virar ticket');
console.log('ticket-antiduplicado ok');

// Pós-sucesso dentro de 30s bloqueado (mesmo resultado); falha libera
{
 const before=fetches;
 const c=await sendTicketRelay(t,{fetchImpl});
 assert.equal(fetches,before,'sucesso retém 30s, sem duplicar');assert.equal(c.number,1);
 let n=0;const failFetch=async()=>{n++;return{ok:false,status:500,json:async()=>({error:{message:'x'}})}};
 const t2={title:'[problema] y',body:'outro corpo de ticket bastante longo aqui'};
 await assert.rejects(sendTicketRelay(t2,{fetchImpl:failFetch}));
 await assert.rejects(sendTicketRelay(t2,{fetchImpl:failFetch}));
 assert.equal(n,2,'falha libera pra tentar de novo');
}
console.log('ticket relay retencao ok');
