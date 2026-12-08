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

A pessoa pode fazer login nas IAs oficiais pelo site: Gemini, Claude, ChatGPT, OpenRouter, DeepSeek, Mistral, Groq, xAI/Grok, Qwen, Kimi e Muse. O site copia o prompt e abre o chat oficial; a senha fica só na IA, nunca no Tradutor. Para automação sem copiar/colar, a pessoa cola a própria chave de API de Gemini, Claude, OpenAI, IBM Watson (watsonx.ai — junto do `projectId` do projeto; a chave da IBM Cloud troca por token IAM no navegador e o chat vai para `us-south.ml.cloud.ibm.com`, modelo padrão `ibm/granite-3-3-8b-instruct`), NVIDIA (chave `nvapi-` do build.nvidia.com, endpoint compatível com OpenAI em `integrate.api.nvidia.com/v1/chat/completions`, modelo padrão `meta/llama-3-3-70b-instruct`), OpenRouter, DeepSeek, Mistral, Groq, xAI ou endpoint compatível com OpenAI. `options.teacher = {provider, apiKey, projectId}` liga a escola de agentes: a aluna (`provider`/`apiKey`) traduz e a professora só corrige no loop verificar-corrigir (e tenta o lote que falhou em mangá/legenda). `automateTranslation(project, options)` traduz as partes pendentes, confere cada uma, uniformiza, roda o loop verificar-corrigir (`verifyFixLoop(project, options)`: audita, corrige local grátis, chama a IA só nas partes com problema até passar ou bater `maxFixRounds`, padrão 2) e monta o pacote final. A chave é usada direto do navegador para a IA escolhida e, se a pessoa marcar, fica só na sessão do navegador.


## Modo simples v1.4

O fluxo simples é: logar na IA, colocar os PDFs e apertar **Fazer o livro**. O site lê o PDF original, lê o PDF oficial traduzido quando houver, monta o glossário só da fonte oficial, traduz todas as partes com a IA escolhida, audita, uniformiza e baixa `livro-traduzido.pdf` página por página em duas colunas, junto do pacote de conferência. Sem chave de API, o login no chat continua disponível no modo copiar/colar.


## Markdown inteiro e capítulos em ZIP v1.5

`splitMarkdownChapters(project)` tira o Markdown inteiro e divide por capítulos usando títulos principais e títulos de capítulo/parte/introdução/apêndice/índice; se não houver títulos, divide pelas partes traduzidas. `exportMarkdownZip(project)` baixa um `.zip` com `livro-inteiro.md`, pasta `capitulos/` com um `.md` por capítulo, relatório, procedência, alinhamento e projeto JSON. No modo simples, a automação completa baixa o PDF do livro e esse ZIP de Markdown automaticamente.

## E a biblioteca local?

Ela não é da API: mora no navegador de quem usa o site. Os livros de referência que a pessoa já subiu ficam salvos no aparelho dela, com busca, para reusar na próxima tradução sem subir tudo de novo. Nada disso passa pelo servidor — se o seu software quiser o mesmo, guarde as referências do seu lado.

## Provedores e o conector universal

O conector universal do Tradutor é uma função só,
`translateWithProvider({ provider, apiKey, projectId, model, endpoint, prompt })`,
com a tabela de provedores em `assets/providers.js`. Toda IA recebe o
mesmo pacote — método, glossário mandando, marcadores de página — e a
resposta passa pela mesma conferência. Trocar de IA é trocar o
`provider`; o resto do site não muda.

