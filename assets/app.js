import { parseGlossary, makeParts as makeApiParts, buildPrompt, qaTranslation, extractPdfPages, extractPdfDocument, generateGlossaryWithProvider, makeBook, exportMarkdownZip, exportPdfBook, researchOnlineSources, installPostMessageApi, fullAudit, uniformizeProject, automateProject, AI_PROVIDERS, translateWithProvider, automateTranslation, provenanceReport, alignmentRecord, exportProject, importProject, exportMarkdown, exportReport } from './api.js';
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
  $('exportMdBtn').disabled=!state.parts.some(p=>p.translation); $('exportZipBtn').disabled=!state.parts.some(p=>p.translation); $('exportPdfBtn').disabled=!state.parts.some(p=>p.translation); $('exportReportBtn').disabled=!state.parts.length;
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

function providerOptions(){ const targetLanguage=document.getElementById('targetLanguage')?.value || 'português brasileiro'; const sourceLanguage=document.getElementById('sourceLanguage')?.value || 'detectar automaticamente';
  return {targetLanguage, sourceLanguage,  provider:$('aiProvider').value, apiKey:$('aiKey').value.trim(), model:$('aiModel').value.trim(), endpoint:$('aiEndpoint').value.trim() };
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


function setRitualProgress(percent, label){
  const value=Math.max(0,Math.min(100,Math.round(percent)));
  $('ritualFill').style.width=`${value}%`;
  $('ritualPercent').textContent=`${value}%`;
  $('ritualLabel').textContent=label;
  const vnText=document.getElementById('vnText'); if(vnText && typeof vnIndex!=='undefined' && vnIndex===5) vnText.textContent=`Estou trabalhando: ${label}. ${value}% do ritual. Vou contando cada etapa aqui.`;
  document.querySelectorAll('.ritual-steps span').forEach((step,index)=>{
    step.classList.toggle('active', value >= [0,15,30,55,85,100][index]);
  });
}
function downloadBytes(name, bytes, type='application/pdf'){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([bytes],{type}));
  a.download=name; a.click(); URL.revokeObjectURL(a.href);
}
$('makeBookBtn').onclick=async()=>{
  const original=$('simpleOriginalPdf').files[0];
  const official=$('simpleOfficialPdf').files[0];
  const glossaryFile=$('simpleGlossaryFile').files[0];
  if(!original){ $('simpleStatus').textContent='Coloque o PDF original primeiro.'; return; }
  rememberKey();
  try{
    setRitualProgress(5,'Estou com sorte: pesquisando online e lendo o PDF'); $('simpleStatus').textContent='Modo Estou com sorte: pesquisando informações online e lendo o PDF original...'; const onlineSources=await researchOnlineSources(original.name.replace(/\.pdf$/i,'').replace(/[_-]+/g,' ')).catch(()=>[]); $('onlineSources').innerHTML=onlineSources.length?'<strong>Fontes pesquisadas online:</strong><br>'+onlineSources.map(s=>`<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title)}</a>`).join('<br>'):'Nenhuma fonte online aberta encontrada; sigo com os PDFs e o glossário.';
    const doc=await extractPdfDocument(original);
    state.pages=doc.pages; state.pageSizes=doc.pageSizes; state.pdfName=original.name;
    if(glossaryFile){
      state.glossary=parseGlossary(await glossaryFile.text());
      setRitualProgress(30,'Glossário recebido'); $('simpleStatus').textContent=`Glossário carregado: ${state.glossary.length} termo(s).`;
    } else if(official){
      setRitualProgress(18,'Fonte oficial: montando o glossário'); $('simpleStatus').textContent='Etapa 2: lendo o PDF oficial traduzido e montando o glossário...';
      const officialDoc=await extractPdfDocument(official);
      state.glossary=await generateGlossaryWithProvider({...providerOptions(),onlineSources,originalText:state.pages.join('\n'),officialText:officialDoc.pages.join('\n')});
      setRitualProgress(30,'Glossário consagrado pela fonte oficial'); $('simpleStatus').textContent=`Glossário montado da fonte oficial: ${state.glossary.length} termo(s).`;
    }
    const trainingFiles=[...($('simpleTrainingFiles')?.files||[])];
    for(const file of trainingFiles){
      let text='';
      if(file.type==='application/pdf' || file.name.toLowerCase().endsWith('.pdf')){ const doc=await extractPdfDocument(file); text=doc.pages.join('\n'); }
      else text=await file.text();
      const terms=parseGlossary(text);
      if(terms.length) state.glossary=[...(state.glossary||[]),...terms];
      onlineSources.push({title:`Arquivo de treinamento da IA de tradução: ${file.name}`,url:'#',snippet:text.slice(0,1200),sourceType:'glossario',rank:2});
    }
    makeParts(); save(); render();
    setRitualProgress(35,'Tradução em andamento'); $('simpleStatus').textContent='Etapa 3: traduzindo o livro inteiro com a IA escolhida...';
    const result=await makeBook(state,{...providerOptions(),onProgress:({part,total,status})=>{setRitualProgress(35 + (part/total)*50,`Tradução: parte ${part} de ${total}`); $('simpleStatus').textContent=`Traduzindo parte ${part}/${total}: ${status}.`;}});
    save(); render();
    downloadBytes('livro-traduzido.pdf', result.pdfBytes);
    download('pacote-automatico-tradutor.md', result.automation.packageText);
    setRitualProgress(100,'Fechamento do ritual: livro pronto'); $('simpleStatus').textContent=`Pronto: livro em PDF gerado. Problemas finais na auditoria: ${result.automation.auditAfter.issues.length}.`;
  }catch(error){
    save(); render();
    $('simpleStatus').textContent=`Parou aqui: ${error.message} Se foi falta de chave/API, faça login na IA e use copiar/colar nas etapas abaixo; o progresso ficou salvo.`;
  }
};
$('auditBtn').onclick=()=>{ const audit=fullAudit(state); $('auditReport').textContent=[audit.ok?'Auditoria aprovada.':'Auditoria encontrou problemas:', '', 'Diagnóstico:', JSON.stringify(audit.diagnosis,null,2), '', 'Problemas:', ...(audit.issues.length?audit.issues:['Nenhum.'])].join('\n'); };
$('uniformizeBtn').onclick=()=>{ const result=uniformizeProject(state); save(); render(); $('auditReport').textContent=`Uniformização feita: ${result.substitutions} substituição(ões).\nVariantes rejeitadas restantes: ${result.remaining.length}.\nRecomendações aplicadas: ${result.recommendations.length}.`; };
$('automateBtn').onclick=()=>{ const result=automateProject(state); save(); render(); $('auditReport').textContent=['Automação completa executada.',`Problemas antes: ${result.auditBefore.issues.length}`,`Substituições: ${result.uniformized.substitutions}`,`Problemas depois: ${result.auditAfter.issues.length}`,result.auditAfter.ok?'Auditoria final aprovada.':'Ainda há problemas para revisar.'].join('\n'); download('pacote-automatico-tradutor.md', result.packageText); };
$('provenanceBtn').onclick=()=>download('procedencia-e-recomendacoes.md', provenanceReport(state));
$('alignmentBtn').onclick=()=>download('registro-de-alinhamento.md', alignmentRecord(state));
$('exportZipBtn').onclick=()=>{ const result=exportMarkdownZip(state); downloadBytes('livro-inteiro-markdown.zip', result.zipBytes, 'application/zip'); $('auditReport').textContent=`ZIP gerado com livro inteiro e ${result.chapters.length} capítulo(s)/parte(s) em Markdown.`; };
$('exportProjectBtn').onclick=()=>download('projeto-tradutor.json', exportProject(state), 'application/json;charset=utf-8');
$('projectFile').addEventListener('change',async e=>{ const f=e.target.files[0]; if(!f)return; const project=importProject(await f.text()); Object.assign(state, project); save(); render(); $('auditReport').textContent='Projeto importado e pronto para retomar.'; });

