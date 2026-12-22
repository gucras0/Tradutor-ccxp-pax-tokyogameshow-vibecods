// Catalogo OCR conferido 19/12/2026 + pagina de decisao OCR moderno
// auditada e sanitizada 22/12/2026 (v463). Licenca/peso por fontes
// publicas declaradas; benchmark de terceiros NAO MEDIDO aqui e codigo
// linha a linha das pecas novas NAO LIDO. Regra Moto G15 (4 GB RAM):
// modelo pesado nunca baixa no aparelho sem decisao de tamanho, SHA,
// licenca da versao exata e campo frio; nuvem so com chave da pessoa.
// Nada copiado destes projetos. Candidato != padrao != provado.
export const OCR_CATALOG=[
 {id:'paddleocr',nome:'PP-OCRv5 mobile ONNX',licenca:'Apache-2.0',pesoMB:21.5,motoG15:'candidato-leve',uso:'OCR IA leve livre detector+reconhecedor JP/Latin, download so confirmado, campo NAO PROVADO',estado:'DENTRO-NAO-PROVADO-G15'},
 {id:'ppocrv6-small',nome:'PP-OCRv6 small (PaddleOCR.js oficial)',licenca:'Apache-2.0',pesoMB:31.2,motoG15:'experimento-chave-nomeada',chave:'ppocrv6-small',uso:'atualizacao natural do v5 com japones, atras de chave nomeada, comparar mesma pagina; SHA/licenca exata antes de ligar',estado:'NAO-PROVADO-G15'},
 {id:'ppocrv6-manga',nome:'PP-OCRv6_manga (Kellenok)',licenca:'Apache-2.0 declarado',pesoMB:11.6,motoG15:'experimento-chave-nomeada',chave:'ppocrv6-manga',uso:'experimento FP16 atras de chave, proveniencia Manga109-s registrar',estado:'NAO-PROVADO-G15'},
 {id:'ppocrv6-tiny',nome:'PP-OCRv6 tiny',licenca:'Apache-2.0',pesoMB:6.3,motoG15:'nao-integrar',uso:'sem japones: nao serve para manga japones',estado:'RECUSADO-SEM-JAPONES'},
 {id:'baberu-ocr',nome:'Baberu OCR',licenca:'Apache-2.0',pesoMB:122,motoG15:'candidato-pesado-confirmado',uso:'leitor de balao recortado JP/ZH/EN vertical/furigana/onomatopeia; decisao de tamanho do Gustavo pendente, laco de decodificacao portar, nunca em regiao vazia, nunca libera Pronto sozinho',estado:'CANDIDATO-1-NAO-PROVADO-G15'},
 {id:'manga-ocr-q8',nome:'manga-ocr q8',licenca:'Apache-2.0',pesoMB:117,motoG15:'candidato-pesado-confirmado',uso:'substituido na fila pelo Baberu como candidato preferido; registro mantido, decisao/prova pendentes',estado:'SUBSTITUIDO-NA-FILA-NAO-PROVADO'},
 {id:'rt-detr-int8',nome:'RT-DETR int8 detector balao/texto',licenca:'Apache-2.0 declarado',pesoMB:11.1,motoG15:'experimento-chave-nomeada',chave:'rt-detr-int8',uso:'alimentar quadradinhos atras de chave, SHA/licenca/proveniencia antes de ligar',estado:'NAO-PROVADO-G15'},
 {id:'libre-manga',nome:'Libre Manga Translator',licenca:'AGPL-3.0-or-later (codigo; pesos licenca propria)',pesoMB:null,motoG15:'ideia-copiar-com-credito',uso:'ideias: orientacao por perfil de tinta e segunda tentativa contraste/margem; ler codigo exato, credito AGPL, teste vermelho-verde, valores 0,7/0,75 deles NAO MEDIDOS',estado:'CONFERIDO-FAQ-CODIGO-NAO-LIDO'},
 {id:'ndlocr-lite',nome:'NDLOCR-Lite navegador',licenca:'CC BY 4.0 (layout DINOv3 restrito a conferir)',pesoMB:154,motoG15:'atras-na-fila',uso:'documento japones impresso vertical/horizontal; atras de Baberu e PP-OCRv6',estado:'NAO-PROVADO-G15'},
 {id:'fable',nome:'Claude Fable (Anthropic)',licenca:'fechado, API paga',pesoMB:null,motoG15:'fora-do-aparelho',uso:'catalogo visao com chave da pessoa e teto; nao existe Fable OCR livre nas buscas; preco oficial NAO CONFERIDO',estado:'CATALOGO-CHAVE-DA-PESSOA'},
 {id:'pxpipe',nome:'pxpipe (teamchong)',licenca:'MIT',pesoMB:null,motoG15:'nao-e-motor',uso:'economia de token para agente de codigo, nao OCR de manga; ideia Sala/Fix My Code, codigo NAO LIDO',estado:'NAO-E-MOTOR'},
 {id:'dots-ocr',nome:'dots.ocr / dots.mocr',licenca:'MIT (termos adicionais)',pesoMB:6100,motoG15:'fora-do-aparelho',uso:'documento/layout via nuvem da pessoa'},
 {id:'paddleocr-vl',nome:'PaddleOCR-VL',licenca:'Apache-2.0',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 0,9B via nuvem/endpoint da pessoa, nunca download no celular'},
 {id:'glm-ocr',nome:'GLM-OCR',licenca:'MIT (layout Apache-2.0)',pesoMB:2700,motoG15:'fora-do-aparelho',uso:'documento/campos via nuvem da pessoa'},
 {id:'mineru',nome:'MinerU2.5-Pro',licenca:'Apache-2.0 + termos',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 1,2B via nuvem/endpoint da pessoa'},
 {id:'deepseek-ocr2',nome:'DeepSeek-OCR 2',licenca:'Apache-2.0',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 3,4B via nuvem/endpoint da pessoa'},
 {id:'olmocr2',nome:'olmOCR-2',licenca:'Apache-2.0',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 8,3B via nuvem/endpoint da pessoa'},
 {id:'unlimited-ocr',nome:'Unlimited-OCR',licenca:'MIT',pesoMB:7700,motoG15:'fora-do-aparelho',uso:'documento longo multipagina via nuvem'},
 {id:'minicpm-ocr',nome:'MiniCPM-OCR',licenca:'Apache-2.0',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 1,3B via nuvem/endpoint da pessoa'},
 {id:'teleocr',nome:'TeleOCR',licenca:'Apache-2.0',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 1,4B via nuvem/endpoint da pessoa'},
 {id:'ovisocr2',nome:'OvisOCR2',licenca:'Apache-2.0',pesoMB:null,motoG15:'fora-do-aparelho',uso:'documento 0,9B via nuvem/endpoint da pessoa'},
 {id:'chandra',nome:'Chandra OCR',licenca:'Apache-2.0 codigo / OpenRAIL-M pesos',pesoMB:10600,motoG15:'fora-do-aparelho',uso:'RECUSADO como peca embutida: pesos restritos; nuvem so com termos conferidos'},
 {id:'surya',nome:'Surya OCR',licenca:'Apache-2.0 codigo / OpenRAIL-M pesos',pesoMB:1400,motoG15:'fora-do-aparelho',uso:'RECUSADO como peca embutida: pesos restritos; nuvem so com termos conferidos'},
 {id:'got-ocr2',nome:'GOT-OCR2.0',licenca:'pesos so pesquisa',pesoMB:null,motoG15:'nao-integrar',uso:'RECUSADO: pesos restritos'},
 {id:'monkeyocr',nome:'MonkeyOCR',licenca:'nao comercial',pesoMB:null,motoG15:'nao-integrar',uso:'RECUSADO: pesos restritos'},
 {id:'hunyuanocr',nome:'HunyuanOCR',licenca:'licenca comunitaria com exclusoes de pais',pesoMB:null,motoG15:'nao-integrar',uso:'RECUSADO: pesos restritos'},
 {id:'ocria-nano',nome:'OCRia-nano-1',licenca:'Open RAIL-M modificada (pesos restritos)',pesoMB:null,motoG15:'nao-integrar',uso:'RECUSADO: concorrente proibido; LiteParse Apache-2.0 so ideia de pipeline local'},
 {id:'opendataloader',nome:'OpenDataLoader PDF',licenca:'Apache-2.0',pesoMB:null,motoG15:'ideia-local',uso:'PDF estruturado Markdown/JSON com caixas; hibrido so pagina complexa'},
 {id:'somark',nome:'SoMark / OXR',licenca:'OXR Open Source License (custom)',pesoMB:4100,motoG15:'fora-do-aparelho',uso:'documento via nuvem, licenca custom conferir antes'},
 {id:'koharu',nome:'Koharu',licenca:'MIT ou Apache-2.0 (dual, conferir versao)',pesoMB:null,motoG15:'ideia-manga',uso:'pipeline manga deteccao/OCR/inpainting/traducao, modelos separados pesados'},
];
// Ordem de aplicacao da pagina de decisao: prova antes de padrao.
// Nenhum passo aqui liga download nem fecha ticket.
export const OCR_DECISAO={
 data:'2026-12-22', escopo:'estudo auditado; nada novo baixado, copiado ou medido no G15',
 roadmap:[
  {passo:1,titulo:'Campo frio do que ja esta dentro',detalhe:'PP-OCRv5, hash, quadradinhos; Gustavo bem, celular frio, sem limpar nada.'},
  {passo:2,titulo:'Chave nomeada PP-OCRv6',detalhe:'v5 x v6_manga x v6 small mesma pagina; SHA/licenca antes de ligar.'},
  {passo:3,titulo:'Ideias do Libre',detalhe:'tinta + segunda tentativa; credito AGPL; teste vermelho-verde.'},
  {passo:4,titulo:'Baberu 122 MB leitor de balao pesado',detalhe:'decisao de tamanho do Gustavo; nunca regiao vazia.'},
  {passo:5,titulo:'RT-DETR int8',detalhe:'alimentando quadradinhos.'},
  {passo:6,titulo:'Catalogo pesado',detalhe:'so chave da pessoa e teto; peso restrito nunca embutido.'},
 ],
 criterios:['Moto G15 frio, sem limpar nada','mesma pagina sintetica e amostra local','lidos/perdidos/inventados, vertical/furigana, tempo, memoria, calor','CTC leve primeiro; generativo so confirmado com marca de duvida','SHA-256, licenca exata, origem, tamanho e credito antes de ligar'],
 naoProvado:['campo/qualidade/tempo/calor/memoria de peca nova no Moto G15: NAO MEDIDOS','codigo linha a linha Baberu/PaddleOCR.js/Libre novas: NAO LIDO','reel Fable OCR: NAO LIDO','preco oficial Fable: NAO CONFERIDO','nenhum ticket fecha com pesquisa'],
};
// Trava honesta: catalogo nao baixa. So o PP-OCRv5 ja ligado tem
// caminho proprio com confirmacao de tamanho em ocr-ia-leve.js.
export function ocrDownloadDecision(id){
 const x=OCR_CATALOG.find(e=>e.id===id);
 if(!x) return {permitido:false,motivo:'peca desconhecida no catalogo OCR'};
 if(x.id==='paddleocr') return {permitido:false,motivo:'so pelo caminho ja ligado com confirmacao de tamanho (~21,5 MB); catalogo nao baixa'};
 if(x.motoG15==='nao-e-motor') return {permitido:false,motivo:'nao e motor de OCR de manga'};
 if(x.motoG15==='nao-integrar') return {permitido:false,motivo:'recusado: licenca/peso restrito ou sem japones'};
 if(x.motoG15==='fora-do-aparelho') return {permitido:false,motivo:'fora do aparelho: so nuvem/endpoint com chave da pessoa e teto'};
 if(x.id==='baberu-ocr') return {permitido:false,motivo:'decisao de tamanho (122 MB) do Gustavo + SHA/licenca exata + campo frio G15 pendentes'};
 return {permitido:false,motivo:'experimento atras de chave: SHA/licenca exata e campo frio G15 pendentes'};
}
export function chooseOcrEngine({ramGB=4,manga=false}={}){
 const candidatos=OCR_CATALOG.filter(x=>x.motoG15==='candidato-leve').map(x=>x.id);
 const experimentos=OCR_CATALOG.filter(x=>x.motoG15==='experimento-chave-nomeada').map(x=>x.id);
 return{local:'tesseract-local',candidatos,experimentos,baixarAgora:[],
  nuvemComChaveDaPessoa:['glm-ocr','dots-ocr','unlimited-ocr','fable'],
  motivo:`${ramGB} GB de RAM: OCR local leve agora; modelo pesado nao baixa no aparelho${manga?'; manga usa visao da IA da pessoa + OCR local de reserva':''}`};
}
