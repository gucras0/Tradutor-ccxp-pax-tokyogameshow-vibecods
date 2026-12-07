// Leitor foliate-js opcional e lazy: EPUB/MOBI/CBZ abrem no navegador,
// só baixa a biblioteca quando a pessoa abre um livro. Nada sai do aparelho.
export const READER_ACCEPT='.epub,.mobi,.azw3,.cbz,.fb2';
export const isReaderFile=name=>/\.(epub|mobi|azw3|cbz|fb2)$/i.test(name||'');
export async function openReader(file,mount,{onProgress}={}){
 onProgress?.('Baixando o leitor foliate-js (só desta vez)…');
 await import(/* @vite-ignore */'https://cdn.jsdelivr.net/npm/foliate-js@1.0.1/view.js');
 const view=document.createElement('foliate-view');
 view.style.width='100%';view.style.height='70svh';view.style.display='block';
 mount.replaceChildren(view);
 await view.open(file);
 return view;
}
export const MANGA_OCR_OPTION={label:'OCR mangá especializado (manga-ocr)',peso:'~117 MB de modelo',aviso:'Opcional, nunca padrão: baixa ~117 MB e roda no aparelho. No celular pode demorar; o OCR normal continua sendo o caminho.'};
export async function mangaOcrLocal(imageFile,{onProgress}={}){
 onProgress?.('Baixando o manga-ocr (~117 MB, só desta vez)…');
 const {pipeline}=await import(/* @vite-ignore */'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2');
 const ocr=await pipeline('image-to-text','Xenova/manga-ocr-base');
 const url=URL.createObjectURL(imageFile);
 try{const out=await ocr(url);return out?.[0]?.generated_text||''}
 finally{URL.revokeObjectURL(url)}
}