$('exportPdfBtn').onclick=async()=>{ const bytes=await exportPdfBook(state); downloadBytes('livro-traduzido.pdf', bytes); };
$('clearBtn').onclick=()=>{localStorage.removeItem('tradutor-livros-rpg'); location.reload();};
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
render();

function showUploadedFileNames(){
  document.querySelectorAll('input[type="file"]').forEach(input=>{
    let label=document.querySelector(`[data-file-name-for="${input.id}"]`);
    if(!label){ label=document.createElement('span'); label.className='uploaded-file-name'; label.dataset.fileNameFor=input.id; input.insertAdjacentElement('afterend',label); }
    const referenceIds=new Set(['simpleOriginalPdf','simpleOfficialPdf','simpleGlossaryFile','simpleTrainingFiles','pdfFile','glossaryFile']);
    const update=()=>{ label.textContent=input.files?.length ? ` ✓ ${[...input.files].map(f=>f.name).join(', ')}${referenceIds.has(input.id)?' — arquivo de referência':''}` : (referenceIds.has(input.id)?' arquivo de referência':''); label.classList.toggle('reference-file-badge',referenceIds.has(input.id)); };
    input.addEventListener('change',update); update();
  });
}
showUploadedFileNames();

function moveLoginToTop(){
  const slot=document.getElementById('loginSlot');
  if(!slot) return;
  const ids=['aiProvider','openAiBtn','copyOpenAiBtn','aiModel','aiKey','aiEndpoint','rememberKey','translatePartBtn','translateAllBtn','aiStatus'];
  ids.forEach(id=>{ const el=document.getElementById(id); if(el){ const wrap=el.closest('label')||el; slot.appendChild(wrap); } });
}
moveLoginToTop();


