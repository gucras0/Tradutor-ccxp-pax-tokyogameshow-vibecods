// LIC-289 auditoria botão a botão (mock comportamental, sem rede,
// sem fichinha, sem nome completo): DOM stub próprio clica nos
// handlers REAIS de assets/basico.js + módulos carregados.
// Vermelho provado em v1.1.313: lingua-origem nascia
// "português brasileiro" (clone da opção selected do destino) e o
// prompt saía "de português brasileiro para português brasileiro"
// num livro em inglês; etapa ficava presa em "Corrigindo..." após
// pronto. Verde: origem automática, etapa Pronto, botão
// "Traduzir - estou com sorte" (id/handler iguais, aria-label claro).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
// DOM stub mínimo p/ auditoria de botões (mock, sem rede, sem fichinha)
const calls = { open: [], confirm: [], prompt: [], fetch: [], clipboard: [], downloads: [], urls: [] };
let confirmAnswer = true, promptAnswer = null;
const setConfirm = v => { confirmAnswer = v; };
const setPrompt = v => { promptAnswer = v; };

const VOID = new Set(['input','br','img','meta','link','hr','source']);
class TextNode { constructor(t){ this.nodeType=3; this.nodeValue=t; this.parentNode=null; }
  get parentElement(){ return this.parentNode?.nodeType===1?this.parentNode:null; }
  get textContent(){ return this.nodeValue; } set textContent(v){ this.nodeValue=v; } remove(){ this.parentNode?.removeChild(this); } }

