# API do Tradutor de Livros RPG

Qualquer software pode usar o Tradutor de três jeitos:

1. **Módulo JavaScript** — para sites, apps web, Electron, Node com o arquivo baixado e outros ambientes JS.
2. **Iframe + `postMessage`** — para outro site embutir o Tradutor e chamar métodos sem acessar o DOM dele.
3. **REST** — código de Worker pronto em `worker/` para publicar os mesmos métodos como endpoints HTTP JSON. O GitHub Pages é hospedagem estática e não executa POST; por isso a REST precisa desse Worker publicado em um serviço serverless.

Descoberta da API:

- `https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/api/v1/info.json`
- `https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/api/v1/openapi.json`

## 1. Módulo JavaScript

```js
import {
  createProject,
  buildPrompt,
  setTranslation,
  exportMarkdown,
  exportReport,
  extractPdfPages
} from 'https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/api.js';

const pages = await extractPdfPages(pdfFile); // File ou ArrayBuffer, no navegador
const project = createProject({
  pdfName: pdfFile.name,
  pages,
  pagesPerPart: 5,
  glossary: 'Seasoned,Experiente,Calejado,SWADE PT-BR'
});

const prompt = buildPrompt(project.parts[0], project.glossary);
// Envie o prompt para a IA escolhida pelo seu software e receba a tradução.
const { qa } = setTranslation(project, 0, respostaDaIA);
console.log(qa.ok, qa.issues);
console.log(exportMarkdown(project));
console.log(exportReport(project));
```

Métodos exportados:

- `parseGlossary(text)`
- `normalizeGlossary(glossary)`
- `makeParts(pages, pagesPerPart)`
- `buildPrompt(part, glossary, options)`
- `qaTranslation(part, glossary)`
- `createProject({ pages, glossary, pagesPerPart, pdfName })`
- `setTranslation(project, partIndex, translation)`
- `exportMarkdown(project)`
- `exportReport(project)`
- `extractPdfPages(fileOrArrayBuffer)`
- `handleApiMessage(message)`

## 2. Iframe + postMessage

```html
<iframe id="tradutor" src="https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/"></iframe>
<script>
  const frame = document.getElementById('tradutor');
  frame.addEventListener('load', () => {
    frame.contentWindow.postMessage({
      api: 'tradutor-livros-rpg',
      id: 'pedido-1',
      method: 'createProject',
      params: {
        pages: ['Texto da página 1', 'Texto da página 2'],
        pagesPerPart: 1,
        glossary: 'Seasoned,Experiente,Calejado,SWADE PT-BR'
      }
    }, 'https://gucras0.github.io');
  });

  window.addEventListener('message', event => {
    if (event.origin !== 'https://gucras0.github.io') return;
    if (event.data?.api !== 'tradutor-livros-rpg') return;
    console.log(event.data); // { id, ok, result } ou { id, ok:false, error }
  });
</script>
```

Métodos via `postMessage`: `info`, `parseGlossary`, `createProject`, `buildPrompt`, `qaTranslation`, `exportMarkdown` e `exportReport`.

## 3. REST com Worker

O arquivo `worker/worker.mjs` expõe:

- `GET /v1/info`
- `POST /v1/glossary/parse` — `{ "text": "..." }`
- `POST /v1/projects` — `{ "pages": ["..."], "glossary": [], "pagesPerPart": 5, "pdfName": "livro.pdf" }`
- `POST /v1/prompts` — `{ "part": {}, "glossary": [] }`
- `POST /v1/qa` — `{ "part": {}, "glossary": [] }`
- `POST /v1/export/markdown` — `{ "project": {} }`
- `POST /v1/export/report` — `{ "project": {} }`

Todas as respostas são JSON e incluem CORS para uso por outros softwares. A API não guarda livros, não recebe chave de IA e não traduz sozinha: ela prepara partes, prompts, conferência e exportação. A tradução continua vindo da IA escolhida pelo usuário ou pelo software cliente.
