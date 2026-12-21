// Catálogo OCR conferido 19/12/2026 (licença/peso por fontes públicas;
// benchmark de terceiros NÃO MEDIDO aqui). Regra Moto G15 (4 GB RAM):
// modelo pesado nunca baixa no aparelho; só candidato leve provado ou
// nuvem com chave da própria pessoa. Nada copiado destes projetos.
export const OCR_CATALOG=[
 {id:'dots-ocr',nome:'dots.ocr',licenca:'MIT (termos adicionais)',pesoMB:6100,motoG15:'fora-do-aparelho',uso:'documento/layout via nuvem da pessoa'},
 {id:'paddleocr',nome:'PP-OCRv5 mobile ONNX',licenca:'Apache-2.0',pesoMB:21.5,motoG15:'candidato-leve',uso:'OCR IA leve livre detector+reconhecedor JP/Latin, download so confirmado, campo NAO PROVADO'},
 {id:'ocria-nano',nome:'OCRia-nano-1',licenca:'Open RAIL-M modificada (pesos restritos)',pesoMB:null,motoG15:'nao-integrar',uso:'RECUSADO: concorrente proibido; LiteParse Apache-2.0 so ideia de pipeline local'},
 {id:'chandra',nome:'Chandra OCR',licenca:'Apache-2.0 código / OpenRAIL-M pesos',pesoMB:10600,motoG15:'fora-do-aparelho',uso:'manuscrito/scan difícil via nuvem, licença de pesos restrita'},
 {id:'opendataloader',nome:'OpenDataLoader PDF',licenca:'Apache-2.0',pesoMB:null,motoG15:'ideia-local',uso:'PDF estruturado Markdown/JSON com caixas; híbrido só página complexa'},
 {id:'libre-manga',nome:'Libre Manga',licenca:'NAO-CONFERIDA',pesoMB:null,motoG15:'nao-integrar',uso:'projeto não identificado com segurança',estado:'NAO-IDENTIFICADO'},
 {id:'glm-ocr',nome:'GLM-OCR',licenca:'MIT (layout Apache-2.0)',pesoMB:2700,motoG15:'fora-do-aparelho',uso:'documento/campos via nuvem da pessoa'},
 {id:'unlimited-ocr',nome:'Unlimited-OCR',licenca:'MIT',pesoMB:7700,motoG15:'fora-do-aparelho',uso:'documento longo multipágina via nuvem'},
 {id:'somark',nome:'SoMark / OXR',licenca:'OXR Open Source License (custom)',pesoMB:4100,motoG15:'fora-do-aparelho',uso:'documento via nuvem, licença custom conferir antes'},
 {id:'surya',nome:'Surya OCR',licenca:'Apache-2.0 código / OpenRAIL-M pesos',pesoMB:1400,motoG15:'fora-do-aparelho',uso:'layout/ordem/tabela via nuvem, pesos restritos'},
 {id:'koharu',nome:'Koharu',licenca:'MIT ou Apache-2.0 (dual, conferir versão)',pesoMB:null,motoG15:'ideia-manga',uso:'pipeline mangá detecção/OCR/inpainting/tradução, modelos separados pesados'},
];
export function chooseOcrEngine({ramGB=4,manga=false}={}){
 const candidatos=OCR_CATALOG.filter(x=>x.motoG15==='candidato-leve').map(x=>x.id);
 return{local:'tesseract-local',candidatos,baixarAgora:[],
  nuvemComChaveDaPessoa:['glm-ocr','dots-ocr','unlimited-ocr'],
  motivo:`${ramGB} GB de RAM: OCR local leve agora; modelo pesado não baixa no aparelho${manga?'; mangá usa visão da IA da pessoa + OCR local de reserva':''}`};
}