function vnLabel(id){ return document.getElementById(id)?.closest('label'); }
let vnControlGroups=[];
function setupSingleScreenVN(){
  document.body.classList.add('vn-single');
  const vn=document.querySelector('.visual-novel'); if(!vn) return;
  const logo=document.querySelector('.band-logo'); if(logo) vn.querySelector('.vn-stage')?.prepend(logo);
  const storage=document.createElement('div'); storage.id='vnControlStorage'; storage.hidden=true; document.body.appendChild(storage);
  vnControlGroups=[
    [],
    [document.getElementById('loginSlot')],
    [vnLabel('simpleOriginalPdf'),vnLabel('simpleOfficialPdf'),vnLabel('simpleGlossaryFile')],
    [vnLabel('sourceLanguage'),vnLabel('targetLanguage')],
    [vnLabel('simpleTrainingFiles')],
    [document.getElementById('makeBookBtn'),document.querySelector('.ritual-progress'),document.getElementById('simpleStatus'),document.getElementById('onlineSources')]
  ].map(group=>group.filter(Boolean));
}
setupSingleScreenVN();

const visualNovelLines=[
 ['Homem Cabra','Eu sou Rubik\'s Cube Human Rights. Eu tenho uma banda de jazz e vim ajudar você com seu problema de tradução de livro de RPG — aquilo que você usa para louvar-me. Quer que eu guie você página por página?'],
 ['Homem Cabra','Primeiro: qual IA você trouxe? Escolha a IA e faça login nela. Exemplo: Gemini, Claude ou ChatGPT. Se quiser que eu faça tudo sozinho, cole a chave de API; sem chave, usamos copiar e colar.'],
 ['Homem Cabra','Agora me mostre o livro. Toque em “PDF original” e escolha o arquivo; o nome aparece do lado do clique. PDF oficial e glossário são opcionais, mas viram arquivos de referência.'],
 ['Homem Cabra','De que língua para qual língua? Exemplo: inglês para português brasileiro. Pode escrever qualquer língua do planeta, até guarani ou yanomami.'],
 ['Homem Cabra','Você tem arquivos para treinar a IA de tradução? Pode escolher vários de uma vez: PDF oficial, glossário e textos de referência. Fóruns online são pista; arquivo de referência vence. Se não tiver, avance.'],
 ['Homem Cabra','Posso começar? Vou pesquisar glossários em fóruns e fontes abertas, ler o PDF, montar o glossário, traduzir por partes, auditar, uniformizar, diagramar e baixar o livro. Aperte “Estou com sorte”.']
];
let vnIndex=0;
function renderVisualNovel(){
  const name=document.getElementById('vnName'); const text=document.getElementById('vnText'); if(!name||!text)return;
  name.textContent=visualNovelLines[vnIndex][0]; startVnTypewriter(visualNovelLines[vnIndex][1]);
  const vn=document.querySelector('.visual-novel'); vn?.classList.toggle('speaking-man',name.textContent.includes('Homem')); vn?.classList.toggle('speaking-woman',name.textContent.includes('Mulher'));
  const controls=document.getElementById('vnControls'); const storage=document.getElementById('vnControlStorage');
  if(controls&&storage){ vnControlGroups.flat().forEach(el=>storage.appendChild(el)); (vnControlGroups[vnIndex]||[]).forEach(el=>controls.appendChild(el)); }
  const choices=document.querySelector('.vn-choices'); if(choices) choices.style.display=vnIndex===0?'grid':'none';
  const chat=document.getElementById('vnChatInput'); if(chat) chat.placeholder=['Responda: sim, quero traduzir','Qual IA você trouxe?','Já escolheu o PDF?','Para qual língua?','Tem arquivo de treinamento?','Diga: traduz meu livro'][vnIndex];
  const next=document.getElementById('vnNextBtn'); if(next) next.textContent=vnIndex===5?'Começar tradução':'Próxima página';
}
document.getElementById('vnNextBtn')?.addEventListener('click',()=>{
  if(vnIndex===2 && !document.getElementById('simpleOriginalPdf')?.files?.length){ document.getElementById('vnText').textContent='Ainda falta o livro. Toque em “PDF original”, escolha o arquivo e depois aperte Próxima página.'; return; }
  if(vnIndex===5){ document.getElementById('makeBookBtn')?.click(); return; }
  vnIndex=Math.min(vnIndex+1,visualNovelLines.length-1); renderVisualNovel();
});
renderVisualNovel();
const pageTranslations={
 'português brasileiro':{title:'Tradutor de Livros RPG',lucky:'Estou com sorte',login:'Primeiro faça login na IA.'},
 'inglês':{title:'RPG Book Translator',lucky:'I’m Feeling Lucky',login:'First, log in to the AI.'},
 'japonês':{title:'RPGブック翻訳者',lucky:'運試し',login:'まずAIにログインしてください。'},
 'espanhol':{title:'Traductor de libros de rol',lucky:'Voy a tener suerte',login:'Primero inicia sesión en la IA.'},
 'italiano':{title:'Traduttore di libri di ruolo',lucky:'Mi sento fortunato',login:'Prima accedi all’IA.'},
 'alemão':{title:'RPG-Buchübersetzer',lucky:'Auf gut Glück',login:'Melde dich zuerst bei der KI an.'},
 'árabe':{title:'مترجم كتب ألعاب تقمص الأدوار',lucky:'أشعر بالحظ',login:'سجّل الدخول إلى الذكاء الاصطناعي أولاً.'},
 'chinês simplificado':{title:'RPG书籍翻译器',lucky:'手气不错',login:'请先登录AI。'},
 'coreano':{title:'RPG 책 번역기',lucky:'운이 좋아요',login:'먼저 AI에 로그인하세요.'},
 'francês':{title:'Traducteur de livres de jeu de rôle',lucky:'J’ai de la chance',login:'Connectez-vous d’abord à l’IA.'},
 'russo':{title:'Переводчик книг RPG',lucky:'Мне повезёт',login:'Сначала войдите в ИИ.'},
 'hindi':{title:'RPG पुस्तक अनुवादक',lucky:'मैं भाग्यशाली हूँ',login:'पहले AI में लॉग इन करें।'},
 'chinês tradicional de Taiwan':{title:'RPG 書籍翻譯器',lucky:'手氣不錯',login:'請先登入 AI。'},'guarani':{title:'Aranduka RPG ñe’ẽasa',lucky:'Che raperã',login:'Ñepyrũrã eike AI-pe.'}
};
function translatePageLanguage(){
 const lang=document.getElementById('targetLanguage')?.value?.trim().toLowerCase();
 const t=pageTranslations[lang]; if(!t)return;
 document.title=t.title; const h1=document.querySelector('h1'); if(h1)h1.textContent=t.title;
 const btn=document.getElementById('makeBookBtn'); if(btn)btn.textContent=t.lucky;
 const login=document.querySelector('.login-top p strong'); if(login)login.textContent=t.login;
}
document.getElementById('targetLanguage')?.addEventListener('change',translatePageLanguage);