| provider | IA | Como autentica | Endpoint | Modelo padrão |
|---|---|---|---|---|
| `gemini` | Google Gemini | chave no cabeçalho `x-goog-api-key` | `generativelanguage.googleapis.com/v1beta` | `gemini-3.5-flash-lite` |
| `claude` | Claude | chave `x-api-key` + acesso direto do navegador | `api.anthropic.com/v1/messages` | `claude-sonnet-4-5` |
| `chatgpt` | ChatGPT / OpenAI | `Authorization: Bearer` | `api.openai.com/v1/chat/completions` | `gpt-4.1-mini` |
| `openrouter`, `deepseek`, `mistral`, `groq`, `xai`, `custom` | compatíveis com OpenAI | `Authorization: Bearer` | endpoint de cada um (ou o seu, em `custom`) | o de cada um |
| `watson` | IBM Watson (watsonx.ai) | chave da IBM Cloud troca por token IAM em `iam.cloud.ibm.com/identity/token`; token em cache só na memória da aba | `us-south.ml.cloud.ibm.com/ml/v1/text/chat?version=2024-03-14` | `ibm/granite-3-3-8b-instruct` |
| `nvidia` | NVIDIA | `Authorization: Bearer` com chave `nvapi-` do build.nvidia.com | `integrate.api.nvidia.com/v1/chat/completions` | `meta/llama-3-3-70b-instruct` |
| `qwen`, `kimi`, `muse` | só login | sem chave: copiar/colar no chat oficial | — | — |

O Watson é o único que pede um campo a mais: o **`projectId`** do
projeto watsonx.ai, junto da chave. Sem ele, a função recusa com erro
explicado antes de chamar a IBM. Região fora de us-south entra pelo
`endpoint` (ex.: `https://eu-de.ml.cloud.ibm.com`). Se o navegador
bloquear a chamada (CORS da IBM ou conexão), o erro diz isso na cara,
sem fingir que traduziu.

### Existe um “conector universal” Google/IBM pronto?

Procuramos. Não existe um produto único com esse nome que rode no
navegador da pessoa e sirva aqui. O que existe é empresarial, com
servidor e contrato:

- **IBM API Connect AI Gateway** — acesso centralizado a watsonx.ai,
  OpenAI e Google Gemini, com governança e limite por token; precisa
  de instância API Connect SaaS. É o mais perto de “universal”:
  https://community.ibm.com/community/user/blogs/jean-paul-tabja/2025/05/14/api-connect-ai-gateway-develop-and-test-an-api
- **IBM App Connect** — conectores prontos de Google Gemini, Google
  Translate e IBM watsonx.ai como nós de fluxo empresarial:
  https://www.ibm.com/docs/en/app-connect/13.0?topic=development-built-in-nodes
- **Conectores de dados do watsonx.ai** — BigQuery, Google Cloud
  Storage e Google Drive como fonte de dados dentro do watsonx, não
  como IA de tradução:
  https://www.ibm.com/docs/en/watsonx-as-a-service?topic=data-connectors
- **Parceria IBM + Google Cloud** — watsonx.data no Google Cloud
  Marketplace e integração dos modelos Gemini ao portfólio IBM em
  andamento; não é um conector que a pessoa cole no navegador:
  https://www.ibm.com/google

Nada disso cabe no GitHub Pages nem no celular da pessoa sem servidor
no meio — e servidor no meio veria a chave e o livro, que é
justamente o que este site não faz. Por isso o conector universal
aqui é o nosso: uma função, uma tabela de provedores, chave da pessoa
direto do navegador para a IA que ela escolheu.

## Adaptador no navegador (labs29)

Uma função (`translateWithProvider`), uma tabela de empresas (`assets/providers.js`), chave direto do navegador pra empresa escolhida. Avaliação honesta: CORS depende da empresa (Anthropic exige o cabeçalho de acesso direto, já enviado; IBM/NVIDIA e outras só confirmam com chave real no Android da comunidade). `content` em lista vira texto. Servidor local: `localhost` funciona da página https; http em IP da rede local é conteúdo misto e o navegador bloqueia — a mensagem diz isso. CSP libera WASM local (`'wasm-unsafe-eval'`) e worker do CDN, mantém object/base/form trancados. CI: `node ci-local.mjs` local = workflow no GitHub (Node 22); o arquivo do workflow sobe pela interface do GitHub.
