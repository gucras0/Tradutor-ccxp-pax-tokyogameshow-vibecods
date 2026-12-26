// SPDX-License-Identifier: AGPL-3.0-only
// Itens 13-22: LaTeX base principal, sem fingir compilador/campo.
export function decidirCargaMotorLatex({motor=null,usuarioConfirmouBytes=false,storageEstimate={},motoresAtivos=[],margemSegurancaBytes=50*1024*1024}={}){
 if(!motor)return{baixar:false,motivo:'motor-nao-configurado',alternativa:'pacote-tex-zip'};
 if(!(motor.bytesTotal>0))return{baixar:false,motivo:'motor-sem-bytes-nomeados',alternativa:'pacote-tex-zip'};
 if(!/^(AGPL-3\.0|MIT|GPL|LPPL)/i.test(motor.licenca||''))return{baixar:false,motivo:`licenca-incompativel:${motor.licenca}`,alternativa:'pacote-tex-zip'};
 if(motoresAtivos.length)return{baixar:false,motivo:`outro-motor-residente:${motoresAtivos.join(',')}`,acao:'descarregar-antes'};
 const livre=storageEstimate.quota?storageEstimate.quota-(storageEstimate.usage||0):null;
 if(livre!==null&&livre<motor.bytesTotal+margemSegurancaBytes)return{baixar:false,motivo:'espaco-insuficiente',alternativa:'pacote-tex-zip'};
 if(!usuarioConfirmouBytes)return{baixar:false,motivo:'aguardando-confirmacao-tamanho',mbConfirmar:+(motor.bytesTotal/1048576).toFixed(1),licenca:motor.licenca,alternativa:'pacote-tex-zip'};
 return{baixar:true,motivo:'autorizado',motorId:motor.id,bytes:motor.bytesTotal,sha256:motor.sha256};
}
const REGRAS=[[/! Undefined control sequence[\s\S]{0,80}?\\([a-zA-Z@]+)/,'comando-desconhecido',m=>`Comando LaTeX desconhecido (\\${m[1]}).`],
[/! LaTeX Error: File `([^']+)' not found/,'arquivo-nao-encontrado',m=>`Arquivo obrigatório ausente: ${m[1]}.`],
[/fontspec Error:.*font "([^"]+)"/i,'fonte-ausente',m=>`Fonte não encontrada: ${m[1]}.`],
[/! Emergency stop/,'parada-emergencia',()=>'Compilação parou de emergência.'],
[/Missing character: There is no ([^\s]+)/,'glifo-ausente-tofu',m=>`Caractere sem desenho na fonte: ${m[1]}.`],
[/Overfull \\[hv]box \(([0-9.]+)pt/,'latex-overflow',m=>`Texto não coube: excesso de ${m[1]}pt.`]];
export function traduzirLogLatexPT(log='',pdfBytesLen=0){const erros=[];let pagina=null;
 String(log).split(/\r?\n/).forEach((l,i)=>{const p=l.match(/\[(\d+)\b/);if(p)pagina=+p[1];
  for(const[rx,codigo,msg]of REGRAS){const m=l.match(rx);if(m&&(codigo!=='latex-overflow'||+m[1]>1))erros.push({codigo,pagina,linhaLog:i+1,mensagemPT:msg(m)});}});
 if(!pdfBytesLen)erros.unshift({codigo:'pdf-vazio',pagina:null,linhaLog:0,mensagemPT:'Nenhum PDF foi produzido; nenhuma página em branco foi entregue.'});
 return{ok:!erros.length,erros,resumoPT:erros.length?`${erros.length} problema(s) impediram o PDF final.`:'Compilação concluída sem erros fatais.'};}
export function planoRetomadaCheckpoint(cp,atual){const mesmo=cp?.hashOriginal&&cp.hashOriginal===atual?.hashOriginal;
 return{pularUpscale:!!(mesmo&&cp.upscaleOk),pularOcrPlano:!!(mesmo&&cp.ocrOk&&cp.planoHash===atual.planoHash),
 pularTraducao:!!(mesmo&&cp.traducaoOk&&cp.planoHash===atual.planoHash),pularTex:!!(mesmo&&cp.texHash&&cp.texHash===atual.texHash)};}
export function avaliarGateQcPdfLatex({paginasEntrada=0,paginasPdf=0,metricasPorPagina=[]}={}){const b=[];
 if(paginasEntrada<5)b.push(`denominador-insuficiente:${paginasEntrada}<5:nao-medido`);
 if(paginasPdf!==paginasEntrada)b.push(`contagem-divergente:entrada=${paginasEntrada}:pdf=${paginasPdf}`);
 if(metricasPorPagina.length!==paginasEntrada)b.push(`metricas-faltando:${metricasPorPagina.length}/${paginasEntrada}`);
 let trad=0,den=0;for(const m of metricasPorPagina){if(!m.sha256)b.push(`p${m.pagina}:sem-hash-raster`);
  for(const[k,label]of[['residuoJaponesBalao','residuo-japones-balao'],['caixaBranca','caixa-branca'],['vazio','balao-vazio'],['corte','texto-cortado'],['fora','texto-fora'],['sobreposicao','sobreposicao'],['duplicacao','duplicacao'],['legendaSobreArte','legenda-sobre-arte']])
   if(m[k]>0)b.push(`p${m.pagina}:${label}:${m[k]}`);
  if(!Number.isFinite(m.coberturaLetraPct))b.push(`p${m.pagina}:cobertura-nao-medida`);
  else if(m.coberturaLetraPct<95)b.push(`p${m.pagina}:cobertura-baixa:${m.coberturaLetraPct}%`);
  trad+=m.traduzidos||0;den+=m.totalTraduziveis||0;}
 const pct=den?trad/den*100:0;if(!den&&metricasPorPagina.length)b.push('traduziveis-sem-denominador:nao-medido');
 if(den&&pct<95)b.push(`traduzidos-abaixo-meta:${pct.toFixed(1)}%<95%`);
 return{pronto:!b.length,status:paginasEntrada<5?'nao-medido':b.length?'bloqueado':'aprovado',pctTraduzidos:+pct.toFixed(1),denominadorTraduziveis:den,bloqueios:b};}
export function calcularPerfilGrafica({origW,origH,trimWMm,trimHMm,bleedMm=3,margemSegMm=5}){const dpi=Math.floor(Math.min(origW/(trimWMm/25.4),origH/(trimHMm/25.4))),k=72/25.4;
 return{trimWMm,trimHMm,bleedMm,margemSegMm,dpiEfetivo:dpi,avisos:dpi<300?[`dpi-abaixo-300:${dpi} DPI (recomendado >= 300 DPI)`]:[],
 boxesBp:{mediaBox:[0,0,(trimWMm+2*bleedMm)*k,(trimHMm+2*bleedMm)*k],trimBox:[bleedMm*k,bleedMm*k,(bleedMm+trimWMm)*k,(bleedMm+trimHMm)*k],
 bleedBox:[0,0,(trimWMm+2*bleedMm)*k,(trimHMm+2*bleedMm)*k]}};}
export const mediana=a=>{const x=a.filter(Number.isFinite).sort((p,q)=>p-q);return x.length?(x.length%2?x[x.length>>1]:(x[x.length/2-1]+x[x.length/2])/2):null;};
export function criarCronometroEtapas(){const e=new Map();return{
 iniciar(nome,total){e.set(nome,{nome,total,amostrasMs:[],inicio:Date.now(),fim:null});},
 registrarAmostra(nome,ms){e.get(nome)?.amostrasMs.push(ms);},finalizar(nome){const x=e.get(nome);if(x)x.fim=Date.now();},
 snapshot(nome){const x=e.get(nome);if(!x)return{etapa:nome,etaMs:null,etaTexto:'calculando…'};
  const feitas=x.amostrasMs.length,restantes=Math.max(0,x.total-feitas),med=feitas>=2?mediana(x.amostrasMs):null,eta=med===null?null:Math.round(med*restantes);
  return{etapa:nome,feitas,total:x.total,medianaMs:med,etaMs:eta,etaTexto:!restantes?'concluindo':eta===null?'calculando…':`~${Math.max(1,Math.round(eta/1000))}s`};},
 relatorioFinal(){return[...e.values()].map(x=>({etapa:x.nome,total:x.total,amostras:x.amostrasMs.length,medianaMs:mediana(x.amostrasMs),totalMs:x.fim?x.fim-x.inicio:null}));}};}
export function relatorioAmbienteFios(){const isolado=!!globalThis.crossOriginIsolated,cores=globalThis.navigator?.hardwareConcurrency||null;
 return{crossOriginIsolated:isolado,sharedArrayBufferUsavel:typeof SharedArrayBuffer==='function'&&isolado,hardwareConcurrency:cores,
 ortNumThreadsPermitido:isolado?Math.min(4,Math.max(1,Math.floor((cores||2)/2))):1};}
export const GATES_LATEX=Object.freeze({G31:'tex-deterministico-escape',G32:'diagramacao-sozinha-latex-ordem-camadas',G33:'pdf-compilado-raster-qc'});
export function linksPublicacao(versao){const b='https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/';
 return{tradutor:`${b}?v=${versao}`,jogo:`${b}tux-math.html`,swarm:`${b}swarm.html`,forja:`${b}forja.html`,
 diario:'https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/blob/main/docs/diario-de-desenvolvimento.md'};}