document.querySelectorAll('.flag-btn').forEach(btn=>btn.addEventListener('click',()=>{
 const lang=btn.dataset.language; const target=document.getElementById('targetLanguage'); if(target){target.value=lang; target.dispatchEvent(new Event('change'));}
 document.getElementById('flagScreen')?.remove();
}));

async function vnChat(){
 const input=document.getElementById('vnChatInput'); const textEl=document.getElementById('vnText'); const nameEl=document.getElementById('vnName');
 const msg=input?.value?.trim(); if(!msg||!textEl)return;
 const low=msg.toLowerCase(); nameEl.textContent=visualNovelLines[vnIndex][0];
 const provider=[...document.getElementById('aiProvider').options].find(o=>low.includes(o.textContent.toLowerCase().split(' ')[0]));
 if(provider){ document.getElementById('aiProvider').value=provider.value; document.getElementById('aiProvider').dispatchEvent(new Event('change')); textEl.textContent=`Certo, vamos com ${provider.textContent}. Faça login nela; se tiver chave de API, cole aqui embaixo.`; return; }
 const lang=['português brasileiro','japonês','inglês','espanhol','italiano','alemão','árabe','chinês tradicional de Taiwan','coreano','francês','russo','hindi','guarani','yanomami'].find(l=>low.includes(l.toLowerCase()));
 if(lang && vnIndex>=3){ const target=document.getElementById('targetLanguage'); target.value=lang; target.dispatchEvent(new Event('change')); textEl.textContent=`Perfeito: vou traduzir para ${lang}. Aperte Próxima página.`; return; }
 if(/traduz|estou com sorte|faz o livro|começa|comeca/.test(low)){
   if(!document.getElementById('simpleOriginalPdf')?.files?.length){ vnIndex=2; renderVisualNovel(); textEl.textContent='Quero traduzir também, mas primeiro preciso do PDF original nesta página.'; return; }
   vnIndex=5; renderVisualNovel(); document.getElementById('makeBookBtn')?.click(); return;
 }
 if(/^(sim|pode|continuar|próxima|proxima|vamos|ok)$/.test(low)){ document.getElementById('vnNextBtn')?.click(); return; }
 const options=providerOptions();
 if(options.apiKey){
   textEl.textContent='Pensando...';
   try{ textEl.textContent=await translateWithProvider(`Você é ${nameEl.textContent}, assistente de IA numa visual novel de tela única. Estamos na etapa ${vnIndex+1}: ${visualNovelLines[vnIndex][1]} Converse curto, pergunte o próximo passo e explique com exemplo. Usuário: ${msg}`,options); }
   catch(e){ textEl.textContent='Não consegui falar com a IA agora. Confira o login/chave; enquanto isso, siga esta página e aperte Próxima página.'; }
 } else {
   textEl.textContent=`Entendi. Nesta página: ${visualNovelLines[vnIndex][1]}`;
 }
}
document.getElementById('vnChatBtn')?.addEventListener('click',vnChat);
document.getElementById('vnChatInput')?.addEventListener('keydown',e=>{if(e.key==='Enter')vnChat();});

