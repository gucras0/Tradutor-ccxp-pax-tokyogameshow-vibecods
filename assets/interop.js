// Interoperabilidade CAT: XLIFF 1.2 / TMX 1.4 / TBX — importar e exportar
// memória de tradução e glossário nos formatos que as outras ferramentas
// leem. Tudo no navegador, sem servidor: glossário e memória ficam
// só neste aparelho; TMX/TBX só sai se a pessoa baixar o arquivo.
const nfc=s=>String(s||'').normalize('NFC').replace(/[’‘ʼʻʾ`´]/g,"'");
const esc=s=>nfc(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const unesc=s=>String(s||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
const stripTags=s=>nfc(unesc(String(s||'').replace(/<[^>]+>/g,'')).trim());
export function exportXliff(segments,{sourceLang='en',targetLang='pt-BR'}={}){
 const units=(segments||[]).map((s,i)=>`    <trans-unit id="${i+1}"><source>${esc(s.source)}</source><target>${esc(s.translation)}</target></trans-unit>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<xliff version="1.2" xmlns="urn:oasis:names:tc:xliff:document:1.2">\n  <file original="tradutor" source-language="${esc(sourceLang)}" target-language="${esc(targetLang)}" datatype="plaintext">\n    <body>\n${units}\n    </body>\n  </file>\n</xliff>\n`;
}
export function parseXliff(xml){
 const out=[];
 for(const m of String(xml||'').matchAll(/<trans-unit\b[^>]*>([\s\S]*?)<\/trans-unit>/gi)){
  const source=stripTags((m[1].match(/<source\b[^>]*>([\s\S]*?)<\/source>/i)||[])[1]);
  const translation=stripTags((m[1].match(/<target\b[^>]*>([\s\S]*?)<\/target>/i)||[])[1]);
  if(source&&translation)out.push({source,translation});
 }
 if(!out.length)throw new Error('Nenhum par origem/tradução achado no XLIFF.');
 return out;
}
export function exportTmx(segments,{sourceLang='en',targetLang='pt-BR'}={}){
 const tus=(segments||[]).map(s=>`    <tu><tuv xml:lang="${esc(sourceLang)}"><seg>${esc(s.source)}</seg></tuv><tuv xml:lang="${esc(targetLang)}"><seg>${esc(s.translation)}</seg></tuv></tu>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<tmx version="1.4"><header creationtool="Tradutor de Livros RPG" segtype="paragraph" srclang="${esc(sourceLang)}"/><body>\n${tus}\n</body></tmx>\n`;
}
export function parseTmx(xml){
 const out=[];
 for(const m of String(xml||'').matchAll(/<tu\b[^>]*>([\s\S]*?)<\/tu>/gi)){
  const segs=[...m[1].matchAll(/<seg\b[^>]*>([\s\S]*?)<\/seg>/gi)].map(x=>stripTags(x[1])).filter(Boolean);
  if(segs.length>=2)out.push({source:segs[0],translation:segs[1]});
 }
 if(!out.length)throw new Error('Nenhum par origem/tradução achado no TMX.');
 return out;
}
export function exportTbx(glossary,{sourceLang='en',targetLang='pt-BR'}={}){
 const entries=(glossary||[]).map((t,i)=>`    <termEntry id="c${i+1}"><langSet xml:lang="${esc(sourceLang)}"><tig><term>${esc(t.original)}</term></tig></langSet><langSet xml:lang="${esc(targetLang)}"><tig><term>${esc(t.translation)}</term></tig></langSet></termEntry>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<martif type="TBX" xml:lang="${esc(targetLang)}"><text><body>\n${entries}\n</body></text></martif>\n`;
}
export function parseTbx(xml){
 const out=[];
 for(const m of String(xml||'').matchAll(/<termEntry\b[^>]*>([\s\S]*?)<\/termEntry>/gi)){
  const terms=[...m[1].matchAll(/<term\b[^>]*>([\s\S]*?)<\/term>/gi)].map(x=>stripTags(x[1])).filter(Boolean);
  if(terms.length>=2)out.push({original:terms[0],translation:terms[1],source:'TBX importado'});
 }
 if(!out.length)throw new Error('Nenhum termo achado no TBX.');
 return out;
}
export function parseInterop(filename,text){
 const name=String(filename||'').toLowerCase();
 if(name.endsWith('.xlf')||name.endsWith('.xliff')||/<xliff[\s>]/i.test(text))return {kind:'memoria',segments:parseXliff(text)};
 if(name.endsWith('.tmx')||/<tmx[\s>]/i.test(text))return {kind:'memoria',segments:parseTmx(text)};
 if(name.endsWith('.tbx')||/<martif[\s>]/i.test(text))return {kind:'glossario',glossary:parseTbx(text)};
 throw new Error('Formato não reconhecido: use XLIFF, TMX ou TBX.');
}