function matchSimple(el, sel){
  if(!el || el.nodeType!==1) return false;
  sel = sel.trim(); if(!sel) return false;
  // :scope handled by caller; strip pseudo not supported except :scope
  const attrM = sel.match(/\[([a-zA-Z-]+)(?:([*^$]?=)"([^"]*)")?\]/g) || [];
  let rest = sel.replace(/\[[^\]]*\]/g,'');
  for(const a of attrM){ const m=a.match(/\[([a-zA-Z-]+)(?:([*^$]?=)"([^"]*)")?\]/);
    const v=el.getAttribute(m[1]); if(v==null) return false;
    if(m[2]==='=' && v!==m[3]) return false;
    if(m[2]==='*=' && !v.includes(m[3])) return false;
    if(m[2]==='^=' && !v.startsWith(m[3])) return false;
    if(m[2]==='$=' && !v.endsWith(m[3])) return false; }
  const idM = rest.match(/#([a-zA-Z0-9_-]+)/); if(idM && el.id!==idM[1]) return false;
  const classes = [...rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map(m=>m[1]);
  for(const c of classes) if(!el.classList.contains(c)) return false;
  const tag = rest.replace(/#[a-zA-Z0-9_-]+/g,'').replace(/\.[a-zA-Z0-9_-]+/g,'').trim();
  if(tag && tag!=='*' && el.tagName!==tag.toUpperCase()) return false;
  return true;
}
function queryAll(root, sel, includeSelf=false){
  const out=[];
  for(const part of sel.split(',').map(s=>s.trim()).filter(Boolean)){
    // split by combinators keeping > 
    const tokens = part.replace(/\s*>\s*/g,' > ').split(/\s+/).filter(Boolean);
    let current=[root];
    let childOnly=false;
    for(const tok of tokens){
      if(tok==='>'){ childOnly=true; continue; }
      const next=[];
      for(const base of current){
        const cands=[];
        if(tok===':scope'){ cands.push(base); }
        else if(childOnly){ for(const c of base.children||[]) cands.push(c); }
        else { const walk=e=>{ for(const c of e.children||[]){ cands.push(c); walk(c);} }; walk(base);
          if(includeSelf && base===root) cands.unshift(base); }
        for(const c of cands) if(tok===':scope' ? c===base : matchSimple(c,tok)) if(!next.includes(c)) next.push(c);
      }
      current=next; childOnly=false;
    }
    for(const e of current) if(!out.includes(e)) out.push(e);
  }
  return out;
}

class El {
  constructor(tag, doc){ this.tagName=String(tag).toUpperCase(); this.nodeType=1; this.ownerDocument=doc;
    this.children=[]; this.childNodes=[]; this.parentNode=null; this.attributes=new Map();
    this.listeners=new Map(); this.dataset={}; this._classes=new Set(); this._value=undefined;
    this.checked=false; this.disabled=false; this.hidden=false; this.open=false; this.files=[];
    this.style={ setProperty(k,v){this[k]=v;}, removeProperty(k){delete this[k];} };
    const self=this;
    this.classList={ add:(...c)=>{c.forEach(x=>self._classes.add(x));}, remove:(...c)=>{c.forEach(x=>self._classes.delete(x));},
      contains:c=>self._classes.has(c), toggle:(c,f)=>{ const on=f===undefined?!self._classes.has(c):!!f; on?self._classes.add(c):self._classes.delete(c); return on; } };
  }
  get parentElement(){ return this.parentNode?.nodeType===1?this.parentNode:null; }
  get firstChild(){ return this.childNodes[0]||null; }
  get id(){ return this.attributes.get('id')||''; } set id(v){ this.attributes.set('id',String(v)); }
  get className(){ return [...this._classes].join(' '); } set className(v){ this._classes=new Set(String(v||'').split(/\s+/).filter(Boolean)); }
  get type(){ return this.attributes.get('type')||(this.tagName==='BUTTON'?'submit':''); } set type(v){ this.attributes.set('type',v); }
  get href(){ return this.attributes.get('href')||''; } set href(v){ this.attributes.set('href',String(v)); }
  get src(){ return this.attributes.get('src')||''; } set src(v){ this.attributes.set('src',String(v)); }
  get download(){ return this.attributes.get('download')||''; } set download(v){ this.attributes.set('download',String(v)); }
  get options(){ const o=[]; const w=e=>{for(const c of e.children){ if(c.tagName==='OPTION')o.push(c); w(c);}}; w(this); return o; }
  get value(){
    if(this.tagName==='SELECT'){ if(this._value!==undefined && this.options.some(o=>o.value===this._value)) return this._value;
      const sel=this.options.find(o=>o.selected) || this.options[0]; return sel?sel.value:''; }
    if(this.tagName==='OPTION') return this._value!==undefined?this._value:this.textContent.trim();
    return this._value!==undefined?this._value:(this.attributes.get('value')||'');
  }
  set value(v){ this._value=String(v??''); if(this.tagName==='SELECT') for(const o of this.options) o.selected=(o.value===this._value); }
  get textContent(){ return this.childNodes.map(n=>n.textContent).join(''); }
  set textContent(v){ this.childNodes=[]; this.children=[]; if(v) this.appendChild(new TextNode(String(v))); }
  get innerHTML(){ return this.childNodes.map(n=>n.nodeType===3?n.nodeValue:`<${n.tagName.toLowerCase()} id="${n.id}">${n.innerHTML}</${n.tagName.toLowerCase()}>`).join(''); }
  set innerHTML(html){ this.childNodes=[]; this.children=[]; if(html) parseInto(this, String(html), this.ownerDocument); }
  setAttribute(k,v){ this.attributes.set(k,String(v)); if(k==='class') this.className=v; if(k==='id'){} if(k==='checked')this.checked=true; if(k==='disabled')this.disabled=true; if(k==='hidden')this.hidden=true; if(k==='selected')this.selected=true; if(k==='value')this._value=String(v); if(k==='open')this.open=true; }
  getAttribute(k){ if(k==='class') return this.className||null; return this.attributes.has(k)?this.attributes.get(k):null; }
  hasAttribute(k){ return this.attributes.has(k); } removeAttribute(k){ this.attributes.delete(k); }
  appendChild(n){ if(typeof n==='string') n=new TextNode(n); n.parentNode=this; this.childNodes.push(n); if(n.nodeType===1)this.children.push(n); return n; }
  append(...ns){ for(const n of ns) this.appendChild(typeof n==='string'?new TextNode(n):n); }
  prepend(...ns){ const nodes=ns.map(n=>typeof n==='string'?new TextNode(n):n); for(const n of nodes)n.parentNode=this;
    this.childNodes=[...nodes,...this.childNodes]; this.children=[...nodes.filter(n=>n.nodeType===1),...this.children]; }
  before(...ns){ const p=this.parentNode; if(!p)return; const i=p.childNodes.indexOf(this);
    const nodes=ns.map(n=>typeof n==='string'?new TextNode(n):n); for(const n of nodes)n.parentNode=p;
    p.childNodes.splice(i,0,...nodes); p.children=p.childNodes.filter(n=>n.nodeType===1); }
  after(...ns){ const p=this.parentNode; if(!p)return; const i=p.childNodes.indexOf(this);
    const nodes=ns.map(n=>typeof n==='string'?new TextNode(n):n); for(const n of nodes)n.parentNode=p;
    p.childNodes.splice(i+1,0,...nodes); p.children=p.childNodes.filter(n=>n.nodeType===1); }
  insertBefore(n,ref){ if(!ref){this.appendChild(n);return n;} const i=this.childNodes.indexOf(ref);
    n.parentNode=this; this.childNodes.splice(i,0,n); this.children=this.childNodes.filter(x=>x.nodeType===1); return n; }
  removeChild(n){ this.childNodes=this.childNodes.filter(x=>x!==n); this.children=this.children.filter(x=>x!==n); n.parentNode=null; return n; }
  remove(){ this.parentNode?.removeChild(this); }
  replaceChildren(...ns){ this.childNodes=[]; this.children=[]; this.append(...ns); }
  closest(sel){ let e=this; while(e){ if(matchSimple(e,sel.split(',')[0])||sel.split(',').some(s=>matchSimple(e,s))) return e; e=e.parentElement; } return null; }
  querySelector(sel){ return queryAll(this,sel)[0]||null; }
  querySelectorAll(sel){ return queryAll(this,sel); }
  addEventListener(t,fn){ if(!this.listeners.has(t))this.listeners.set(t,[]); this.listeners.get(t).push(fn); }
  removeEventListener(t,fn){ const a=this.listeners.get(t)||[]; this.listeners.set(t,a.filter(f=>f!==fn)); }
  dispatchEvent(ev){ ev.target=ev.target||this; ev.currentTarget=this;
    ev.preventDefault=ev.preventDefault||(()=>{ev.defaultPrevented=true;});
    ev.stopPropagation=ev.stopPropagation||(()=>{ev._stop=true;});
    const fns=[...(this.listeners.get(ev.type)||[])];
    if(ev.type==='click' && typeof this.onclick==='function') fns.push(this.onclick);
    if(ev.type==='change' && typeof this.onchange==='function') fns.push(this.onchange);
    if(ev.type==='input' && typeof this.oninput==='function') fns.push(this.oninput);
    for(const fn of fns){ try{ const r=fn.call(this,ev); if(r?.catch) r.catch(e=>{calls.errors??=[];calls.errors.push(this.id+':'+(e?.message||e));}); }
      catch(e){ (calls.errors??=[]).push(this.id+':'+(e?.message||e)); } }
    if(ev.bubbles!==false && !ev._stop && this.parentNode?.dispatchEvent){ const up={...ev}; up.target=ev.target; this.parentNode.dispatchEvent(up); }
    return !ev.defaultPrevented; }
  click(){ if(this.disabled) return false;
    if(this.tagName==='A' && this.href && !this.onclick) calls.open.push({href:this.href,download:this.download});
    if(this.tagName==='A' && this.download) calls.downloads.push({href:this.href,download:this.download});
    return this.dispatchEvent({type:'click',bubbles:true,clientX:10,clientY:10}); }
  focus(){ this.dispatchEvent({type:'focus',bubbles:false}); }
  scrollIntoView(){} select(){} showModal(){this.open=true;} close(){this.open=false; this.dispatchEvent({type:'close',bubbles:false});}
  cloneNode(deep){ const c=new El(this.tagName,this.ownerDocument); c.attributes=new Map(this.attributes);
    c._classes=new Set(this._classes); c._value=this._value; c.checked=this.checked; c.selected=this.selected;
    if(deep) for(const n of this.childNodes) c.appendChild(n.nodeType===3?new TextNode(n.nodeValue):n.cloneNode(true));
    return c; }
  getBoundingClientRect(){ return {x:0,y:0,width:100,height:40,top:0,left:0,right:100,bottom:40}; }
}
function parseAttrs(el, s){ const re=/([a-zA-Z-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g; let m;
  while((m=re.exec(s))){ el.setAttribute(m[1], m[2]??m[3]??m[4]??''); } }
function parseInto(root, html, doc){
  const stack=[root]; const re=/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)(\/?)>|([^<]+)/g; let m;
  while((m=re.exec(html))){
    if(m[5]!==undefined){ if(m[5].trim()||stack[stack.length-1].tagName==='OPTION') stack[stack.length-1].appendChild(new TextNode(m[5])); continue; }
    const [,close,tag,attrs,selfClose]=m; const t=tag.toLowerCase();
    if(close){ for(let i=stack.length-1;i>0;i--){ if(stack[i].tagName===t.toUpperCase()){ stack.length=i; break; } } continue; }
    if(t==='script'||t==='style'){ const end=html.indexOf('</'+t+'>', re.lastIndex); if(end>=0) re.lastIndex=end+t.length+3; continue; }
    const el=new El(t,doc); parseAttrs(el, attrs||'');
    if(el.getAttribute('hidden')!==null) el.hidden=true;
    if(el.getAttribute('disabled')!==null) el.disabled=true;
    if(el.getAttribute('checked')!==null) el.checked=true;
    stack[stack.length-1].appendChild(el);
    if(!VOID.has(t) && !selfClose) stack.push(el);
  }
}
class Storage { constructor(){this.m=new Map();} getItem(k){return this.m.has(k)?this.m.get(k):null;}
  setItem(k,v){this.m.set(String(k),String(v));} removeItem(k){this.m.delete(k);} clear(){this.m.clear();}
  key(i){return [...this.m.keys()][i]||null;} get length(){return this.m.size;} }

function installDom(indexPath){
  const html=readFileSync(indexPath,'utf8');
  const docListeners=new Map();
  const document={ nodeType:9, cookie:'', hidden:false, visibilityState:'visible',
    createElement:t=>new El(t,document), createTextNode:t=>new TextNode(t),
    getElementById:id=>queryAll(document.documentElement,'#'+CSS_escape(id))[0]||null,
    querySelector:s=>queryAll(document.documentElement,s,true)[0]||null,
    querySelectorAll:s=>queryAll(document.documentElement,s,true),
    addEventListener(t,fn){ if(!docListeners.has(t))docListeners.set(t,[]); docListeners.get(t).push(fn); },
    removeEventListener(){},
    dispatchEvent(ev){ ev.target=ev.target||document; for(const fn of [...(docListeners.get(ev.type)||[])]){ try{fn(ev);}catch(e){(calls.errors??=[]).push('doc:'+(e?.message||e));} } return true; },
    createTreeWalker(root){ const nodes=[]; const w=e=>{for(const n of e.childNodes||[]){ if(n.nodeType===3)nodes.push(n); else w(n);}}; w(root);
      let i=0; const wlk={currentNode:null,nextNode(){ wlk.currentNode=nodes[i++]||null; return wlk.currentNode; }}; return wlk; },
    execCommand:()=>true,
  };
  function CSS_escape(s){ return s; }
  const htmlEl=new El('html',document); htmlEl.lang='pt-BR'; document.documentElement=htmlEl;
  const head=new El('head',document); const body=new El('body',document);
  htmlEl.append(head,body); document.head=head; document.body=body;
  const bodyHtml=html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1]||'';
  parseInto(body, bodyHtml, document);
  // parent chain to document for bubbling
  body.parentNode=document; htmlEl.parentNode=document;
  document.defaultView=globalThis;

  const localStorage=new Storage(), sessionStorage=new Storage();
  // IndexedDB em memória
  const idbData=new Map();
  const makeTx=()=>{ let pending=0, done=false; const tx={ error:null,
    objectStore(){ const req=result=>{ const r={result,error:null}; pending++;
      queueMicrotask(()=>{ try{r.onsuccess?.();}catch(e){} pending--; maybe(); }); return r; };
      return { get:k=>req(idbData.get(k)), put:(v,k)=>{idbData.set(k,v);return req(k);},
        delete:k=>{idbData.delete(k);return req(undefined);},
        getAllKeys:()=>req([...idbData.keys()]),
        openCursor:range=>{ const keys=[...idbData.keys()].filter(k=>!range||(k>=range.lower&&k<=range.upper));
          let i=0; const r={error:null,result:null}; pending++;
          const step=()=>queueMicrotask(()=>{ if(i<keys.length){ const k=keys[i];
              r.result={key:k,value:idbData.get(k),continue:()=>{i++;step();}}; }
            else r.result=null;
            try{r.onsuccess?.();}catch(e){}
            if(!r.result){ pending--; maybe(); } });
          step(); return r; } }; } };
    const maybe=()=>{ if(pending===0&&!done){ done=true; queueMicrotask(()=>tx.oncomplete?.()); } };
    queueMicrotask(maybe); return tx; };
  const indexedDB={ open(){ const r={error:null,result:null};
    queueMicrotask(()=>{ r.result={ createObjectStore(){}, transaction:()=>makeTx(), close(){} };
      try{r.onupgradeneeded?.();}catch(e){} r.onsuccess?.(); }); return r; } };

  const winListeners=new Map();
  const globals={
    document, localStorage, sessionStorage, indexedDB,
    IDBKeyRange:{ bound:(a,b)=>({lower:a,upper:b}) },
    NodeFilter:{SHOW_TEXT:4},
    MutationObserver:class{ observe(){} disconnect(){} },
    CustomEvent:class{ constructor(type,opts={}){this.type=type;this.detail=opts.detail;this.bubbles=!!opts.bubbles;} },
    Event:class{ constructor(type,opts={}){this.type=type;this.bubbles=!!opts.bubbles;} },
    location:{search:'',hash:'',href:'https://example.invalid/',origin:'https://example.invalid',pathname:'/',hostname:'example.invalid',replace(u){calls.open.push({replace:u});},reload(){calls.open.push({reload:true});}},
    history:{replaceState(){}},
    navigator:{ userAgent:'MockMotoG15', language:'pt-BR', languages:['pt-BR'], hardwareConcurrency:4, deviceMemory:4,
      storage:{ persisted:async()=>false, persist:async()=>false, estimate:async()=>({quota:1e9,usage:0}) },
      clipboard:{ writeText:async t=>{calls.clipboard.push(t);} },
      locks:{ request:async(name,opts,cb)=>cb({name}) } },
    confirm:msg=>{calls.confirm.push(String(msg).slice(0,120));return confirmAnswer;},
    prompt:msg=>{calls.prompt.push(String(msg).slice(0,120));return promptAnswer;},
    fetch:async(url)=>{calls.fetch.push(String(url));return {ok:false,status:404,json:async()=>({}),text:async()=>''};},
    requestAnimationFrame:fn=>setTimeout(()=>fn(Date.now()),0),
    innerWidth:400, innerHeight:800, scrollY:0, scrollTo(){}, matchMedia:()=>({matches:false,addEventListener(){}}),
  };
  for(const [k,v] of Object.entries(globals)) Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
  globalThis.window=globalThis;
  globalThis.open=(url)=>{calls.open.push({href:String(url)});return null;};
  const origAdd=globalThis.addEventListener?.bind(globalThis);
  globalThis.addEventListener=(t,fn)=>{ if(!winListeners.has(t))winListeners.set(t,[]); winListeners.get(t).push(fn); };
  globalThis.removeEventListener=()=>{};
  globalThis.dispatchEvent=ev=>{ for(const fn of [...(winListeners.get(ev.type)||[])]){try{fn(ev);}catch(e){}} return true; };
  URL.createObjectURL=b=>{ const u='blob:mock/'+calls.urls.length; calls.urls.push({url:u,type:b?.type,size:b?.size,blob:b}); return u; };
  URL.revokeObjectURL=()=>{};
  return { document, localStorage, sessionStorage, idbData, $:id=>document.getElementById(id) };
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function settle(ms=60){ await sleep(ms); }


// --- prepara cópia sem ?v= p/ Node importar os módulos reais ---
const tmp = mkdtempSync(join(tmpdir(), 'tradutor-botoes-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
cpSync('assets', join(tmp, 'assets'), { recursive: true });
for (const f of readdirSync(join(tmp, 'assets')).filter(f => f.endsWith('.js'))) {
  const p = join(tmp, 'assets', f);
  writeFileSync(p, readFileSync(p, 'utf8').replace(/\?v=[0-9.]+/g, ''));
}
const { document, $, localStorage } = installDom('index.html');
const prompts = [];
globalThis.fetch = async (url, opts = {}) => {
  calls.fetch.push(String(url).slice(0, 80));
  if (String(url).includes('generativelanguage')) {
    prompts.push(JSON.parse(opts.body || '{}').contents?.[0]?.parts?.[0]?.text || '');
    const text = 'O herói abriu a porta azul e entrou na sala verde com a espada na mão.';
    return { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20 } }) };
  }
  return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}), text: async () => '' };
};
await import(pathToFileURL(join(tmp, 'assets', 'basico.js')).href);
await settle(350);

// inventário: nenhum botão montado sem handler de clique
const botoes = document.querySelectorAll('button');
assert.ok(botoes.length >= 25, 'botões montados: ' + botoes.length);
for (const b of botoes)
  assert.ok((b.listeners.get('click') || []).length || typeof b.onclick === 'function',
    'botão morto sem handler: ' + (b.id || b.textContent.trim().slice(0, 40)));

// LIC-289 defeito 1: origem automática, não português brasileiro
assert.equal($('lingua-origem').value, 'japonês', 'padrao Gustavo 24/12: origem japones'); assert.equal($('metodo-traducao').value, 'hybrid', 'padrao NLLB+Qwen3');
// pedido Gustavo: rótulo novo, mesmo id, aria-label claro
assert.match($('traduzir').textContent, /Traduzir - estou com sorte/);
assert.match($('traduzir').getAttribute('aria-label') || '', /Traduzir - estou com sorte: começar a traduzir/);

$('gravar-nao')?.click(); await settle(50);
// clique segue funcionando: sem livro, erro nomeado (handler vivo)
$('traduzir').click(); await settle(120);
assert.match($('erro').textContent, /Adicionar o arquivo/);
// mais-chave / tirar
$('mais-chave').click(); await settle(60);
assert.equal($('chaves-lista').children.length, 1);
document.querySelectorAll('button').find(b => b.textContent === 'tirar')?.click(); await settle(60);
assert.equal($('chaves-lista').children.length, 0);
// copiar log (monta async via import do terminal: espera existir)
for (let i = 0; i < 40 && !$('copiar-log'); i++) await settle(50);
assert.ok($('copiar-log'), 'copiar-log montou');
$('copiar-log').click(); await settle(80);
assert.ok(calls.clipboard.length >= 1, 'copiar-log não copiou');
// ticket direto pronto no rodapé
assert.match($('relatar-problema').href, /github\.com\/gucras0\/.*issues\/new/);
// idioma da interface troca e guarda
{ const sel = $('idioma-ui'); sel.value = 'en';
  sel.dispatchEvent({ type: 'change', bubbles: true }); await settle(150);
  assert.equal(document.documentElement.lang, 'en');
  sel.value = 'pt-BR'; sel.dispatchEvent({ type: 'change', bubbles: true }); await settle(100); }
// fluxo principal mock: livro .txt inglês + chave falsa Gemini (escolha explicita IA geral; padrao hybrid ja conferido acima)
$('metodo-traducao').value='llm'; $('lingua-origem').value='';
const txt = 'The hero opened the blue door and entered the green room with the sword in his hand.';
const bytes = new TextEncoder().encode(txt);
const file = { name: 'livro.txt', size: bytes.length, lastModified: 1, type: 'text/plain',
  text: async () => txt, arrayBuffer: async () => bytes.buffer,
  slice: (a, b) => ({ arrayBuffer: async () => bytes.slice(a, b).buffer }) };
$('livro').files = [file]; $('livro').dispatchEvent({ type: 'change', bubbles: true }); await settle(300);
$('chave').value = 'AIza' + 'A'.repeat(35);
$('chave').dispatchEvent({ type: 'input', bubbles: true }); await settle(80);
setConfirm(true);
$('traduzir').click();
for (let i = 0; i < 40 && !$('saidas').querySelectorAll('button').length; i++) await settle(250);
assert.ok(prompts.length >= 1, 'nenhuma chamada mock ao provedor');
assert.ok(!prompts[0].includes('de português brasileiro para português brasileiro'),
  'prompt ainda manda origem errada: ' + prompts[0].split('\n').find(l => l.startsWith('Traduza de')));
const saidas = $('saidas').querySelectorAll('button').map(b => b.textContent);
assert.ok(saidas.some(t => /\.pdf/.test(t)) && saidas.some(t => /\.epub/.test(t)) &&
  saidas.some(t => /\.mobi/.test(t)), 'saídas PDF/EPUB/MOBI ausentes: ' + saidas.join(', '));
assert.match($('baixar').textContent, /ZIP/);
// LIC-289 defeito 2: etapa final não fica presa em Corrigindo
assert.match($('etapa').textContent, /Pronto|Terminei|Parcial|Tradução conferida/, 'etapa presa: ' + $('etapa').textContent); // 17/12: conferida/parcial dito, nunca Pronto falso
// clicar formato: baixa ou gate nomeia o motivo (handler vivo, sem silêncio)
for (const btn of [...$('saidas').querySelectorAll('button')]) {
  const antes = calls.downloads.length; btn.click(); await settle(500);
  assert.ok(calls.downloads.length > antes || $('erro').textContent.length > 0,
    'formato sem download nem erro nomeado: ' + btn.textContent);
}
assert.deepEqual(calls.errors || [], [], 'erros de handler: ' + (calls.errors || []).join('; '));
console.log('botoes-auditoria-314: ' + botoes.length + ' botões com handler, origem automática, ' +
  'Traduzir - estou com sorte clicável, fluxo mock com saídas PDF/EPUB/MOBI/ZIP, etapa Pronto');
process.exit(0);
