import { parseGlossary, makeParts as makeApiParts, buildPrompt, qaTranslation, extractPdfPages, installPostMessageApi } from './api.js';
installPostMessageApi();

const $ = id => document.getElementById(id);
const state = JSON.parse(localStorage.getItem('tradutor-livros-rpg') || '{"pages":[],"parts":[],"glossary":[],"activePart":0,"pdfName":""}');
let pdfFile = null;

function save(){ localStorage.setItem('tradutor-livros-rpg', JSON.stringify(state)); }
function download(name, text){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));
  a.download=name; a.click(); URL.revokeObjectURL(a.href);
}
function makeParts(){
  const per=Math.max(1, Number($('pagesPerPart').value)||5);
  state.parts=makeApiParts(state.pages, per);
  state.activePart=0;
}
function promptFor(part){ return buildPrompt(part, state.glossary); }
function qa(part){ return qaTranslation(part, state.glossary).report; }
function render(){
  $('pdfStatus').textContent = state.pdfName ? `${state.pdfName}: ${state.pages.length} página(s) extraída(s).` : 'Nenhum PDF escolhido.';
  $('glossaryStatus').textContent = state.glossary.length ? `${state.glossary.length} termo(s) no glossário.` : 'Nenhum glossário carregado.';
  const box=$('parts'); box.innerHTML='';
  if(!state.parts.length) box.innerHTML='<p class="status">Extraia um PDF para criar as partes.</p>';
  state.parts.forEach((part,i)=>{
    const b=document.createElement('button'); b.className='part'+(i===state.activePart?' active':'');
    b.textContent=`Parte ${i+1} · páginas ${part.start}–${part.end} · ${part.status}`;
    b.onclick=()=>{state.activePart=i; save(); render();}; box.appendChild(b);
  });
  const part=state.parts[state.activePart];
  $('copyPromptBtn').disabled=!part; $('saveTranslationBtn').disabled=!part;
  $('exportMdBtn').disabled=!state.parts.some(p=>p.translation); $('exportReportBtn').disabled=!state.parts.length;
  if(part){ $('promptText').value=promptFor(part); $('translationText').value=part.translation||''; $('qaReport').textContent=part.report||'Sem conferência ainda.'; }
}
$('pdfFile').addEventListener('change',e=>{pdfFile=e.target.files[0]; $('extractBtn').disabled=!pdfFile; $('pdfStatus').textContent=pdfFile?`${pdfFile.name} escolhido.`:'Nenhum PDF escolhido.';});
$('extractBtn').onclick=async()=>{
  if(!pdfFile) return;
  $('pdfStatus').textContent='Extraindo no navegador...';
  state.pages=await extractPdfPages(pdfFile); state.pdfName=pdfFile.name;
  const empty=state.pages.filter(t=>t.length<20).length;
  makeParts(); save(); render();
  if(empty) $('pdfStatus').textContent += ` Aviso: ${empty} página(s) com pouco texto; pode ser arte ou PDF escaneado/OCR.`;
};
$('glossaryFile').addEventListener('change',async e=>{const f=e.target.files[0]; if(f) $('glossaryText').value=await f.text();});
$('loadGlossaryBtn').onclick=()=>{state.glossary=parseGlossary($('glossaryText').value); save(); render();};
$('copyPromptBtn').onclick=async()=>{await navigator.clipboard.writeText($('promptText').value); const p=state.parts[state.activePart]; if(p){p.status='prompt copiado'; save(); render();}};
$('saveTranslationBtn').onclick=()=>{const p=state.parts[state.activePart]; if(!p)return; p.translation=$('translationText').value; p.report=qa(p); p.status=p.report.startsWith('Conferência básica aprovada')?'conferida':'com problema'; save(); render();};
$('exportMdBtn').onclick=()=>download('livro-traduzido.md', state.parts.map(p=>p.translation).join('\n\n'));
$('exportReportBtn').onclick=()=>download('relatorio-traducao.md', `# Relatório de tradução\n\nPDF: ${state.pdfName}\nPáginas: ${state.pages.length}\nTermos no glossário: ${state.glossary.length}\n\n`+state.parts.map((p,i)=>`## Parte ${i+1} · páginas ${p.start}–${p.end}\nStatus: ${p.status}\n\n${p.report||'Sem conferência.'}`).join('\n\n'));
$('clearBtn').onclick=()=>{localStorage.removeItem('tradutor-livros-rpg'); location.reload();};
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
