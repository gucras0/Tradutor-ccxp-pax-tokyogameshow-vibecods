// Fechamento v1.1.405 — prioridade absoluta é terminar o Tradutor.
// Complemento leve só entra mapeado à rota própria já existente;
// resto é roadmap e não desvia. Terceiro só com licença compatível,
// crédito e teste; código do Gustavo pode copiar. Nada copiado aqui.
export const COMPLEMENTOS=[
 {id:'pdfmathtranslate',estado:'incorporado-leve',rota:'diagramação: fórmula/gráfico/tabela no lugar + bilíngue lado a lado (Espelho ONU)'},
 {id:'fluentread',estado:'incorporado-leve',rota:'lado a lado PDF/EPUB/DOCX/legenda nas rotas próprias'},
 {id:'mangayomi-mihon',estado:'incorporado-leve',rota:'leitor/biblioteca/direção/backup/offline próprios'},
 {id:'cicada-whisperlivekit',estado:'incorporado-leve',rota:'voz ao vivo/legenda: Web Speech da pessoa, sem modelo pesado'},
 {id:'hy-mt2',estado:'incorporado-leve',rota:'offline opcional gated, nunca download automático'},
 {id:'conversao-leitor',estado:'incorporado-leve',rota:'CBZ/PDF/EPUB/MOBI nas rotas próprias com gate'},
 {id:'tolmach',estado:'incorporado-leve',licenca:'AGPL-3.0',rota:'EPUB/PDF/DOCX/TXT glossário lado a lado; sem Ollama obrigatório no celular, SQLite vira IndexedDB próprio'},
 {id:'translatebooksllms',estado:'incorporado-leve',licenca:'AGPL-3.0',rota:'retomada/checkpoint e OpenRouter com chave da pessoa, rotas próprias'},
 {id:'epub-translator',estado:'incorporado-leve',licenca:'MIT',rota:'EPUB bilíngue/cache nas rotas próprias'},
 {id:'translate-book',estado:'incorporado-leve',licenca:'MIT',rota:'subagentes paralelos com verificador, Swarm próprio'},
 {id:'mvt',estado:'referencia-seguranca',rota:'só referência de segurança, sem integrar'},
 ...['opentoonz','wechaty','livliv','fabric','livecontainer','3d','deepcode','zword']
  .map(id=>({id,estado:'roadmap',rota:'não desviar do fechamento'})),
];
// Hy-MT2-1.8B 1.25-bit: 440 MB, Apache-2.0 conferida 19/12/2026.
// Peso cabe no papel; calor/qualidade no Moto G15 NÃO MEDIDOS.
export function hyMt2Decision({optIn=false,ramGB=4}={}){
 if(!optIn)return{baixar:false,licenca:'Apache-2.0',pesoMB:440,motivo:'opcional: só com escolha explícita da pessoa'};
 return{baixar:false,licenca:'Apache-2.0',pesoMB:440,
  motivo:`440 MB em ${ramGB} GB: calor NÃO MEDIDO no Moto G15; provar em campo frio antes de liberar download`};
}
