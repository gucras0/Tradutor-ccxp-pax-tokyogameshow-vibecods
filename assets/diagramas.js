// Diagramas do Aprender: o mapa de conceitos e o fluxo do livro viram
// imagem bonita para guardar, imprimir ou mostrar — SVG (vetor, leve) e
// PNG (foto do diagrama). Tudo gerado neste aparelho, sem servidor e sem
// gastar IA: os nós vêm do grafo local e dos passos da lição. O diagrama
// não inventa conceito nem termo: desenha só o que já está no grafo, e o
// glossário continua mandando na terminologia.
const clean=s=>String(s||'').trim();
// Texto do livro/da IA nunca vira marcação: escapa & < > " ' e tira
// controle inválido em XML — vale na tela (innerHTML) e no SVG exportado,
// que aberto direto no navegador não pode executar script embutido.
export const escXml=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'')
 .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
// Quebra o título em linhas curtas que cabem na caixa do nó.
export function wrapTitle(title,maxChars=20,maxLines=3){
 const words=clean(title).split(/\s+/).filter(Boolean),lines=[];
 let line='';
 for(const word of words){
  if(line&&`${line} ${word}`.length>maxChars){lines.push(line);line=word}
  else line=line?`${line} ${word}`:word;
  if(lines.length===maxLines)break;
 }
 if(line&&lines.length<maxLines)lines.push(line);
 if(lines.length===maxLines){
  const used=lines.join(' ').split(/\s+/).length;
  if(used<words.length)lines[maxLines-1]=lines[maxLines-1].replace(/…?$/,'…');
 }
 return lines.length?lines:[''];
}
// Nós e ligações a partir do grafo local; sem grafo, usa os passos.
function collect(graph,passos){
 const nodes=(graph?.nodes||[]).filter(n=>clean(n.title))
  .map(n=>({id:n.id||clean(n.title),title:clean(n.title),status:n.status==='aprendido'?'aprendido':'aprendendo'}));
 const byTitle=new Map(nodes.map(n=>[n.title,n]));
 for(const s of passos||[]){
  const title=clean(s?.titulo);
  if(title&&!byTitle.has(title)){const node={id:`passo-${nodes.length}`,title,status:'aprendendo'};nodes.push(node);byTitle.set(title,node)}
 }
 const ids=new Set(nodes.map(n=>n.id)),edges=[],seen=new Set();
 const add=(from,to,label='')=>{
  if(!ids.has(from)||!ids.has(to)||from===to||seen.has(`${from}>${to}`))return;
  seen.add(`${from}>${to}`);edges.push({from,to,label});
 };
 for(const e of graph?.edges||[])add(e.from,e.to);
 // Fluxo da lição: passo segue passo; pré-requisito vira ligação nomeada.
 const steps=(passos||[]).map(s=>byTitle.get(clean(s?.titulo))).filter(Boolean);
 steps.forEach((node,i)=>{
  if(i>0)add(steps[i-1].id,node.id);
  const pre=byTitle.get(clean(passos[i]?.preRequisito));
  if(pre)add(pre.id,node.id,'antes');
 });
 return {nodes,edges};
}
const BOX_W=168,BOX_H=58;
// Mapa: conceitos em volta do tema, em anéis quando são muitos.
function layoutMap(nodes){
 const perRing=8,rings=Math.max(1,Math.ceil(nodes.length/perRing));
 const radius=170+(rings-1)*150,size=Math.max(560,radius*2+BOX_W+40);
 const cx=size/2,cy=size/2;
 nodes.forEach((node,i)=>{
  const ring=Math.floor(i/perRing),inRing=Math.min(perRing,nodes.length-ring*perRing);
  const angle=2*Math.PI*(i%perRing)/Math.max(1,inRing)-Math.PI/2+ring*0.39;
  const r=nodes.length===1?0:150+ring*150;
  node.x=Math.round(cx+r*Math.cos(angle)-BOX_W/2);
  node.y=Math.round(cy+r*Math.sin(angle)-BOX_H/2);
 });
 return {width:size,height:size,center:{x:cx,y:cy}};
}
// Fluxo: caminho vertical, um conceito depois do outro, bom no retrato.
function layoutFlow(nodes){
 const width=560,gap=42,top=118;
 nodes.forEach((node,i)=>{node.x=(width-BOX_W)/2;node.y=top+i*(BOX_H+gap)});
 return {width,height:top+nodes.length*(BOX_H+gap)+64,center:null};
}
// Monta o diagrama (mapa ou fluxo) pronto para desenhar/exportar.
export function buildDiagram({graph=null,passos=[],topic='',goal='',type='mapa'}={}){
 const {nodes,edges}=collect(graph,passos);
 const flow=type==='fluxo';
 const {width,height,center}=flow?layoutFlow(nodes):layoutMap(nodes);
 return {type:flow?'fluxo':'mapa',nodes,edges,width,height,center,
  title:clean(topic)||'Mapa de conceitos do livro',
  subtitle:clean(goal)||(flow?'Fluxo dos conceitos, na ordem da lição':'Conceitos do livro e como eles se ligam'),
  learned:nodes.filter(n=>n.status==='aprendido').length,total:nodes.length};
}
function nodeSvg(node){
 const lines=wrapTitle(node.title),done=node.status==='aprendido';
 const startY=node.y+BOX_H/2-(lines.length-1)*9+5;
 const text=lines.map((line,i)=>`<text x="${node.x+BOX_W/2}" y="${startY+i*18}" text-anchor="middle" font-size="15" font-weight="600" fill="#2b1d05">${escXml(line)}</text>`).join('');
 return `<g filter="url(#sombra)"><rect x="${node.x}" y="${node.y}" width="${BOX_W}" height="${BOX_H}" rx="16" fill="${done?'#f7d774':'#fffdf4'}" stroke="${done?'#b8860b':'#c9a227'}" stroke-width="2.4"/>`
  +`<circle cx="${node.x+18}" cy="${node.y+18}" r="7" fill="${done?'#b8860b':'#ffffff'}" stroke="#b8860b" stroke-width="2.4"/>${text}</g>`;
}
// SVG standalone bonito: abre em qualquer lugar, imprime sem perder nitidez.
export function diagramSvg(diagram){
 const {nodes,edges,width,height,center,title,subtitle,learned,total,type}=diagram;
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const centerOf=n=>({x:n.x+BOX_W/2,y:n.y+BOX_H/2});
 const links=edges.map(edge=>{
  const a=byId.get(edge.from),b=byId.get(edge.to);if(!a||!b)return '';
  const p=centerOf(a),q=centerOf(b);
  const mx=(p.x+q.x)/2,my=(p.y+q.y)/2-(type==='mapa'?24:0);
  const label=edge.label?`<text x="${mx}" y="${my-6}" text-anchor="middle" font-size="12" fill="#7a5c00">${escXml(edge.label)}</text>`:'';
  return `<path d="M ${p.x} ${p.y} Q ${mx} ${my} ${q.x} ${q.y}" fill="none" stroke="#b8860b" stroke-width="2.2" opacity="0.75" marker-end="url(#seta)"/>${label}`;
 }).join('');
 const hub=center&&total>1?`<g filter="url(#sombra)"><circle cx="${center.x}" cy="${center.y}" r="52" fill="#2b1d05"/>`
  +wrapTitle(title,14,3).map((line,i,all)=>`<text x="${center.x}" y="${center.y-(all.length-1)*9+5+i*18}" text-anchor="middle" font-size="14" font-weight="700" fill="#f7d774">${escXml(line)}</text>`).join('')+'</g>':'';
 const empty=total?'':`<text x="${width/2}" y="${height/2}" text-anchor="middle" font-size="17" fill="#7a5c00">Nenhum conceito ainda — comece a aprender e o diagrama nasce aqui.</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escXml(title)}">`
  +`<defs><linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8df"/><stop offset="1" stop-color="#f3e2ae"/></linearGradient>`
  +`<marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#b8860b"/></marker>`
  +`<filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#7a5c00" flood-opacity="0.28"/></filter></defs>`
  +`<rect width="${width}" height="${height}" fill="url(#fundo)"/>`
  +`<text x="${width/2}" y="42" text-anchor="middle" font-family="Georgia,serif" font-size="27" font-weight="700" fill="#2b1d05">${escXml(title)}</text>`
  +`<text x="${width/2}" y="68" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" fill="#7a5c00">${escXml(subtitle)}${total?` · ${learned}/${total} aprendidos`:''}</text>`
  +`<g font-family="system-ui,sans-serif">${links}${hub}${nodes.map(nodeSvg).join('')}${empty}</g>`
  +`<g font-family="system-ui,sans-serif" font-size="13" fill="#2b1d05"><circle cx="34" cy="${height-30}" r="7" fill="#f7d774" stroke="#b8860b" stroke-width="2.2"/><text x="48" y="${height-25}">aprendido</text>`
  +`<circle cx="140" cy="${height-30}" r="7" fill="#fffdf4" stroke="#b8860b" stroke-width="2.2"/><text x="154" y="${height-25}">aprendendo</text>`
  +`<text x="${width-24}" y="${height-25}" text-anchor="end" fill="#7a5c00">Tradutor de Livros RPG · o livro oficial manda</text></g></svg>`;
}
// PNG a partir do SVG, no aparelho (canvas), em dobro para ficar nítido.
export async function diagramPngBytes(diagram,scale=2){
 const svg=diagramSvg(diagram);
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('Não consegui desenhar o PNG neste navegador. Baixe o SVG.'));img.src=url});
  const canvas=document.createElement('canvas');
  canvas.width=diagram.width*scale;canvas.height=diagram.height*scale;
  const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.drawImage(img,0,0);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('Não consegui gerar o PNG neste navegador. Baixe o SVG.');
  return new Uint8Array(await blob.arrayBuffer());
 }finally{URL.revokeObjectURL(url)}
}
export function diagramFileName(diagram,ext){
 const slug=clean(diagram.title).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'livro';
 return `diagrama-${diagram.type}-${slug}.${ext}`;
}