let gameState=JSON.parse(localStorage.getItem('tradutor-vn-game')||'{"hearts":1,"level":1,"quest":"Fazer login na IA"}');
function renderGame(){ const el=document.getElementById('gameHud'); if(el)el.innerHTML=`<span>❤️ ${gameState.hearts}</span><span>Nível ${gameState.level}</span><span>Missão: ${gameState.quest}</span>`; localStorage.setItem('tradutor-vn-game',JSON.stringify(gameState)); }
document.querySelectorAll('.vn-choice').forEach((btn,index)=>btn.addEventListener('click',()=>{ gameState.hearts++; gameState.level++; gameState.quest=btn.dataset.quest; renderGame(); vnIndex=[1,3,5][index]||0; renderVisualNovel(); }));
renderGame();

let wizardStep=0;
const wizardSteps=[
 ['Bem-vindo ao instalador do livro','Exemplo: vamos transformar um PDF de RPG em livro traduzido. Aperte Próximo.'],
 ['1. Login na IA','Escolha a IA e faça login. Exemplo: Gemini, Claude, ChatGPT.'],
 ['2. Introduzir o livro','Escolha o PDF original. O nome aparece do lado do clique.'],
 ['3. Escolher idiomas','Exemplo: inglês para português brasileiro, japonês, Taiwan ou guarani.'],
 ['4. Arquivos de treinamento','Adicione vários arquivos de referência: PDF oficial, glossário, textos. Fóruns são pista.'],
 ['5. Estou com sorte','Aperte o botão final. A barra ritual enche até sair o livro.']
];
function renderWizard(){ const box=document.getElementById('wizardBox'); if(!box)return; box.hidden=false; document.getElementById('wizardTitle').textContent=wizardSteps[wizardStep][0]; document.getElementById('wizardText').textContent=wizardSteps[wizardStep][1]; }
document.getElementById('wizardBtn')?.addEventListener('click',()=>{wizardStep=0;renderWizard();});
document.getElementById('wizardNextBtn')?.addEventListener('click',()=>{wizardStep=Math.min(wizardStep+1,wizardSteps.length-1);renderWizard(); if(wizardStep===wizardSteps.length-1){vnIndex=5;renderVisualNovel();}});
document.getElementById('wizardBackBtn')?.addEventListener('click',()=>{wizardStep=Math.max(wizardStep-1,0);renderWizard();});

