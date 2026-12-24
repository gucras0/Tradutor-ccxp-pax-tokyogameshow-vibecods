import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseMangaPage, detectMangaLink, buildCbzFromLink, linkCheckpoint } from '../assets/link-manga.js';
// Fixture sintetica tipo leitor capitulo: lazy data-*, JSON escapado, decoracao fora.
const html=`<title>Capitulo sintetico</title><img src="/logo.png"><div class="reading-content">
<img data-lazy-src="/pages/002.jpg"><source data-srcset="/pages/001.webp 800w">
<script>window.pages=["https:\\/\\/cdn.exemplo.test\\/pages\\/003.jpg","/avatar.png"]</script></div>`;
const p=parseMangaPage(html,'https://exemplo.test/manga/serie/chapter-1');
assert.deepEqual(p.images,['https://exemplo.test/pages/001.webp','https://exemplo.test/pages/002.jpg','https://cdn.exemplo.test/pages/003.jpg']);
const jpg=new Uint8Array([0xff,0xd8,0xff,0xd9]);
let calls=0; const progress=[];
await assert.rejects(buildCbzFromLink({authorized:true,useProxy:false,pages:p.images,fetchImpl:async()=>{calls++; if(calls===2) throw new TypeError('cors'); return {ok:true,status:200,headers:{get:()=>'image/jpeg'},arrayBuffer:async()=>jpg.buffer}},onProgress:x=>progress.push(x),checkpoint:{done:[]}}),e=>e.code==='cors-ou-rede'&&e.checkpoint.done.length===1);
const cp=progress.at(-1).checkpoint; assert.equal(cp.done.length,1);
const out=await buildCbzFromLink({authorized:true,useProxy:false,pages:p.images,checkpoint:cp,fetchImpl:async()=>({ok:true,status:200,headers:{get:()=>'image/jpeg'},arrayBuffer:async()=>jpg.buffer})});
assert.equal(out.pages,3); assert.equal(linkCheckpoint(cp).done.length,1);
const direct=await detectMangaLink('https://exemplo.test/pages/001.jpg',{authorized:true,fetchImpl:async()=>({ok:true,status:200,url:'https://exemplo.test/pages/001.jpg',headers:{get:()=>'image/jpeg'},text:async()=>''})});
assert.equal(direct.images.length,1);
const [index,link]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../assets/link-manga.js',import.meta.url),'utf8')]);
assert.match(index,/id=lm open|id="lm" open/); assert.match(link,/Retomar link/); assert.match(link,/Parar/);
console.log(JSON.stringify({paginas:3,retomar:1,direto:1}));
import { fetchComProxyOptIn, LINK_MANGA_PROXY } from '../assets/link-manga.js';
import worker, { validateProxyUrl } from '../worker/link-manga-worker.mjs';
assert.equal(validateProxyUrl('https://127.0.0.1/x'), null);
let proxied=''; const viaProxy=fetchComProxyOptIn(async url=>{ if(!String(url).startsWith(LINK_MANGA_PROXY)) throw new TypeError('cors'); proxied=url; return {ok:true,status:200,url,headers:{get:n=>n==='x-link-final-url'?'https://exemplo.test/cap':null},text:async()=>'<img src="/001.jpg">',arrayBuffer:async()=>jpg.buffer}; }, true);
const foundProxy=await detectMangaLink('https://exemplo.test/cap',{authorized:true,useProxy:true,fetchImpl:async url=>{ if(!String(url).startsWith(LINK_MANGA_PROXY)) throw new TypeError('cors'); return {ok:true,status:200,url,headers:{get:n=>n==='x-link-final-url'?'https://exemplo.test/cap':'text/html'},text:async()=>'<img src="/001.jpg">',arrayBuffer:async()=>jpg.buffer}; }});
assert.equal(foundProxy.images[0],'https://exemplo.test/001.jpg');
const denied=await worker.fetch(new Request('https://proxy.test/v1/link-manga?url=https%3A%2F%2F127.0.0.1%2Fx',{headers:{Origin:'https://gucras0.github.io'}}));
assert.equal(denied.status,400);
console.log(JSON.stringify({proxyOptIn:true,ssrfBarrado:true}));
// MangaDex API oficial publica, fixture sintetica sem obra real.
const mdFetch=async url=>{ const u=String(url);
 if(u.includes('/feed')) return {ok:true,status:200,url:u,headers:{get:()=>'application/json'},json:async()=>({data:[{id:'223e4567-e89b-12d3-a456-426614174000',attributes:{chapter:'1',title:'Inicio',translatedLanguage:'pt-br',pages:2}}]}),text:async()=>''};
 if(u.includes('/at-home/server/')) return {ok:true,status:200,url:u,headers:{get:()=>'application/json'},json:async()=>({baseUrl:'https://cdn.exemplo.test',chapter:{hash:'hash1',data:['001.jpg','002.jpg'],dataSaver:['001s.jpg']}}),text:async()=>''};
 if(u.includes('/manga/')) return {ok:true,status:200,url:u,headers:{get:()=>'application/json'},json:async()=>({data:{attributes:{title:{en:'Serie Sintetica'}}}}),text:async()=>''};
 return {ok:true,status:200,url:u,headers:{get:()=>'image/jpeg'},arrayBuffer:async()=>jpg.buffer,text:async()=>''}; };
const md=await detectMangaLink('https://mangadex.org/title/123e4567-e89b-12d3-a456-426614174000/serie',{authorized:true,fetchImpl:mdFetch});
assert.equal(md.title,'Serie Sintetica'); assert.equal(md.chapters.length,1); assert.equal(md.chapters[0].apiChapterId,'223e4567-e89b-12d3-a456-426614174000');
const mdOut=await buildCbzFromLink({authorized:true,title:md.title,chapters:md.chapters,fetchImpl:mdFetch});
assert.equal(mdOut.pages,2);
console.log(JSON.stringify({mangadexApi:true,capitulos:1,paginas:2}));
