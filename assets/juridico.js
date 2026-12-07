// Referência jurídica brasileira pública (tipo Jurídico Open, leve no
// GitHub Pages): busca nas fontes oficiais e artigo colado vira
// referência verificável, com linhas numeradas. Hierarquia clara:
// livro oficial e glossário mandam; legislação pública é referência
// abaixo deles, nunca acima. Não é aconselhamento jurídico.
export const LEGAL_RANK='Referência jurídica pública — abaixo do livro oficial e do glossário. Onde conflitar com o livro oficial traduzido ou com o glossário conferido, vale o livro/glossário.';
export const KNOWN_LAWS=[
 {name:'Constituição Federal de 1988',urn:'urn:lex:br:federal:constituicao:1988-10-05;1988'},
 {name:'LGPD — Lei nº 13.709/2018',urn:'urn:lex:br:federal:lei:2018-08-14;13709'},
 {name:'Marco Civil da Internet — Lei nº 12.965/2014',urn:'urn:lex:br:federal:lei:2014-04-23;12965'},
 {name:'Direitos Autorais — Lei nº 9.610/1998',urn:'urn:lex:br:federal:lei:1998-02-19;9610'},
 {name:'Código de Defesa do Consumidor — Lei nº 8.078/1990',urn:'urn:lex:br:federal:lei:1990-09-11;8078'},
 {name:'Código Civil — Lei nº 10.406/2002',urn:'urn:lex:br:federal:lei:2002-01-10;10406'},
];
export const lexmlUrl=urn=>`https://www.lexml.gov.br/urn/${urn}`;
// Busca nas fontes oficiais públicas (abre no site oficial, sem raspagem
// de sistema restrito e sem fingir que buscou por dentro).
export function legalSearchLinks(query){
 const q=encodeURIComponent(String(query||'').trim());
 return [
  {name:'LexML (Senado) — legislação federal, estadual e municipal',url:`https://www.lexml.gov.br/busca/search?query=${q}`},
  {name:'Planalto — legislação federal compilada',url:`https://www.planalto.gov.br/ccivil_03/legislacao/legislacao.htm`},
  {name:'Senado — normas e legislação',url:`https://www25.senado.leg.br/web/atividade/legislacao`},
  {name:'Câmara — legislação e proposições',url:`https://www.camara.leg.br/legislacao/`},
 ].map(link=>({...link,query:String(query||'').trim()}));
}
// Artigo/linha verificável: detecta "Art. N" e numera as linhas, para a
// citação apontar artigo e linha exatos do texto colado da fonte oficial.
export function parseLegalArticle(text){
 const lines=String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const articles=[];
 let current=null;
 lines.forEach((line,i)=>{
  const m=line.match(/^Art\.?\s*(\d+[ºo°]?(?:-[A-Z])?)/i);
  if(m){current={article:m[1],startLine:i+1,lines:[line]};articles.push(current)}
  else if(current)current.lines.push(line);
 });
 return {lines:lines.map((line,i)=>({n:i+1,line})),articles};
}
export function legalCitation({law='',article='',line=null,url=''}={}){
 return [law,article?`art. ${article}`:'',line?`linha ${line}`:'',url].filter(Boolean).join(', ');
}
// Vira referência da biblioteca/barra de uploads, com a hierarquia escrita
// no próprio texto para a IA não promover lei pública acima do glossário.
export function legalReferenceText({law='',url='',text=''}={}){
 const parsed=parseLegalArticle(text);
 const header=[
  `# Referência jurídica: ${law||'legislação brasileira pública'}`,
  LEGAL_RANK,
  url?`Fonte oficial: ${url}`:'Fonte: texto colado pela pessoa a partir de fonte oficial pública.',
  'Citação verificável: use artigo e linha numerada abaixo.',
  '',
 ].join('\n');
 const body=parsed.lines.map(({n,line})=>`[linha ${n}] ${line}`).join('\n');
 return {text:header+body,articles:parsed.articles,lines:parsed.lines.length};
}
