// Corpus-v2 (Qwen ordem 4): schema fechado, procedência obrigatória.
// Par sem fonte reprova; campo desconhecido reprova. Sem rede.
import { readFileSync } from 'node:fs';
const TOP=['v','pairs'], PAIR=['id','sourceLang','targetLang','original','translation','provenance'],
  PROV=['source','reference','checkedBy','checkedAt','license'];
const closed=(o,k)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(x=>k.includes(x));
const str=v=>typeof v==='string'&&v.trim().length>0;
export function validateCorpus(c){
  const bad=[];
  if(!closed(c,TOP)) return ['topo fora do schema fechado'];
  if(c.v!==1) bad.push('v != 1');
  if(!Array.isArray(c.pairs)||!c.pairs.length) bad.push('pairs vazio');
  const ids=new Set();
  (c.pairs||[]).forEach((p,i)=>{
    if(!closed(p,PAIR)) bad.push(`par ${i}: chave fora do schema`);
    for(const f of ['id','sourceLang','targetLang','original','translation']) if(!str(p?.[f])) bad.push(`par ${i}: ${f} vazio`);
    if(ids.has(p?.id)) bad.push(`par ${i}: id duplicado`); ids.add(p?.id);
    if(!closed(p?.provenance,PROV)) bad.push(`par ${i}: provenance fora do schema`);
    else for(const f of PROV) if(!str(p.provenance[f])) bad.push(`par ${i}: provenance.${f} vazio (sem fonte não entra)`);
    if(p?.provenance && !/^\d{4}-\d{2}-\d{2}$/.test(p.provenance.checkedAt||'')) bad.push(`par ${i}: checkedAt nao ISO`);
  });
  return bad;
}
if(process.argv[1]?.endsWith('corpus-v2-validate.mjs')){
  const file=process.argv[2]||'corpus-v2/pairs.json';
  const c=JSON.parse(readFileSync(file,'utf8'));
  const bad=validateCorpus(c);
  bad.forEach(b=>console.log('FALHA '+b));
  console.log(bad.length?`corpus-v2 FALHOU: ${bad.length}`:`corpus-v2 ok: ${c.pairs.length} pares com procedência`);
  process.exit(bad.length?1:0);
}
