// SRDs de RPG abertos e oficiais como referência (leve, GitHub Pages):
// só link e busca nas fontes oficiais, sem copiar livro protegido.
// Hierarquia: livro oficial traduzido e glossário conferido mandam;
// SRD aberto fica abaixo deles. Savage Worlds NÃO tem SRD aberto:
// a Pinnacle só licencia referenciar o sistema (Fan License) e proíbe
// reproduzir o livro de regras — por isso entra só o link da licença.
export const SRD_RANK='Referência SRD aberto oficial — abaixo do livro oficial traduzido e do glossário conferido. Onde conflitar com eles, vale o livro/glossário.';
export const SRD_CATALOG=[
 {id:'dnd',name:'D&D — SRD 5.2.1 (Wizards of the Coast)',license:'CC BY 4.0',open:true,url:'https://www.dndbeyond.com/srd',terms:'dungeons dragons d&d 5e 5.2 srd wizards'},
 {id:'pathfinder',name:'Pathfinder / Starfinder — regras ORC (Paizo)',license:'ORC',open:true,url:'https://paizo.com/licenses',terms:'pathfinder starfinder paizo orc remaster'},
 {id:'fate',name:'Fate — SRDs oficiais (Evil Hat)',license:'CC BY 3.0',open:true,url:'https://FateRPG.com/official-licensing-fate',terms:'fate core accelerated condensed evil hat'},
 {id:'blades',name:'Blades in the Dark — SRD (One Seven Design)',license:'CC BY 3.0',open:true,url:'https://bladesinthedark.com/index.php/node/33',terms:'blades in the dark forged in the dark john harper'},
 {id:'ironsworn',name:'Ironsworn — SRD (Tomkin Press)',license:'CC BY 4.0',open:true,url:'https://www.ironswornrpg.com/licensing',terms:'ironsworn starforged delve tomkin solo'},
 {id:'cairn',name:'Cairn — SRD (Yochai Gal)',license:'CC BY-SA 4.0',open:true,url:'https://github.com/yochaigal/cairn',terms:'cairn osr yochai gal'},
 {id:'savage',name:'Savage Worlds — sem SRD aberto (Pinnacle)',license:'Fan License: referenciar o sistema, sem reproduzir o livro',open:false,url:'https://peginc.com/licensing/',terms:'savage worlds swade pinnacle peginc'},
];
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// Busca no catálogo: sem consulta, lista tudo; com consulta, filtra por
// sistema/termo e monta busca no site oficial (abre lá, sem raspagem).
export function srdSearchLinks(query=''){
 const q=norm(query).trim();
 return SRD_CATALOG
  .filter(e=>!q||norm(`${e.name} ${e.terms}`).includes(q)||q.split(/\s+/).some(w=>w.length>2&&norm(e.terms).includes(w)))
  .map(e=>({...e,searchUrl:q?`https://duckduckgo.com/?q=${encodeURIComponent(`${query} site:${new URL(e.url).hostname}`)}`:e.url}));
}
export function srdById(id){return SRD_CATALOG.find(e=>e.id===id)||null}
// Trecho colado da fonte oficial vira referência da biblioteca/uploads,
// com licença, atribuição e hierarquia escritas no próprio texto.
export function srdReferenceText({id='',text=''}={}){
 const e=srdById(id);
 if(!e)throw new Error('Escolha um SRD do catálogo primeiro.');
 if(!e.open)throw new Error(`${e.name}: não há SRD aberto para copiar. Suba o seu livro oficial como referência — ele manda no glossário.`);
 const lines=String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 if(!lines.length)throw new Error('Cole o trecho copiado da fonte oficial primeiro.');
 const header=[`# Referência SRD: ${e.name}`,SRD_RANK,`Licença: ${e.license}. Fonte oficial: ${e.url}`,'Atribuição conforme a licença acima; confira o texto na fonte oficial.',''].join('\n');
 return {text:header+lines.map((l,i)=>`[linha ${i+1}] ${l}`).join('\n'),entry:e,lines:lines.length};
}
