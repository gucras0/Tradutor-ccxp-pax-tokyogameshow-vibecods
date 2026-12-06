import { parseGlossary, makeParts as makeApiParts, buildPrompt, qaTranslation, extractPdfPages, installPostMessageApi, fullAudit, uniformizeProject, automateProject, AI_PROVIDERS, translateWithProvider, automateTranslation, provenanceReport, alignmentRecord, exportProject, importProject, exportMarkdown, exportReport } from './api.js';
installPostMessageApi();

const $ = id => document.getElementById(id);
const state = JSON.parse(localStorage.getItem('tradutor-livros-rpg') || '{"pages":[],"parts":[],"glossary":[],"activePart":0,"pdfName":""}');
let pdfFile = null;

function save(){ localStorage.setItem('tradutor-livros-rpg', JSON.stringify(state)); }
function download(name, text, type='text/markdown;charset=utf-8'){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));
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
$('exportMdBtn').onclick=()=>download('livro-traduzido.md', exportMarkdown(state));
$('exportReportBtn').onclick=()=>download('relatorio-traducao.md', exportReport(state));

function providerOptions(){
  return { provider:$('aiProvider').value, apiKey:$('aiKey').value.trim(), model:$('aiModel').value.trim(), endpoint:$('aiEndpoint').value.trim() };
}
function rememberKey(){
  if($('rememberKey').checked && $('aiKey').value) sessionStorage.setItem('tradutor-ai-key', $('aiKey').value);
  else sessionStorage.removeItem('tradutor-ai-key');
}
$('aiProvider').addEventListener('change',()=>{ const config=AI_PROVIDERS[$('aiProvider').value]; $('aiModel').value=config?.defaultModel||''; $('aiEndpoint').value=config?.endpoint||''; $('aiStatus').textContent=config?.api?`${config.name}: login no chat ou automação com chave de API.`:`${config?.name||'IA'}: modo login + copiar/colar.`; });
$('openAiBtn').onclick=()=>{ const config=AI_PROVIDERS[$('aiProvider').value]; if(config?.chatUrl) window.open(config.chatUrl,'_blank','noopener'); };
$('copyOpenAiBtn').onclick=async()=>{ await navigator.clipboard.writeText($('promptText').value); const config=AI_PROVIDERS[$('aiProvider').value]; $('aiStatus').textContent='Prompt copiado. Faça login na IA, cole, envie e depois cole a resposta aqui.'; if(config?.chatUrl) window.open(config.chatUrl,'_blank','noopener'); };
$('translatePartBtn').onclick=async()=>{ const part=state.parts[state.activePart]; if(!part)return; rememberKey(); $('aiStatus').textContent='Traduzindo esta parte com a IA escolhida...'; try{ const translation=await translateWithProvider({...providerOptions(),prompt:$('promptText').value}); part.translation=translation; part.report=qa(part); part.status=part.report.startsWith('Conferência básica aprovada')?'conferida':'com problema'; save(); render(); $('aiStatus').textContent='Parte traduzida e conferida.'; }catch(error){ $('aiStatus').textContent=`Não deu pela API: ${error.message} Use login + copiar/colar.`; } };
$('translateAllBtn').onclick=async()=>{ rememberKey(); $('aiStatus').textContent='Automação de tradução iniciada...'; try{ const result=await automateTranslation(state,{...providerOptions(),onProgress:({part,total,status})=>{$('aiStatus').textContent=`Parte ${part}/${total}: ${status}. A cabra segue dançando.`;}}); save(); render(); $('auditReport').textContent=`Tradução automática terminada. Problemas finais: ${result.automation.auditAfter.issues.length}.`; download('pacote-automatico-tradutor.md', result.automation.packageText); $('aiStatus').textContent='Todas as partes processadas, auditadas, uniformizadas e empacotadas.'; }catch(error){ save(); render(); $('aiStatus').textContent=`Automação parou: ${error.message} O progresso foi salvo; dá para continuar ou usar login + copiar/colar.`; } };
const savedKey=sessionStorage.getItem('tradutor-ai-key'); if(savedKey){ $('aiKey').value=savedKey; $('rememberKey').checked=true; }
$('auditBtn').onclick=()=>{ const audit=fullAudit(state); $('auditReport').textContent=[audit.ok?'Auditoria aprovada.':'Auditoria encontrou problemas:', '', 'Diagnóstico:', JSON.stringify(audit.diagnosis,null,2), '', 'Problemas:', ...(audit.issues.length?audit.issues:['Nenhum.'])].join('\n'); };
$('uniformizeBtn').onclick=()=>{ const result=uniformizeProject(state); save(); render(); $('auditReport').textContent=`Uniformização feita: ${result.substitutions} substituição(ões).\nVariantes rejeitadas restantes: ${result.remaining.length}.\nRecomendações aplicadas: ${result.recommendations.length}.`; };
$('automateBtn').onclick=()=>{ const result=automateProject(state); save(); render(); $('auditReport').textContent=['Automação completa executada.',`Problemas antes: ${result.auditBefore.issues.length}`,`Substituições: ${result.uniformized.substitutions}`,`Problemas depois: ${result.auditAfter.issues.length}`,result.auditAfter.ok?'Auditoria final aprovada.':'Ainda há problemas para revisar.'].join('\n'); download('pacote-automatico-tradutor.md', result.packageText); };
$('provenanceBtn').onclick=()=>download('procedencia-e-recomendacoes.md', provenanceReport(state));
$('alignmentBtn').onclick=()=>download('registro-de-alinhamento.md', alignmentRecord(state));
$('exportProjectBtn').onclick=()=>download('projeto-tradutor.json', exportProject(state), 'application/json;charset=utf-8');
$('projectFile').addEventListener('change',async e=>{ const f=e.target.files[0]; if(!f)return; const project=importProject(await f.text()); Object.assign(state, project); save(); render(); $('auditReport').textContent='Projeto importado e pronto para retomar.'; });
$('clearBtn').onclick=()=>{localStorage.removeItem('tradutor-livros-rpg'); location.reload();};
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
