import {AI_PROVIDERS,createProject,extractPdfDocument,generateGlossaryWithProvider,makeBook,parseGlossary,researchOnlineSources} from './api.js';
const $=id=>document.getElementById(id);
const state={scene:0,provider:'gemini',apiKey:'',files:[],source:'detectar automaticamente',target:'português brasileiro',status:''};
const scenes=[
 {text:'Eu sou Rubik’s Cube Human Rights, tenho uma banda de jazz e vim ajudar você com seu problema de tradução de livro de RPG, aquilo que você usa para louvar-me. Vamos passo a passo?'},
 {text:'Primeiro: qual IA vai te acompanhar? Toque numa IA para fazer login. Depois volte e aperte “Já fiz login, continuar”.'},
 {text:'Agora me mostre os livros. Adicione múltiplos arquivos e marque quais são referência e quais são o arquivo a ser traduzido. Por exemplo, para traduzir um módulo de SWADE, você precisa do livro básico e dos compêndios, assim como o resto dos livros da linha que já foram traduzidos.'},
 {text:'De qual língua para qual língua eu traduzo? Pode escrever qualquer língua do planeta, inclusive língua indígena pouco conhecida.'},
 {text:'Estes são os arquivos de treinamento da IA de tradução. Os de referência ensinam os termos; os marcados para traduzir viram o livro.'},
 {text:'Posso começar o ritual? Eu pesquiso fontes abertas e fóruns como pista, leio os arquivos, monto o glossário, traduzo, confiro, uniformizo e entrego o livro.'}
];
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
function download(name,bytes,type){const a=el('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function render(){
 $('goat').src=`assets/homem-cabra-etapa-${state.scene+1}.svg`;
 $('text').textContent=scenes[state.scene].text;
 $('back').disabled=state.scene===0;
 $('next').textContent=state.scene===5?'Estou com sorte':'Próxima página';
 const c=$('controls');c.replaceChildren();
 if(state.scene===0){c.append(button('Quero traduzir meu livro',()=>go(1)),button('Escolher idiomas',()=>go(3),'secondary'),button('Estou com sorte',()=>go(5),'secondary'))}
 if(state.scene===1){
  const grid=el('div',null,'grid');
  for(const id of ['gemini','claude','chatgpt','muse'])grid.append(button(AI_PROVIDERS[id].name,()=>{state.provider=id;location.href=AI_PROVIDERS[id].chatUrl}));
  c.append(grid,button('Já fiz login, continuar',()=>go(2),'secondary'));
  const d=el('details');d.append(el('summary','Automação completa com chave de API (opcional)'));
  const key=el('input');key.type='password';key.placeholder='Chave de API da IA escolhida';key.value=state.apiKey;key.oninput=()=>state.apiKey=key.value;d.append(key);c.append(d);
 }
 if(state.scene===2||state.scene===4)fileControls(c);
 if(state.scene===3){
  for(const [label,key] of [['Língua do livro','source'],['Língua da tradução','target']]){
   const card=el('div',null,'card');card.append(el('strong',label));
   const input=el('input');input.value=state[key];input.setAttribute('list','languages');input.oninput=()=>state[key]=input.value;card.append(input);c.append(card);
  }
 }
 if(state.scene===5){
  const p=el('progress');p.id='progress';p.max=100;p.value=0;c.append(p,el('div',state.status||'Aguardando a abertura do ritual.'));
 }
}
function go(n){state.scene=Math.max(0,Math.min(5,n));render()}
function fileControls(c){
 const card=el('div',null,'card');card.append(el('strong','Adicionar múltiplos arquivos'));
 const input=el('input');input.type='file';input.multiple=true;input.accept='application/pdf,.md,.txt,.csv';
 input.onchange=()=>{state.files.push(...[...input.files].map((file,i)=>({file,role:state.files.some(x=>x.role==='traduzir')||i?'referencia':'traduzir'})));render()};
 card.append(input,el('small','Marque cada arquivo: referência ou arquivo a ser traduzido.')); const sourceButtons=el('div',null,'grid'); sourceButtons.append(button('Abrir do Scribd',()=>document.querySelector('.scribd-box')?.scrollIntoView({behavior:'smooth'})),button('Abrir do Drive',()=>document.querySelector('.drive-box')?.scrollIntoView({behavior:'smooth'}),'secondary')); card.append(sourceButtons);
 for(const item of state.files){
  const row=el('div',null,'file-row');row.append(el('span',item.file.name));
  const select=el('select');select.innerHTML='<option value="traduzir">Arquivo a ser traduzido</option><option value="referencia">Arquivo de referência</option>';select.value=item.role;select.onchange=()=>item.role=select.value;row.append(select);card.append(row);
 }
 c.append(card);
 const any=el('div',null,'card');any.append(el('strong','Abrir um link qualquer'));
 const anyUrl=el('input');anyUrl.type='url';anyUrl.placeholder='Cole qualquer link';
 const anyOut=el('div');
 any.append(anyUrl,button('Abrir link',()=>{if(anyUrl.value)location.href=anyUrl.value}),button('Importar link para traduzir',async()=>{try{const r=await fetch(anyUrl.value);if(!r.ok)throw new Error(r.status);const blob=await r.blob();state.files.push({file:new File([blob],'arquivo-do-link.pdf',{type:blob.type||'application/pdf'}),role:'traduzir'});render()}catch(e){anyOut.textContent='Não consegui importar esse link direto. Abra o link, baixe o arquivo e faça upload.'}},'secondary'),button('Fazer upload',()=>input.click(),'secondary'),anyOut);
 c.append(any);
 for(const [name,placeholder,pattern,src] of [
  ['Abrir do Scribd','Cole aqui o link inteiro do Scribd',/scribd\.com\/(?:document|embeds)\/(\d+)/,id=>`https://www.scribd.com/embeds/${id}/content`],
  ['Abrir do Drive','Link do Drive (opcional)',/drive\.google\.com\/file\/d\/([\w-]+)/,id=>`https://drive.google.com/file/d/${id}/preview`]
 ]){
  const box=el('div',null,'card '+(name.includes('Scribd')?'scribd-box':'drive-box'));box.append(el('strong',name));
  const url=el('input');url.type='url';url.placeholder=placeholder;
  const out=el('div');
  box.append(url,button(name,()=>{const m=url.value.match(pattern);out.replaceChildren();if(!m){out.textContent='Link não reconhecido.';return}const f=el('iframe',null,'embed');f.src=src(m[1]);f.allowFullscreen=true;out.append(f)}),out);
  if(name.includes('Drive'))box.append(button('Abrir meu Drive',()=>{location.href='https://drive.google.com/drive/my-drive'}),button('Importar do Drive para traduzir',async()=>{const m=url.value.match(pattern);if(!m){out.textContent='Link não reconhecido.';return}out.textContent='Importando do Drive...';try{const r=await fetch(`https://drive.google.com/uc?export=download&id=${m[1]}`);if(!r.ok)throw new Error('Drive respondeu '+r.status);const blob=await r.blob();state.files.push({file:new File([blob],'arquivo-do-drive.pdf',{type:blob.type||'application/pdf'}),role:'traduzir'});render()}catch(e){out.textContent='Não consegui importar direto. Abra no Drive, baixe o arquivo e coloque em Adicionar múltiplos arquivos.'}},'secondary'));
  c.append(box);
 }
}
async function start(){
 const translate=state.files.filter(x=>x.role==='traduzir').map(x=>x.file);
 const refs=state.files.filter(x=>x.role==='referencia').map(x=>x.file);
 if(!translate.length){state.status='Ainda falta o livro. Adicione um arquivo e marque “Arquivo a ser traduzido”.';render();return}
 if(!state.apiKey){state.status='Para automatizar tudo, abra a etapa da IA e coloque sua chave de API. Login no chat sozinho não deixa o site apertar os botões dentro da IA.';render();return}
 try{
  state.status='Lendo os livros e pesquisando fontes abertas...';render();
  const pages=[],sizes=[];
  for(const f of translate){const d=await extractPdfDocument(f);pages.push(...d.pages);sizes.push(...d.pageSizes)}
  const online=await researchOnlineSources(translate[0].name.replace(/\.pdf$/i,'')).catch(()=>[]);
  let glossary=[];
  for(const f of refs){
   const text=/\.pdf$/i.test(f.name)?(await extractPdfDocument(f)).pages.join('\n'):await f.text();
   const terms=parseGlossary(text);
   if(terms.length)glossary.push(...terms);
   else if(state.apiKey)glossary.push(...await generateGlossaryWithProvider({provider:state.provider,apiKey:state.apiKey,onlineSources:online,originalText:pages.join('\n'),officialText:text,targetLanguage:state.target}).catch(()=>[]));
  }
  const project=createProject({pages,glossary,pdfName:translate.map(f=>f.name).join(' + ')});project.pageSizes=sizes;
  const result=await makeBook(project,{provider:state.provider,apiKey:state.apiKey,sourceLanguage:state.source,targetLanguage:state.target,onlineSources:online,onProgress:({part,total})=>{const p=$('progress');if(p)p.value=35+part/total*60}});
  download('livro-traduzido.pdf',result.pdfBytes,'application/pdf');
  download('livro-inteiro-markdown.zip',result.markdownZip.zipBytes,'application/zip');
  state.status='Livro pronto. Baixei o PDF e o Markdown inteiro em ZIP.';render();const p=$('progress');if(p)p.value=100;
 }catch(e){state.status=`Parou aqui: ${e.message}`;render()}
}
$('back').onclick=()=>go(state.scene-1);
$('next').onclick=()=>state.scene===5?start():go(state.scene+1);
$('language').onchange=e=>{state.target=e.target.value;document.documentElement.lang=e.target.selectedOptions[0].dataset.lang||'pt-BR'};
const detected=(navigator.language||'pt-BR').toLowerCase();
const map={'pt':'português brasileiro','ja':'日本語','en':'English','es':'Español','it':'Italiano','de':'Deutsch','ar':'العربية','zh-tw':'台灣中文','zh':'中文','ko':'한국어','fr':'Français','ru':'Русский','hi':'हिन्दी'};
const found=Object.entries(map).find(([k])=>detected.startsWith(k));
if(found){$('language').value=found[1];state.target=found[1]}
let musicLoaded=false;
function loadMusic(){if(musicLoaded)return;musicLoaded=true;$('music').src='https://www.youtube.com/embed/videoseries?list=OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo&autoplay=1'}
addEventListener('pointerdown',loadMusic,{once:true});setTimeout(loadMusic,3000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
