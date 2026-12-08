// Fase 7 — pack comunitário: glossário + memória + diagramação num
// JSON leve, sem o PDF protegido. Quem tem o original sobe o livro
// + o pack e gera o próprio PDF sem gastar IA. A memória carrega
// trechos traduzidos: compartilhe só o que você pode compartilhar.
export const PACK_FORMAT='tradutor-pack-v1';
export function exportPatchPack({project=null,glossary=[],segments=[],layout={}}={}){
 return {format:PACK_FORMAT,exportedAt:new Date().toISOString(),
  glossary:(project?.glossary||glossary).map(t=>({original:t.original,translation:t.translation,forbidden:t.forbidden||[],source:t.source||''})),
  segments:(segments||[]).map(s=>({source:s.source,translation:s.translation,target:s.target||'',origin:s.origin||'comunidade'})),
  layout:{profile:layout.profile||'caseira',gutterMm:layout.gutterMm??25,showCreditFooter:layout.showCreditFooter!==false}};
}
export function parsePatchPack(json){
 const d=typeof json==='string'?JSON.parse(json):json;
 if(!d||d.format!==PACK_FORMAT)throw new Error('Arquivo não é um pack do Tradutor.');
 return {glossary:(d.glossary||[]).filter(t=>t?.original&&t?.translation),
  segments:(d.segments||[]).filter(s=>s?.source&&s?.translation).map(s=>({...s,origin:s.origin||'comunidade'})),
  layout:d.layout||{}};
}
export function mergePackGlossary(current=[],pack=[]){
 const by=new Map(current.map(t=>[String(t.original).toLowerCase(),t]));
 for(const t of pack)if(!by.has(String(t.original).toLowerCase()))by.set(String(t.original).toLowerCase(),t);
 return [...by.values()];
}
