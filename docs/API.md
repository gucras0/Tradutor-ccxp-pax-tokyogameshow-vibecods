# API do Tradutor de Livros RPG

Qualquer software pode usar o Tradutor de três jeitos:

1. **Módulo JavaScript** — para sites, apps web, Electron, Node com o arquivo baixado e outros ambientes JS.
2. **Iframe + `postMessage`** — para outro site embutir o Tradutor e chamar métodos sem acessar o DOM dele.
3. **REST** — Worker publicado na Cloudflare em https://tradutor-livros-rpg-api.guca0.workers.dev (código em `worker/`), mesmos métodos como endpoints HTTP JSON. O GitHub Pages é hospedagem estática e não executa POST; por isso a REST roda nesse Worker.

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
- `extractPdfDocument(fileOrArrayBuffer)` — texto + `pageSizes` + `layoutPages` (geometria, colunas detectadas, arte embutida) + `warnings`
- `exportPdfBook(project)` — diagrama pelo motor único: tamanho original, colunas, arte recolocada, fonte por página; relatório em `project.layoutReport`
- `applyConcordance(texts, glossary)` / `parseJsonArray(raw, expected)`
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

### Worker publicado

Publicado em 06/12/2026 na conta Cloudflare do dono do projeto: **https://tradutor-livros-rpg-api.guca0.workers.dev**. Conferido ao vivo: `GET /v1/info` respondeu `{"ok":true,"api":"tradutor-livros-rpg","version":"1.7.0"}` e `POST /v1/glossary/parse` respondeu o glossário parseado. Não precisa de segredo nem chave: a API não guarda nada.

Para republicar/atualizar (bundle do `worker/worker.mjs` + upload pela API da Cloudflare ou Wrangler):

```bash
git clone https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods.git
cd Tradutor-ccxp-pax-tokyogameshow-vibecods/worker
npx wrangler login    # entra na SUA conta Cloudflare (grátis)
npx wrangler deploy   # publica usando o wrangler.toml desta pasta
curl https://tradutor-livros-rpg-api.guca0.workers.dev/v1/info
```

## Método Savage Worlds na API v1.1

O treinamento da tradução de Savage Worlds virou funções determinísticas:

- `auditGlossary(glossary)` — procedência, conflitos e termos sem fonte.
- `resolveGlossaryConflicts(glossary)` — fonte de maior hierarquia vence; no Savage Worlds, SWADE PT-BR vence glossário colado.
- `findRejectedVariants(project)` — procura variantes rejeitadas, inclusive em caixa alta.
- `uniformizeProject(project)` — substitui variantes proibidas e reconfere as partes.
- `concordanceIssues(text, glossary)` — artigos/pronomes ao redor de termos com gênero informado.
- `structureIssues(part)` — títulos, listas, tabelas, dados e números preservados.
- `englishResidueIssues(text)` — palavras comuns em inglês que sobraram.
- `seamIssues(project)` — marcadores fora de ordem, páginas duplicadas/faltando e parágrafos duplicados entre partes.
- `diagnosePages(pages)` — páginas vazias/curtas/densas e risco de OCR/tabela.
- `alignmentRecord(project)` — página original ligada à parte e ao status.
- `provenanceReport(project)` — de onde veio cada termo e recomendações de conflito.
- `fullAudit(project)` — auditoria completa do projeto.
- `exportProject(project)` / `importProject(text)` — salvar e retomar sem reler o livro.

No site, a seção **5. Método Savage Worlds** expõe auditoria, uniformização, procedência e alinhamento. A seção **6. Exportar e retomar** exporta/importa o projeto JSON.


## Automação completa v1.2

`automateProject(project)` roda a sequência inteira: auditar → uniformizar → auditar novamente → montar um pacote único com auditoria, procedência, alinhamento, relatório e Markdown traduzido. No site, o botão **Rodar automação completa** executa essa sequência e baixa `pacote-automatico-tradutor.md`. Cada etapa do site mostra a cabra anime dançando.


## Login nas IAs e automação de tradução v1.3

A pessoa pode fazer login nas IAs oficiais pelo site: Gemini, Claude, ChatGPT, OpenRouter, DeepSeek, Mistral, Groq, xAI/Grok, Qwen, Kimi e Muse. O site copia o prompt e abre o chat oficial; a senha fica só na IA, nunca no Tradutor. Para automação sem copiar/colar, a pessoa cola a própria chave de API de Gemini, Claude, OpenAI, IBM Watson (watsonx.ai — junto do `projectId` do projeto; a chave da IBM Cloud troca por token IAM no navegador e o chat vai para `us-south.ml.cloud.ibm.com`, modelo padrão `ibm/granite-3-3-8b-instruct`), OpenRouter, DeepSeek, Mistral, Groq, xAI ou endpoint compatível com OpenAI. `automateTranslation(project, options)` traduz as partes pendentes, confere cada uma, uniformiza, roda o loop verificar-corrigir (`verifyFixLoop(project, options)`: audita, corrige local grátis, chama a IA só nas partes com problema até passar ou bater `maxFixRounds`, padrão 2) e monta o pacote final. A chave é usada direto do navegador para a IA escolhida e, se a pessoa marcar, fica só na sessão do navegador.


## Modo simples v1.4

O fluxo simples é: logar na IA, colocar os PDFs e apertar **Fazer o livro**. O site lê o PDF original, lê o PDF oficial traduzido quando houver, monta o glossário só da fonte oficial, traduz todas as partes com a IA escolhida, audita, uniformiza e baixa `livro-traduzido.pdf` página por página em duas colunas, junto do pacote de conferência. Sem chave de API, o login no chat continua disponível no modo copiar/colar.


## Markdown inteiro e capítulos em ZIP v1.5

`splitMarkdownChapters(project)` tira o Markdown inteiro e divide por capítulos usando títulos principais e títulos de capítulo/parte/introdução/apêndice/índice; se não houver títulos, divide pelas partes traduzidas. `exportMarkdownZip(project)` baixa um `.zip` com `livro-inteiro.md`, pasta `capitulos/` com um `.md` por capítulo, relatório, procedência, alinhamento e projeto JSON. No modo simples, a automação completa baixa o PDF do livro e esse ZIP de Markdown automaticamente.

## E a biblioteca local?

Ela não é da API: mora no navegador de quem usa o site. Os livros de referência que a pessoa já subiu ficam salvos no aparelho dela, com busca, para reusar na próxima tradução sem subir tudo de novo. Nada disso passa pelo servidor — se o seu software quiser o mesmo, guarde as referências do seu lado.
