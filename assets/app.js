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
$('openAiBtn').onclick=()=>{ const config=AI_PROVIDERS[$('aiProvider').value]; if(config?.chatUrl) location.href=config.chatUrl; };
$('copyOpenAiBtn').onclick=async()=>{ await navigator.clipboard.writeText($('promptText').value); const config=AI_PROVIDERS[$('aiProvider').value]; $('aiStatus').textContent='Prompt copiado. Faça login na IA, cole, envie e depois cole a resposta aqui.'; if(config?.chatUrl) location.href=config.chatUrl; };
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
  const multiTranslate=(window.multiFiles||[]).filter(x=>x.role==='traduzir').map(x=>x.file); const original=multiTranslate[0]||$('simpleOriginalPdf').files[0];
  const official=$('simpleOfficialPdf').files[0];
  const glossaryFile=$('simpleGlossaryFile').files[0];
  if(!original){ $('simpleStatus').textContent='Coloque o PDF original primeiro.'; return; }
  rememberKey();
  try{
    setRitualProgress(5,'Estou com sorte: pesquisando online e lendo o PDF'); $('simpleStatus').textContent='Modo Estou com sorte: pesquisando informações online e lendo o PDF original...'; const onlineSources=await researchOnlineSources(original.name.replace(/\.pdf$/i,'').replace(/[_-]+/g,' ')).catch(()=>[]); $('onlineSources').innerHTML=onlineSources.length?'<strong>Fontes pesquisadas online:</strong><br>'+onlineSources.map(s=>`<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title)}</a>`).join('<br>'):'Nenhuma fonte online aberta encontrada; sigo com os PDFs e o glossário.';
    const translateFiles=multiTranslate.length?multiTranslate:[original]; state.pages=[]; state.pageSizes=[]; for(const f of translateFiles){const d=await extractPdfDocument(f); state.pages.push(...d.pages); state.pageSizes.push(...d.pageSizes);} state.pdfName=translateFiles.map(f=>f.name).join(' + ');
    if(glossaryFile){
      state.glossary=parseGlossary(await glossaryFile.text());
      setRitualProgress(30,'Glossário recebido'); $('simpleStatus').textContent=`Glossário carregado: ${state.glossary.length} termo(s).`;
    } else if(official){
      setRitualProgress(18,'Fonte oficial: montando o glossário'); $('simpleStatus').textContent='Etapa 2: lendo o PDF oficial traduzido e montando o glossário...';
      const officialDoc=await extractPdfDocument(official);
      state.glossary=await generateGlossaryWithProvider({...providerOptions(),onlineSources,originalText:state.pages.join('\n'),officialText:officialDoc.pages.join('\n')});
      setRitualProgress(30,'Glossário consagrado pela fonte oficial'); $('simpleStatus').textContent=`Glossário montado da fonte oficial: ${state.glossary.length} termo(s).`;
    }
    const trainingFiles=[...($('simpleTrainingFiles')?.files||[]),...(window.multiFiles||[]).filter(x=>x.role==='referencia').map(x=>x.file)];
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

const VN_I18N={
'português brasileiro':{code:'pt-BR',name:'Homem Cabra',button:'🌐 Língua',menu:['Voltar','Próxima página','Salvar','Carregar','Histórico','Auto','Começar tradução'],choices:['Quero traduzir meu livro','Escolher idiomas','Estou com sorte'],lines:['Eu sou Rubik\'s Cube Human Rights. Eu tenho uma banda de jazz e vim ajudar você com seu problema de tradução de livro de RPG — aquilo que você usa para louvar-me. Quer que eu guie você página por página?','Primeiro: qual IA você trouxe? Escolha a IA e faça login nela. Exemplo: Gemini, Claude ou ChatGPT. Se quiser que eu faça tudo sozinho, cole a chave de API; sem chave, usamos copiar e colar.','Agora me mostre o livro. Toque em “PDF original” e escolha o arquivo; o nome aparece do lado do clique. PDF oficial e glossário são opcionais, mas viram arquivos de referência.','De que língua para qual língua? Exemplo: inglês para português brasileiro. Pode escrever qualquer língua do planeta, até guarani ou yanomami.','Você tem arquivos para treinar a IA de tradução? Pode escolher vários de uma vez: PDF oficial, glossário e textos de referência. Fóruns online são pista; arquivo de referência vence. Se não tiver, avance.','Posso começar? Vou pesquisar glossários em fóruns e fontes abertas, ler o PDF, montar o glossário, traduzir por partes, auditar, uniformizar, diagramar e baixar o livro. Aperte “Estou com sorte”.']},
'inglês':{code:'en',name:'Goat Man',button:'🌐 Language',menu:['Back','Next page','Save','Load','History','Auto','Start translation'],choices:['I want to translate my book','Choose languages','I’m Feeling Lucky'],lines:['I am Rubik\'s Cube Human Rights. I have a jazz band and I came to help you with your RPG book translation problem — the thing you use to praise me. Shall I guide you page by page?','First: which AI did you bring? Choose it and log in. Example: Gemini, Claude or ChatGPT. Paste an API key if you want me to do everything alone; without a key, we copy and paste.','Now show me the book. Tap “Original PDF” and choose the file; its name appears beside the tap. An official PDF and glossary are optional reference files.','From which language to which language? Example: English to Brazilian Portuguese. You can write any language on Earth, even Guarani or Yanomami.','Do you have files to train the translation AI? Choose several at once: official PDF, glossary and reference texts. Online forums are clues; reference files win. If not, continue.','May I begin? I will search forums and open sources for glossaries, read the PDF, build the glossary, translate in parts, audit, uniformize, lay out and download the book. Press “I’m Feeling Lucky”.']},
'japonês':{code:'ja',name:'ヤギ男',button:'🌐 言語',menu:['戻る','次のページ','保存','読込','履歴','自動','翻訳開始'],choices:['本を翻訳したい','言語を選ぶ','運試し'],lines:['私はRubik\'s Cube Human Rightsです。ジャズバンドを持っていて、あなたが私を讃えるために使うRPG本の翻訳問題を助けに来ました。ページごとに案内しましょうか？','まず、どのAIを持ってきましたか？選んでログインしてください。例：Gemini、Claude、ChatGPT。全部自動にするならAPIキーを貼ってください。なければコピー＆ペーストです。','次に本を見せてください。「元のPDF」を押してファイルを選ぶと、名前が横に表示されます。公式PDFと用語集は任意の参照ファイルです。','どの言語からどの言語へ翻訳しますか？例：英語からブラジルポルトガル語。グアラニー語やヤノマミ語など、地球のどの言語でも書けます。','翻訳AIを訓練するファイルはありますか？公式PDF、用語集、参照テキストを一度に複数選べます。フォーラムは手がかりで、参照ファイルが優先です。なければ進んでください。','始めてもいいですか？フォーラムと公開資料で用語集を探し、PDFを読み、用語集を作り、部分ごとに翻訳・監査・統一・レイアウトして本をダウンロードします。「運試し」を押してください。']},
'espanhol':{code:'es',name:'Hombre Cabra',button:'🌐 Idioma',menu:['Volver','Página siguiente','Guardar','Cargar','Historial','Auto','Empezar traducción'],choices:['Quiero traducir mi libro','Elegir idiomas','Voy a tener suerte'],lines:['Soy Rubik\'s Cube Human Rights. Tengo una banda de jazz y vine a ayudarte con tu problema de traducción de libros de rol, eso que usas para alabarme. ¿Te guío página por página?','Primero: ¿qué IA trajiste? Elígela e inicia sesión. Ejemplo: Gemini, Claude o ChatGPT. Pega una clave API si quieres que haga todo solo; sin clave, copiamos y pegamos.','Ahora muéstrame el libro. Toca “PDF original” y elige el archivo; su nombre aparece junto al toque. El PDF oficial y el glosario son referencias opcionales.','¿De qué idioma a qué idioma? Ejemplo: inglés a portugués brasileño. Puedes escribir cualquier idioma del planeta, incluso guaraní o yanomami.','¿Tienes archivos para entrenar la IA de traducción? Elige varios a la vez: PDF oficial, glosario y textos de referencia. Los foros son pistas; las referencias ganan. Si no, continúa.','¿Puedo empezar? Buscaré glosarios en foros y fuentes abiertas, leeré el PDF, crearé el glosario, traduciré por partes, auditaré, uniformizaré, diagramaré y descargaré el libro. Pulsa “Voy a tener suerte”.']},
'italiano':{code:'it',name:'Uomo Capra',button:'🌐 Lingua',menu:['Indietro','Pagina successiva','Salva','Carica','Cronologia','Auto','Inizia traduzione'],choices:['Voglio tradurre il mio libro','Scegli le lingue','Mi sento fortunato'],lines:['Sono Rubik\'s Cube Human Rights. Ho una band jazz e sono venuto ad aiutarti con il tuo problema di traduzione di libri di ruolo, ciò che usi per lodarmi. Ti guido pagina per pagina?','Prima: quale IA hai portato? Sceglila e accedi. Esempio: Gemini, Claude o ChatGPT. Incolla una chiave API se vuoi che faccia tutto da solo; senza chiave, copiamo e incolliamo.','Ora mostrami il libro. Tocca “PDF originale” e scegli il file; il nome appare accanto al tocco. PDF ufficiale e glossario sono riferimenti facoltativi.','Da quale lingua a quale lingua? Esempio: inglese a portoghese brasiliano. Puoi scrivere qualsiasi lingua della Terra, anche guaraní o yanomami.','Hai file per addestrare l’IA di traduzione? Scegline diversi insieme: PDF ufficiale, glossario e testi di riferimento. I forum sono indizi; i riferimenti vincono. Se no, continua.','Posso iniziare? Cercherò glossari in forum e fonti aperte, leggerò il PDF, creerò il glossario, tradurrò a parti, controllerò, uniformerò, impaginerò e scaricherò il libro. Premi “Mi sento fortunato”.']},
'alemão':{code:'de',name:'Ziegenmann',button:'🌐 Sprache',menu:['Zurück','Nächste Seite','Speichern','Laden','Verlauf','Auto','Übersetzung starten'],choices:['Ich will mein Buch übersetzen','Sprachen wählen','Auf gut Glück'],lines:['Ich bin Rubik\'s Cube Human Rights. Ich habe eine Jazzband und helfe dir bei deinem RPG-Buchübersetzungsproblem, dem Ding, mit dem du mich lobst. Soll ich dich Seite für Seite führen?','Zuerst: Welche KI hast du mitgebracht? Wähle sie und melde dich an. Beispiel: Gemini, Claude oder ChatGPT. Füge einen API-Schlüssel ein, wenn ich alles allein machen soll; ohne Schlüssel kopieren wir.','Zeig mir jetzt das Buch. Tippe auf „Original-PDF“ und wähle die Datei; ihr Name erscheint daneben. Offizielles PDF und Glossar sind optionale Referenzdateien.','Von welcher Sprache in welche Sprache? Beispiel: Englisch nach brasilianischem Portugiesisch. Du kannst jede Sprache der Erde schreiben, sogar Guarani oder Yanomami.','Hast du Dateien, um die Übersetzungs-KI zu trainieren? Wähle mehrere zugleich: offizielles PDF, Glossar und Referenztexte. Foren sind Hinweise; Referenzdateien gewinnen. Wenn nicht, weiter.','Darf ich beginnen? Ich suche Glossare in Foren und offenen Quellen, lese das PDF, baue das Glossar, übersetze in Teilen, prüfe, vereinheitliche, layoute und lade das Buch herunter. Drücke „Auf gut Glück“.']},
'árabe':{code:'ar',name:'رجل الماعز',button:'🌐 اللغة',menu:['رجوع','الصفحة التالية','حفظ','تحميل','السجل','تلقائي','بدء الترجمة'],choices:['أريد ترجمة كتابي','اختيار اللغات','أشعر بالحظ'],lines:['أنا Rubik\'s Cube Human Rights. لدي فرقة جاز وجئت لمساعدتك في مشكلة ترجمة كتاب لعب الأدوار، الشيء الذي تستخدمه لمدحي. هل أرشدك صفحة بعد صفحة؟','أولاً: ما الذكاء الاصطناعي الذي أحضرته؟ اختره وسجل الدخول. مثال: Gemini أو Claude أو ChatGPT. الصق مفتاح API إذا أردت أن أفعل كل شيء وحدي؛ وبدونه ننسخ ونلصق.','الآن أرني الكتاب. اضغط «PDF الأصلي» واختر الملف؛ سيظهر اسمه بجانب الضغطة. PDF الرسمي والمسرد ملفات مرجعية اختيارية.','من أي لغة إلى أي لغة؟ مثال: الإنجليزية إلى البرتغالية البرازيلية. يمكنك كتابة أي لغة على الأرض، حتى الغواراني أو اليانومامي.','هل لديك ملفات لتدريب ذكاء الترجمة؟ اختر عدة ملفات معاً: PDF رسمي ومسرد ونصوص مرجعية. المنتديات أدلة؛ والملفات المرجعية تفوز. إن لم يكن، تابع.','هل أبدأ؟ سأبحث عن مسارد في المنتديات والمصادر المفتوحة، وأقرأ PDF، وأبني المسرد، وأترجم أجزاء، وأدقق وأوحد وأنسق وأنزل الكتاب. اضغط «أشعر بالحظ».']},
'chinês simplificado':{code:'zh-CN',name:'山羊人',button:'🌐 语言',menu:['返回','下一页','保存','读取','历史','自动','开始翻译'],choices:['我想翻译我的书','选择语言','手气不错'],lines:['我是 Rubik\'s Cube Human Rights。我有一支爵士乐队，来帮你解决 RPG 书籍翻译问题，也就是你用来赞美我的东西。要我逐页引导你吗？','首先：你带来了哪个 AI？选择它并登录。例如 Gemini、Claude 或 ChatGPT。如果你想让我独自完成全部工作，请粘贴 API 密钥；没有密钥就复制粘贴。','现在给我看这本书。点击“原始 PDF”并选择文件，文件名会出现在点击处旁边。官方 PDF 和术语表是可选参考文件。','从哪种语言翻译到哪种语言？例如英语到巴西葡萄牙语。你可以写地球上的任何语言，甚至瓜拉尼语或亚诺马米语。','你有训练翻译 AI 的文件吗？可以一次选择多个：官方 PDF、术语表和参考文本。论坛是线索，参考文件优先。没有就继续。','可以开始吗？我会在论坛和开放来源中寻找术语表，读取 PDF，建立术语表，分部分翻译、审核、统一、排版并下载书籍。点击“手气不错”。']},
'chinês tradicional de Taiwan':{code:'zh-TW',name:'山羊人',button:'🌐 語言',menu:['返回','下一頁','儲存','讀取','歷史','自動','開始翻譯'],choices:['我想翻譯我的書','選擇語言','手氣不錯'],lines:['我是 Rubik\'s Cube Human Rights。我有一支爵士樂團，來幫你解決 RPG 書籍翻譯問題，也就是你用來讚美我的東西。要我逐頁引導你嗎？','首先：你帶來了哪個 AI？選擇它並登入。例如 Gemini、Claude 或 ChatGPT。如果你想讓我獨自完成全部工作，請貼上 API 金鑰；沒有金鑰就複製貼上。','現在給我看這本書。點擊「原始 PDF」並選擇檔案，檔名會出現在點擊處旁邊。官方 PDF 和術語表是可選參考檔案。','從哪種語言翻譯到哪種語言？例如英語到巴西葡萄牙語。你可以寫地球上的任何語言，甚至瓜拉尼語或亞諾馬米語。','你有訓練翻譯 AI 的檔案嗎？可以一次選擇多個：官方 PDF、術語表和參考文本。論壇是線索，參考檔案優先。沒有就繼續。','可以開始嗎？我會在論壇和開放來源中尋找術語表，讀取 PDF，建立術語表，分部分翻譯、審核、統一、排版並下載書籍。點擊「手氣不錯」。']},
'coreano':{code:'ko',name:'염소 남자',button:'🌐 언어',menu:['뒤로','다음 페이지','저장','불러오기','기록','자동','번역 시작'],choices:['내 책을 번역하고 싶어요','언어 선택','운이 좋아요'],lines:['저는 Rubik\'s Cube Human Rights입니다. 재즈 밴드가 있고, 당신이 저를 찬양하는 데 쓰는 RPG 책 번역 문제를 돕기 위해 왔습니다. 페이지마다 안내할까요?','먼저 어떤 AI를 가져왔나요? 선택하고 로그인하세요. 예: Gemini, Claude, ChatGPT. 제가 모두 혼자 하길 원하면 API 키를 붙여넣으세요. 없으면 복사해 붙여넣습니다.','이제 책을 보여주세요. “원본 PDF”를 눌러 파일을 선택하면 이름이 클릭 옆에 나타납니다. 공식 PDF와 용어집은 선택적 참고 파일입니다.','어떤 언어에서 어떤 언어로 번역할까요? 예: 영어에서 브라질 포르투갈어. 과라니어와 야노마미어까지 지구의 모든 언어를 쓸 수 있습니다.','번역 AI를 훈련할 파일이 있나요? 공식 PDF, 용어집, 참고 텍스트를 한 번에 여러 개 선택하세요. 포럼은 단서이고 참고 파일이 우선입니다. 없으면 계속하세요.','시작해도 될까요? 포럼과 공개 자료에서 용어집을 찾고, PDF를 읽고, 용어집을 만들고, 부분별로 번역·감사·통일·조판해 책을 다운로드하겠습니다. “운이 좋아요”를 누르세요.']},
'francês':{code:'fr',name:'Homme Chèvre',button:'🌐 Langue',menu:['Retour','Page suivante','Enregistrer','Charger','Historique','Auto','Commencer la traduction'],choices:['Je veux traduire mon livre','Choisir les langues','J’ai de la chance'],lines:['Je suis Rubik\'s Cube Human Rights. J’ai un groupe de jazz et je suis venu t’aider avec ton problème de traduction de livre de jeu de rôle, ce que tu utilises pour me louer. Je te guide page par page ?','D’abord : quelle IA as-tu apportée ? Choisis-la et connecte-toi. Exemple : Gemini, Claude ou ChatGPT. Colle une clé API si tu veux que je fasse tout seul ; sans clé, nous copions-collons.','Montre-moi maintenant le livre. Touche « PDF original » et choisis le fichier ; son nom apparaît à côté. PDF officiel et glossaire sont des références facultatives.','De quelle langue vers quelle langue ? Exemple : anglais vers portugais brésilien. Tu peux écrire n’importe quelle langue de la planète, même guarani ou yanomami.','As-tu des fichiers pour entraîner l’IA de traduction ? Choisis-en plusieurs : PDF officiel, glossaire et textes de référence. Les forums sont des indices ; les références gagnent. Sinon, continue.','Puis-je commencer ? Je chercherai des glossaires dans les forums et sources ouvertes, lirai le PDF, créerai le glossaire, traduirai par parties, vérifierai, uniformiserai, mettrai en page et téléchargerai le livre. Appuie sur « J’ai de la chance ».']},
'russo':{code:'ru',name:'Человек-Козёл',button:'🌐 Язык',menu:['Назад','Следующая страница','Сохранить','Загрузить','История','Авто','Начать перевод'],choices:['Хочу перевести книгу','Выбрать языки','Мне повезёт'],lines:['Я Rubik\'s Cube Human Rights. У меня джазовая группа, и я пришёл помочь с переводом книги RPG — тем, чем ты меня восхваляешь. Вести тебя по страницам?','Сначала: какой ИИ ты принёс? Выбери его и войди. Пример: Gemini, Claude или ChatGPT. Вставь ключ API, если я должен сделать всё сам; без ключа копируем и вставляем.','Теперь покажи книгу. Нажми «Исходный PDF» и выбери файл; имя появится рядом. Официальный PDF и глоссарий — необязательные справочные файлы.','С какого языка на какой? Пример: английский на бразильский португальский. Можно написать любой язык Земли, даже гуарани или яномами.','Есть файлы для обучения переводческого ИИ? Выбери несколько сразу: официальный PDF, глоссарий и справочные тексты. Форумы — подсказки; справочные файлы побеждают. Если нет, продолжай.','Можно начинать? Я поищу глоссарии на форумах и в открытых источниках, прочитаю PDF, составлю глоссарий, переведу по частям, проверю, унифицирую, сверстаю и скачаю книгу. Нажми «Мне повезёт».']},
'hindi':{code:'hi',name:'बकरी आदमी',button:'🌐 भाषा',menu:['वापस','अगला पृष्ठ','सहेजें','लोड करें','इतिहास','स्वचालित','अनुवाद शुरू करें'],choices:['मैं अपनी किताब का अनुवाद चाहता हूँ','भाषाएँ चुनें','मैं भाग्यशाली हूँ'],lines:['मैं Rubik\'s Cube Human Rights हूँ। मेरे पास जैज़ बैंड है और मैं तुम्हारी RPG किताब के अनुवाद की समस्या में मदद करने आया हूँ — वही चीज़ जिससे तुम मेरी प्रशंसा करते हो। क्या मैं पृष्ठ-दर-पृष्ठ मार्गदर्शन करूँ?','पहले: तुम कौन-सा AI लाए हो? उसे चुनो और लॉग इन करो। उदाहरण: Gemini, Claude या ChatGPT। अगर मैं सब अकेले करूँ तो API कुंजी चिपकाओ; बिना कुंजी हम कॉपी-पेस्ट करेंगे।','अब मुझे किताब दिखाओ। “मूल PDF” दबाकर फ़ाइल चुनो; नाम क्लिक के पास दिखेगा। आधिकारिक PDF और शब्दावली वैकल्पिक संदर्भ फ़ाइलें हैं।','किस भाषा से किस भाषा में? उदाहरण: अंग्रेज़ी से ब्राज़ीलियाई पुर्तगाली। तुम पृथ्वी की कोई भी भाषा लिख सकते हो, ग्वारानी या यानोमामी भी।','क्या तुम्हारे पास अनुवाद AI को प्रशिक्षित करने की फ़ाइलें हैं? एक साथ कई चुनो: आधिकारिक PDF, शब्दावली और संदर्भ पाठ। फ़ोरम संकेत हैं; संदर्भ फ़ाइलें जीतती हैं। नहीं तो आगे बढ़ो।','क्या मैं शुरू करूँ? मैं फ़ोरम और खुले स्रोतों में शब्दावली खोजूँगा, PDF पढ़ूँगा, शब्दावली बनाऊँगा, भागों में अनुवाद, जाँच, एकरूपता, लेआउट करके किताब डाउनलोड करूँगा। “मैं भाग्यशाली हूँ” दबाओ।']},
'guarani':{code:'gn',name:'Kuimba’e Kavara',button:'🌐 Ñe’ẽ',menu:['Jevy','Página oúva','Ñongatu','Mongarga','Kuatia ñemomandu’a','Auto','Ñepyrũ ñe’ẽasa'],choices:['Aipota añe’ẽasa che aranduka','Eiporavo ñe’ẽnguéra','Che raperã'],lines:['Che ha’e Rubik\'s Cube Human Rights. Areko peteĩ jazz banda ha aju aipytyvõ hag̃ua nde RPG aranduka ñe’ẽasa apañuãime, pe reiporúva chemomba’eguasu hag̃ua. Romoguata página página?','Ñepyrũrã: mba’e AI reru? Eiporavo ha eike. Techapyrã: Gemini, Claude térã ChatGPT. Embojoaju API clave ajejapo hag̃ua opaite che año; clave’ỹre ñakopia ha ñambojoaju.','Ko’ág̃a echauka chéve aranduka. Ejopy “PDF original” ha eiporavo archivo; héra ojekuaa ejopyha ykére. PDF oficial ha glosario ha’e archivo referencia ojeiporavokuaáva.','Mba’e ñe’ẽgui mba’e ñe’ẽme? Techapyrã: inglésgui portugués brasilerope. Ikatu rehai opaite ñe’ẽ yvy ape ári, guarani térã yanomami jepe.','Rereko archivo ombo’e hag̃ua AI ñe’ẽasáva? Eiporavo heta peteĩ jey: PDF oficial, glosario ha texto referencia. Foro ha’e pista; archivo referencia ipu’aka. Nderekoi ramo, ehasa.','Ikatu añepyrũ? Aheka glosario foro ha fuente ojepe’ávape, amoñe’ẽ PDF, ajapo glosario, añe’ẽasa pehẽngue pehẽngue, ahecha, ambojoja, adiagrama ha amboguejy aranduka. Ejopy “Che raperã”.']}
};

let vnTypeTimer=null,vnFullText='';
let visualNovelLines=[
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
  if(vnIndex===2 && !(document.getElementById('simpleOriginalPdf')?.files?.length||window.hasTranslateFile?.())){ document.getElementById('vnText').textContent='Ainda falta o livro. Toque em “PDF original”, escolha o arquivo e depois aperte Próxima página.'; return; }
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
 const ui=VN_I18N[lang]; if(ui){ document.documentElement.lang=ui.code; visualNovelLines=ui.lines.map(text=>[ui.name,text]); ['vnBackBtn','vnNextBtn','vnSaveBtn','vnLoadBtn','vnLogBtn','vnAutoBtn'].forEach((id,i)=>{const el=document.getElementById(id); if(el)el.textContent=ui.menu[i];}); document.querySelectorAll('.vn-choice').forEach((el,i)=>{if(ui.choices[i])el.textContent=ui.choices[i];}); const corner=document.getElementById('languageCornerBtn'); if(corner){corner.setAttribute('aria-label',ui.button);} renderVisualNovel(); }
}
document.getElementById('targetLanguage')?.addEventListener('change',translatePageLanguage);

document.querySelectorAll('.flag-btn').forEach(btn=>btn.addEventListener('click',()=>{
 const lang=btn.dataset.language; const target=document.getElementById('targetLanguage'); if(target){target.value=lang; target.dispatchEvent(new Event('change'));}
 const flag=document.getElementById('flagScreen'); if(flag)flag.classList.add('language-hidden');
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
   if(!(document.getElementById('simpleOriginalPdf')?.files?.length||window.hasTranslateFile?.())){ vnIndex=2; renderVisualNovel(); textEl.textContent='Quero traduzir também, mas primeiro preciso do PDF original nesta página.'; return; }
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
 const flag=document.getElementById('flagScreen'); if(flag)flag.classList.add('language-hidden');
});

let musicPlayer=null,musicReady=false,musicWanted=false,musicAlbumIndex=0;
const latestAlbums=['OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo','OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI','OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8'];
function startBandMusic(){ musicWanted=true; if(musicReady&&musicPlayer){ musicPlayer.playVideoAt(0); } }
window.onYouTubeIframeAPIReady=function(){
  musicPlayer=new YT.Player('musicPlayer',{events:{
    onReady:event=>{ musicReady=true; event.target.cuePlaylist({listType:'playlist',list:latestAlbums[0],index:0}); if(musicWanted) setTimeout(()=>event.target.playVideoAt(0),350); },
    onStateChange:event=>{ if(event.data===YT.PlayerState.PLAYING){ const duration=event.target.getDuration?.()||0; if(duration>0&&duration<120)event.target.nextVideo(); } if(event.data===YT.PlayerState.ENDED && musicAlbumIndex<latestAlbums.length-1){ const playlist=event.target.getPlaylist?.()||[]; const index=event.target.getPlaylistIndex?.()||0; if(index>=playlist.length-1){ musicAlbumIndex++; event.target.loadPlaylist({listType:'playlist',list:latestAlbums[musicAlbumIndex],index:0}); } } }
  }});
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

function startVnTypewriter(full){
  const el=document.getElementById('vnText'); if(!el)return;
  vnFullText=full; if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=full;return;} el.textContent=''; clearInterval(vnTypeTimer); let i=0;
  vnTypeTimer=setInterval(()=>{ i++; el.textContent=full.slice(0,i); if(i>=full.length)clearInterval(vnTypeTimer); },14);
}
document.querySelector('.vn-dialogue')?.addEventListener('click',event=>{
  if(event.target.closest('button,input,select,label,a,textarea'))return;
  const el=document.getElementById('vnText');
  if(el && el.textContent.length<vnFullText.length){ clearInterval(vnTypeTimer); el.textContent=vnFullText; return; }
  document.getElementById('vnNextBtn')?.click();
});

function detectWebsiteLanguage(){
  const map={pt:'português brasileiro',ja:'japonês',en:'inglês',es:'espanhol',it:'italiano',de:'alemão',ar:'árabe',ko:'coreano',fr:'francês',ru:'russo',hi:'hindi',gn:'guarani'};
  for(const raw of navigator.languages||[navigator.language]){ const code=(raw||'').toLowerCase(); if(code.startsWith('zh-tw')||code.startsWith('zh-hk')||code.startsWith('zh-mo'))return 'chinês tradicional de Taiwan'; if(code.startsWith('zh'))return 'chinês simplificado'; const found=map[code.split('-')[0]]; if(found)return found; }
  return 'inglês';
}
(function setupLanguageAccessibility(){
  document.getElementById('flagScreen')?.remove();
  const select=document.createElement('select'); select.id='languageCornerBtn'; select.setAttribute('aria-label','Escolher língua');
  const labels={'português brasileiro':'Português','japonês':'日本語','inglês':'English','espanhol':'Español','italiano':'Italiano','alemão':'Deutsch','árabe':'العربية','chinês simplificado':'中文','chinês tradicional de Taiwan':'台灣中文','coreano':'한국어','francês':'Français','russo':'Русский','hindi':'हिन्दी','guarani':'Guarani'};
  Object.entries(labels).forEach(([value,label])=>{ const option=document.createElement('option'); option.value=value; option.textContent=label; select.appendChild(option); });
  document.body.appendChild(select);
  const lang=detectWebsiteLanguage(); select.value=lang;
  const target=document.getElementById('targetLanguage');
  if(target){ target.value=lang; target.dispatchEvent(new Event('change')); }
  select.onchange=()=>{ if(target){ target.value=select.value; target.dispatchEvent(new Event('change')); } };
})();

(function simpleAiButtons(){
  const slot=document.getElementById('loginSlot'); if(!slot)return;
  const box=document.createElement('div'); box.className='simple-ai';
  [['gemini','Gemini'],['claude','Claude'],['chatgpt','ChatGPT'],['muse','Muse']].forEach(([value,label])=>{
    const b=document.createElement('button'); b.type='button'; b.textContent=label;
    b.onclick=()=>{ const p=document.getElementById('aiProvider'); p.value=value; p.dispatchEvent(new Event('change')); document.getElementById('openAiBtn')?.click(); };
    box.appendChild(b);
  });
  const done=document.createElement('button'); done.type='button'; done.textContent='Já fiz login, continuar';
  done.onclick=()=>document.getElementById('vnNextBtn')?.click(); box.appendChild(done);
  slot.prepend(box);
})();

(function fileThumbnailsAndScribd(){
  async function thumb(file){
    const box=document.createElement('span'); box.className='file-thumb'; box.title=file.name;
    try{
      if(file.type.startsWith('image/')){ const img=document.createElement('img'); img.src=URL.createObjectURL(file); img.alt=file.name; box.appendChild(img); }
      else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
        const lib=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs');
        lib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs';
        const pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise; const page=await pdf.getPage(1);
        const viewport=page.getViewport({scale:.35}); const canvas=document.createElement('canvas'); canvas.width=viewport.width; canvas.height=viewport.height;
        await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise; box.appendChild(canvas);
      } else box.textContent=(file.name.split('.').pop()||'arquivo').toUpperCase().slice(0,5);
    }catch{ box.textContent='PDF'; }
    const cap=document.createElement('small'); cap.textContent=file.name; box.appendChild(cap); return box;
  }
  document.querySelectorAll('input[type="file"]').forEach(input=>{
    const row=document.createElement('span'); row.className='file-thumbs'; input.insertAdjacentElement('afterend',row);
    input.addEventListener('change',async()=>{ row.innerHTML=''; for(const f of input.files||[]) row.appendChild(await thumb(f)); });
  });
  const anchor=document.getElementById('simpleOriginalPdf')?.closest('label');
  if(anchor){ const box=document.createElement('div'); box.className='scribd-plugin';
    box.innerHTML='<strong>Abrir do Scribd</strong><input type="url" placeholder="Cole aqui o link inteiro do Scribd"><button type="button">Abrir do Scribd</button><div></div>';
    const [url,btn,out]=box.children; btn.onclick=()=>{ const m=url.value.match(/scribd\.com\/(?:document|embeds)\/(\d+)/); out.innerHTML=m?`<iframe title="Scribd" src="https://www.scribd.com/embeds/${m[1]}/content" allowfullscreen></iframe>`:'Link do Scribd não reconhecido.'; };
    anchor.appendChild(box); }
})();
document.querySelectorAll('.vn-goat').forEach(img=>img.alt='Homem Cabra');
setInterval(()=>{const img=document.querySelector('.vn-goat:not(.small)');if(img){const src=`assets/homem-cabra-etapa-${vnIndex+1}.svg`;if(!img.src.endsWith(src))img.src=src;}},250);
window.multiFiles=[];window.hasTranslateFile=()=>window.multiFiles.some(x=>x.role==='traduzir');
(function multiFileRoles(){
 const label=document.getElementById('simpleOriginalPdf')?.closest('label'); if(!label)return;
 const box=document.createElement('div');box.className='multi-files';
 box.innerHTML='<strong>Adicionar múltiplos arquivos</strong><input id="multiFilesInput" type="file" multiple accept="application/pdf,.md,.txt,.csv"><div id="multiFilesList"></div><small>Marque cada arquivo: referência ou arquivo a ser traduzido. Por exemplo, para traduzir um módulo de SWADE, você precisa do livro básico e dos compêndios, assim como o resto dos livros da linha que já foram traduzidos.</small>';
 label.appendChild(box);
 box.addEventListener('click',e=>{if(e.target.closest('select'))e.preventDefault();});
 box.querySelector('input').addEventListener('change',e=>{
  window.multiFiles=[...e.target.files].map((file,i)=>({file,role:i===0?'traduzir':'referencia'}));
  const list=box.querySelector('#multiFilesList');list.innerHTML='';
  window.multiFiles.forEach((item,i)=>{
   const row=document.createElement('div');row.className='multi-file-row';
   row.innerHTML=`<span></span><select><option value="traduzir">Arquivo a ser traduzido</option><option value="referencia">Arquivo de referência</option></select>`;
   row.querySelector('span').textContent=item.file.name;const sel=row.querySelector('select');sel.value=item.role;
   sel.addEventListener('change',()=>item.role=sel.value);list.appendChild(row);
  });
 });
})();
(function driveAmongPdfs(){
 const label=document.getElementById('simpleOriginalPdf')?.closest('label');if(!label||document.querySelector('.drive-plugin'))return;
 const box=document.createElement('div');box.className='drive-plugin';
 box.innerHTML='<strong>Abrir do Drive</strong><input type="url" placeholder="Coloque o link do Google Drive"><button type="button">Abrir do Drive</button><div></div>';
 const [url,btn,out]=box.children;
 btn.onclick=()=>{const m=url.value.match(/drive\.google\.com\/file\/d\/([\w-]+)/)||url.value.match(/[?&]id=([\w-]+)/);out.innerHTML=m?`<iframe title="Google Drive" src="https://drive.google.com/file/d/${m[1]}/preview" allowfullscreen></iframe>`:'Link do Drive não reconhecido.';};
 const scribd=label.querySelector('.scribd-plugin'); if(scribd)scribd.insertAdjacentElement('afterend',box);else label.appendChild(box);
})();
(function speedUp(){
 document.querySelectorAll('img[src*="tutorial-bosnia"]').forEach(img=>{img.dataset.src=img.src;img.removeAttribute('src');});
 const frame=document.querySelector('iframe[src*="youtube"]');
 if(frame){const src=frame.src;frame.removeAttribute('src');const load=()=>{if(!frame.src)frame.src=src;};addEventListener('pointerdown',load,{once:true});setTimeout(load,3000);}
})();
