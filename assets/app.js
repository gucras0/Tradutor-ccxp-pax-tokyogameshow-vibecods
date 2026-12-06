import * as pdfjsLib from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs';
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs';

const $ = id => document.getElementById(id);
const state = JSON.parse(localStorage.getItem('tradutor-livros-rpg') || '{"pages":[],"parts":[],"glossary":[],"activePart":0,"pdfName":""}');
let pdfFile = null;

function save(){ localStorage.setItem('tradutor-livros-rpg', JSON.stringify(state)); }
function download(name, text){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));
  a.download=name; a.click(); URL.revokeObjectURL(a.href);
}
function parseGlossary(text){
  return text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).filter(l=>!/^termo original/i.test(l)).map(line=>{
    const cols=line.replace(/^\||\|$/g,'').split(/[,|]/).map(c=>c.trim());
    return {original:cols[0]||'', translation:cols[1]||'', forbidden:(cols[2]||'').split(';').map(s=>s.trim()).filter(Boolean), source:cols[3]||''};
  }).filter(g=>g.original && g.translation);
}
function makeParts(){
  const per=Math.max(1, Number($('pagesPerPart').value)||5);
  state.parts=[];
  for(let i=0;i<state.pages.length;i+=per){
    const slice=state.pages.slice(i,i+per);
    state.parts.push({start:i+1,end:i+slice.length,source:slice.map((t,j)=>`<!-- página ${i+j+1} -->\n${t}`).join('\n\n'),translation:'',status:'pendente',report:''});
  }
  state.activePart=0;
}
function promptFor(part){
  const glossary=state.glossary.map(g=>`- ${g.original} = ${g.translation}${g.forbidden.length?` (proibido: ${g.forbidden.join(', ')})`:''}${g.source?` [fonte: ${g.source}]`:''}`).join('\n') || '- Nenhum glossário carregado.';
  return `Traduza o trecho abaixo para português brasileiro, sem resumir e sem inventar termos.\n\nRegras:\n- Fontes oficiais e glossário mandam na terminologia.\n- Mantenha os marcadores <!-- página N --> exatamente onde estão.\n- Preserve títulos, listas, tabelas e dados como d4 e 2d6+2.\n- Responda só com a tradução em Markdown.\n\nGlossário:\n${glossary}\n\nTrecho:\n${part.source}`;
}
function qa(part){
  const issues=[];
  for(let p=part.start;p<=part.end;p++) if(!part.translation.includes(`<!-- página ${p} -->`)) issues.push(`Falta marcador da página ${p}.`);
  const lower=part.translation.toLowerCase(), source=part.source.toLowerCase();
  for(const g of state.glossary){
    for(const bad of g.forbidden) if(lower.includes(bad.toLowerCase())) issues.push(`Termo proibido encontrado: ${bad} (use ${g.translation}).`);
    if(source.includes(g.original.toLowerCase()) && !lower.includes(g.translation.toLowerCase())) issues.push(`Termo obrigatório não usado: ${g.original} = ${g.translation}.`);
  }
  if(part.translation.trim().length < Math.max(80, part.source.length*0.25)) issues.push('Tradução vazia ou curta demais para o trecho.');
  return issues.length ? issues.join('\n') : 'Conferência básica aprovada: marcadores e termos verificados.';
}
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
  const pdf=await pdfjsLib.getDocument({data:await pdfFile.arrayBuffer()}).promise;
  state.pages=[]; state.pdfName=pdfFile.name;
  for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n), tc=await page.getTextContent();
    state.pages.push(tc.items.map(item=>item.str).join(' ').replace(/\s+/g,' ').trim());
  }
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
