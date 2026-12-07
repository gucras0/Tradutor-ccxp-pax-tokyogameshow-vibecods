// SRDs de RPG abertos e oficiais como referência (leve, GitHub Pages):
// só link e busca nas fontes oficiais, sem copiar livro protegido.
// Hierarquia: livro oficial traduzido e glossário conferido mandam;
// SRD aberto fica abaixo deles. Savage Worlds e 2d20 NÃO têm SRD aberto de cópia:
// a Pinnacle só licencia referenciar o sistema (Fan License) e proíbe
// reproduzir o livro de regras — por isso entra só o link da licença.
export const SRD_RANK='Referência SRD aberto oficial — abaixo do livro oficial traduzido e do glossário conferido. Onde conflitar com eles, vale o livro/glossário.';
export const SRD_CATALOG=[
 {id:'dnd',name:'D&D — SRD 5.2.1 (Wizards of the Coast)',license:'CC BY 4.0',open:true,url:'https://www.dndbeyond.com/srd',terms:'dungeons dragons d&d 5e 5.2 srd wizards'},
 {id:'pathfinder',name:'Pathfinder / Starfinder — regras ORC (Paizo)',license:'ORC',open:true,url:'https://paizo.com/licenses',terms:'pathfinder starfinder paizo orc remaster'},
 {id:'fate',name:'Fate — SRDs oficiais (Evil Hat)',license:'CC BY 3.0',open:true,url:'https://FateRPG.com/official-licensing-fate',terms:'fate core accelerated condensed evil hat spirit of the century dresden files fate 2.0 fate 3.0 antigo'},
 {id:'blades',name:'Blades in the Dark — SRD (One Seven Design)',license:'CC BY 3.0',open:true,url:'https://bladesinthedark.com/index.php/node/33',terms:'blades in the dark forged in the dark john harper'},
 {id:'ironsworn',name:'Ironsworn — SRD (Tomkin Press)',license:'CC BY 4.0',open:true,url:'https://www.ironswornrpg.com/licensing',terms:'ironsworn starforged delve tomkin solo'},
 {id:'cairn',name:'Cairn — SRD (Yochai Gal)',license:'CC BY-SA 4.0',open:true,url:'https://github.com/yochaigal/cairn',terms:'cairn osr yochai gal'},
 {id:'dnd35',name:'D&D 3.5 — SRD antigo (Wizards of the Coast, arquivo)',license:'OGL 1.0a',open:true,url:'https://olimot.github.io/srd-v3.5/',terms:'dungeons dragons d&d 3.5 3e d20 srd antigo wizards ogl'},
 {id:'d20modern',name:'d20 Modern — SRD antigo (Wizards of the Coast, arquivo)',license:'OGL 1.0a',open:true,url:'https://rpg.alienharmony.com/trinsic/d20-modern-srd.pdf',terms:'d20 modern urban arcana wizards ogl antigo'},
 {id:'pathfinder1',name:'Pathfinder 1e — PRD antigo (Paizo / Archives of Nethys)',license:'OGL 1.0a',open:true,url:'https://aonprd.com/',terms:'pathfinder 1e primeira edicao prd paizo ogl antigo archives nethys'},
 {id:'starfinder1',name:'Starfinder 1e — SRD antigo (Paizo / Archives of Nethys)',license:'OGL 1.0a',open:true,url:'https://aonsrd.com/',terms:'starfinder 1e primeira edicao paizo ogl antigo archives nethys'},
 {id:'opend6',name:'OpenD6 — SRD (West End Games / Purgatory Publishing)',license:'OGL 1.0a',open:true,url:'https://OpenD6.net/srd',terms:'opend6 open d6 west end games d6 system adventure space fantasy'},
 {id:'fudge',name:'Fudge — SRD antigo (Grey Ghost Press)',license:'OGL 1.0a',open:true,url:'https://www.fudgerpg.com/about/about-fudge/fudge-ogl-requirements.html',terms:'fudge grey ghost ogl antigo'},
 {id:'true20',name:'True20 — SRD OGL (Green Ronin, compilação aberta)',license:'OGL 1.0a',open:true,url:'https://true20srd.opengamingnetwork.com/',terms:'true20 green ronin blue rose ogl antigo'},
 {id:'gumshoe',name:'GUMSHOE — SRD (Pelgrane Press)',license:'CC BY 3.0 / OGL',open:true,url:'https://pelgranepress.com/2013/10/24/the-gumshoe-system-reference-document/',terms:'gumshoe pelgrane trail cthulhu nights black agents investigacao'},
 {id:'dungeonworld',name:'Dungeon World — SRD (Sage Kobold Productions)',license:'CC BY 3.0',open:true,url:'https://acodispo.github.io/Dungeon-World-HTML-SRD/',terms:'dungeon world pbta powered apocalypse sage kobold'},
 {id:'traveller',name:'Traveller — SRD Mongoose 1e antigo (arquivo)',license:'OGL 1.0a',open:true,url:'https://orey.github.io/blog/files/divers/Mongoose_Traveller_-_SRD_%28v1.0%29.pdf',terms:'traveller mongoose 1e cepheus ogl antigo ficcao cientifica'},
 {id:'brp',name:'Basic Roleplaying (BRP) — SRD (Chaosium)',license:'BRP Open Game License 1.0',open:true,url:'https://www.chaosium.com/brp-system-reference-document/?setCurrencyId=4',terms:'brp basic roleplaying chaosium runequest call cthulhu percentile d100'},
 {id:'2d20',name:'2d20 — SRD gratuito (Modiphius), sem licença aberta de cópia',license:'World Builders / licença comercial Modiphius: SRD gratuito para referência, sem copiar como aberto',open:false,url:'https://legacy.drivethrurpg.com/browse.php?filters=45568_0_0_0_0&sort=3a',terms:'2d20 modiphius star trek fallout dune conan achtung cthulhu'},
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