document.getElementById('customLanguageBtn')?.addEventListener('click',()=>{
 const lang=document.getElementById('customLanguage')?.value?.trim();
 const ai=document.getElementById('customAi')?.value?.trim();
 if(lang){ const target=document.getElementById('targetLanguage'); if(target){target.value=lang; target.dispatchEvent(new Event('change'));} }
 if(ai){ const provider=document.getElementById('aiProvider'); if(provider){ [...provider.options].forEach(o=>{ if(o.textContent.toLowerCase().includes(ai.toLowerCase())) provider.value=o.value; }); } }
 document.getElementById('flagScreen')?.remove();
});

let musicPlayer=null,musicReady=false,musicWanted=false;
function startBandMusic(){ musicWanted=true; if(musicReady&&musicPlayer){ musicPlayer.playVideoAt(6); } }
window.onYouTubeIframeAPIReady=function(){
  musicPlayer=new YT.Player('musicPlayer',{events:{onReady:event=>{ musicReady=true; event.target.cuePlaylist({listType:'playlist',list:'OLAK5uy_loo9g5go1DV0dzWZta7rjRMWSqnDaHLiM',index:6}); if(musicWanted) setTimeout(()=>event.target.playVideoAt(6),350); }}});
};
(function loadYouTubeApi(){ const tag=document.createElement('script'); tag.src='https://www.youtube.com/iframe_api'; document.head.appendChild(tag); })();
document.addEventListener('click',startBandMusic,{once:true});
document.addEventListener('touchstart',startBandMusic,{once:true,passive:true});

const vnBacklog=[];
function vnPageLabel(){ const el=document.getElementById('vnPage'); if(el)el.textContent=`Página ${vnIndex+1} de ${visualNovelLines.length}`; }
const oldRenderVisualNovel=renderVisualNovel;
renderVisualNovel=function(){ oldRenderVisualNovel(); vnPageLabel(); const line=visualNovelLines[vnIndex].join(': '); if(vnBacklog.at(-1)!==line)vnBacklog.push(line); };
document.getElementById('vnBackBtn')?.addEventListener('click',()=>{vnIndex=Math.max(0,vnIndex-1);renderVisualNovel();});
document.getElementById('vnSaveBtn')?.addEventListener('click',()=>localStorage.setItem('tradutor-vn-page',vnIndex));
document.getElementById('vnLoadBtn')?.addEventListener('click',()=>{vnIndex=Math.max(0,Math.min(visualNovelLines.length-1,Number(localStorage.getItem('tradutor-vn-page')||0)));renderVisualNovel();});
document.getElementById('vnLogBtn')?.addEventListener('click',()=>{const t=document.getElementById('vnText'); if(t)t.textContent=vnBacklog.slice(-5).join(' | ');});
document.getElementById('vnAutoBtn')?.addEventListener('click',()=>{if(vnIndex<1){vnIndex=1;renderVisualNovel();}});
renderVisualNovel();

document.getElementById('simpleOriginalPdf')?.addEventListener('change',event=>{
  const file=event.target.files?.[0]; if(!file || vnIndex!==2) return;
  document.getElementById('vnName').textContent='Homem Cabra';
  document.getElementById('vnText').textContent=`Obrigado! Recebi “${file.name}”. Vou guardar esse PDF como arquivo de referência e avançar a página.`;
  setTimeout(()=>{ vnIndex=3; renderVisualNovel(); document.getElementById('vnText').textContent=`Obrigado pelo PDF “${file.name}”. Agora me diga: de que língua para qual língua eu traduzo? Exemplo: inglês para português brasileiro.`; },1200);
});

let vnTypeTimer=null,vnFullText='';
function startVnTypewriter(full){
  const el=document.getElementById('vnText'); if(!el)return;
  vnFullText=full; el.textContent=''; clearInterval(vnTypeTimer); let i=0;
  vnTypeTimer=setInterval(()=>{ i++; el.textContent=full.slice(0,i); if(i>=full.length)clearInterval(vnTypeTimer); },14);
}
document.querySelector('.vn-dialogue')?.addEventListener('click',event=>{
  if(event.target.closest('button,input,select,label,a,textarea'))return;
  const el=document.getElementById('vnText');
  if(el && el.textContent.length<vnFullText.length){ clearInterval(vnTypeTimer); el.textContent=vnFullText; return; }
  document.getElementById('vnNextBtn')?.click();
});
