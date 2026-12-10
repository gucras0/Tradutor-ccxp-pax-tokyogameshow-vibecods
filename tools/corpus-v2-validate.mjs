// Corpus-v2 (Qwen ordem 1): schema fechado, procedência obrigatória,
// kind em allowlist (máquina/IA reprova, não entra com rank baixo).
// Par sem fonte, original==tradução, duplicata, fora de ordem ou data
// inválida reprova. Sem rede.
import { readFileSync } from 'node:fs';
const TOP=['v','pairs'], PAIR=['id','sourceLang','targetLang','original','translation','provenance'],
  PROV=['kind','source','reference','checkedBy','checkedAt','license'];
export const CORPUS_KINDS=['livro-oficial','traducao-oficial','repo-agpl','interface','glossario-conferido','documento-publico'];
const closed=(o,k)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(x=>k.includes(x));
const str=v=>typeof v==='string'&&v.trim().length>0;
const realDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&!Number.isNaN(Date.parse(v))&&
  new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function validateCorpus(c){
  const bad=[];
  if(!closed(c,TOP)) return ['topo fora do schema fechado'];
  if(c.v!==2) bad.push('v != 2');
  if(!Array.isArray(c.pairs)||!c.pairs.length) bad.push('pairs vazio');
  const ids=new Set(), seen=new Set(); let prevId='';
  (c.pairs||[]).forEach((p,i)=>{
    if(!closed(p,PAIR)) bad.push(`par ${i}: chave fora do schema`);
    for(const f of ['id','sourceLang','targetLang','original','translation']) if(!str(p?.[f])) bad.push(`par ${i}: ${f} vazio`);
    if(ids.has(p?.id)) bad.push(`par ${i}: id duplicado`); ids.add(p?.id);
    if(str(p?.id)){ if(prevId&&p.id<prevId) bad.push(`par ${i}: fora de ordem por id`); prevId=p.id; }
    const key=[p?.sourceLang,p?.targetLang,String(p?.original||'').trim().toLowerCase()].join('|');
    if(seen.has(key)) bad.push(`par ${i}: original duplicado`); seen.add(key);
    if(str(p?.original)&&str(p?.translation)&&
       p.original.trim().toLowerCase()===p.translation.trim().toLowerCase())
      bad.push(`par ${i}: original == traducao (nao e par)`);
    if(!closed(p?.provenance,PROV)) bad.push(`par ${i}: provenance fora do schema`);
    else { for(const f of PROV) if(!str(p.provenance[f])) bad.push(`par ${i}: provenance.${f} vazio (sem fonte não entra)`);
      if(str(p.provenance.kind)&&!CORPUS_KINDS.includes(p.provenance.kind))
        bad.push(`par ${i}: kind fora da allowlist (maquina/IA nao vira verdade): ${p.provenance.kind}`);
      if(!realDate(p.provenance.checkedAt)) bad.push(`par ${i}: checkedAt nao e data real ISO`); }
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
