# Documentação — Tradutor de Livros RPG

Aqui está tudo explicado, organizado por pergunta. O manifesto e a
introdução dos READMEs não moram aqui e não foram mexidos: esta pasta é
o manual, não a história.

## Quero usar

1. **Primeira página, KISS:** upload do livro → glossário e referências
   (opcional, eles mandam nos termos) → sua chave de API → língua →
   um botão amarelo, **“Traduzir — o livro sai na outra língua”**.
   O tipo sai do arquivo: PDF é livro, CBZ/imagem é mangá, SRT/VTT/ASS
   é legenda. Todo o resto mora em **“Mais opções”**.
2. **Chave de API:** Gemini, Claude, ChatGPT, **IBM Watson
   (watsonx.ai)**, **NVIDIA** ou Muse no seletor da primeira página. O Watson pede
   também o **Project ID** do projeto watsonx — o campo abre só quando
   ele é escolhido. Chave e Project ID ficam só na aba, nunca são
   guardados nem enviados para o site; vão direto do navegador para a
   IA escolhida (no Watson, a chave troca por token IAM da IBM).
3. **Passo a passo e estado do projeto:** [ROADMAP.md](ROADMAP.md).
4. **Cada função, uma por uma, sem historinha:** a página
   `funcionalidades.html` no site (botão da união soviética) e o
   [guia da comunidade](especificacao.md#guia-da-comunidade--cada-detalhe-sem-juridiquês)
   dentro da especificação.

## Quero entender como funciona

- **[especificacao.md](especificacao.md)** — o produto inteiro: ideia,
  método Savage Worlds/SWADE que vai dentro (glossário mandando, termo
  não se inventa, página por página), fluxo, tipos (livro, mangá,
  comic, legenda, Aprender), biblioteca local, memória de tradução,
  loop verificar-corrigir, tela dos agentes, quadro de partes,
  exportações, audiolivro, música, estatísticas, limites honestos.
  A primeira metade é a especificação original; o guia da comunidade,
  no fim, é o estado atual explicado para quem usa.
- **[privacidade-lgpd.md](privacidade-lgpd.md)** — o que acontece com
  livro, chave, biblioteca, memória e estatísticas, em português
  claro, com base legal, registro das operações e seus direitos.
  Não substitui o jurídico.
- **[ROADMAP.md](ROADMAP.md)** — onde o projeto está, teste da
  comunidade, tickets e o que vem depois. O que está fora, está fora
  dito na cara.

## Quero programar em cima

- **[API.md](API.md)** — módulo JavaScript, iframe com `postMessage`
  e REST via Worker: preparar partes, prompts com glossário,
  conferência, uniformização, loop verificar-corrigir, diagramação e
  exportação. A API não guarda livro nem chave e não traduz sozinha:
  quem traduz é a IA de quem usa, com a chave dela — inclusive IBM
  Watson (`provider: 'watson'` + `projectId`) e NVIDIA
  (`provider: 'nvidia'`, chave `nvapi-` do build.nvidia.com).
- **[../CHANGELOG.md](../CHANGELOG.md)** — cada versão, o que mudou e
  por quê, com cache e service worker de cada entrega.
- **Testes:** `tests/*.test.mjs`, um arquivo por comportamento,
  rodando com `node tests/<nome>.test.mjs` — incluindo
  `tests/watson-ibm.test.mjs` (token IAM, Project ID, campo só com
  Watson) e `tests/nvidia.test.mjs` (endpoint, modelo, chave só na aba) e a suíte sintética de ponta a ponta.

## Regras que valem em todo documento

- Livro oficial traduzido e glossário mandam na terminologia; em
  conflito, o livro vence. Termo sem fonte é provisório, nunca
  inventado como oficial.
- Só upload do arquivo que a pessoa tem. Nada de baixar livro
  protegido de biblioteca pirata, Scribd, Soulseek ou afins.
- Chave de API é da pessoa, fica só na aba e nunca aparece em
  documento, log ou estatística.
- Estatística é agregada e anônima, com número cru e atraso dito —
  sem maquiar.
- Se um documento brigar com o site, o site manda e o documento está
  errado: abra um ticket que a gente corrige o documento.
- [x] 🧪 IA Labs — donate for more (canto superior direito) com experimental ON/OFF do Golly ligado leve por padrão; Saber mais na bolha com exemplos de APIs gratuitas (Gemini, Groq, OpenRouter, NVIDIA, Mistral — confira o limite, chave só na aba)


## Referência: EleutherAI Minetester

Ambiente de RL totalmente aberto sobre o Minetest (EleutherAI): https://blog.eleuther.ai/minetester-intro/ — pilha transparente e open-source, API de modding com recompensa relayada ao cliente, sincronização cliente-servidor em lockstep determinístico e operação headless, pensado para pesquisa de alinhamento e interação multi-agente/humano-agente. Aqui é referência, não dependência: o nosso `createMinetesterEnv` (assets/voxel.js, idêntico nos dois sites) implementa essas três ideias leve no navegador — recompensa por bloco/trecho do livro, mesma seed + mesmas ações = mesmo mundo, replay headless sem canvas. Experimental atrás do IA Labs, começando OFF; o site simples funciona primeiro.
