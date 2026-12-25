# Qwen local em 7 níveis — tutorial simples e completo

Pedido de Gustavo em 25/12/2026: fazer tudo do Qwen e aplicar com
análise externa completa em 7 níveis e tutorial da internet completo,
para entender direito. Este texto separa **fato**, **hipótese**,
**sugestão** e **não medido**. Sugerido não é aprovado nem provado;
quem decide é Gustavo. Nenhum ticket é fechado por IA.

## A ideia em uma frase

O NLLB rascunha a tradução, sai da memória, e o Qwen3 0.6B revisa o
rascunho contra o original. Um motor pesado por vez no Moto G15.
Se a revisão falhar em qualquer conferência, vale o rascunho, com o
motivo escrito no log. O Qwen nunca piora a página em silêncio.

## Nível 1 — Papel do Qwen

- **Fato no código:** Qwen revisa, não decide geometria. Caixa,
  categoria do balão e política de onomatopeia vêm da visão e do
  plano congelado. Balão e onomatopeia são classes diferentes
  (instrução central de Gustavo).
- **Fato:** grupos pequenos (3 regiões no mangá) e contexto curto
  fechado de 512 tokens no aparelho fraco.
- **Licença:** Qwen3 Apache-2.0; NLLB CC-BY-NC-4.0 (não comercial,
  opt-in, decisão de Gustavo registrada); wllama MIT; Tradutor
  AGPL-3.0-only. Pesos fora do repositório, download só com
  confirmação explícita de tamanho.

## Nível 2 — Qual arquivo roda aqui

- **Fato no código:** Qwen3 0.6B **GGUF** Q4_K_M, cerca de 378 MB,
  via wllama no navegador, guardado no OPFS do aparelho, magic GGUF
  conferido, SHA ainda não fixado e nomeado assim.
- **Deriva externa corrigida:** a análise externa falou de build
  ONNX de cerca de 930 MB com Transformers.js e contexto 4K. Isso
  não é o motor deste projeto. Trocar sem prova de licença, peso,
  SHA e campo no G15 não entra.
- **Fato de campo nomeado:** WebGPU parcial com 4 camadas quando há
  adaptador e device; senão CPU 1 fio nomeado. GPU útil e ganho de
  velocidade seguem **não medidos**.

## Nível 3 — Arquitetura no navegador

- Worker próprio (`assets/qwen-gguf-worker.js`): carrega uma vez,
  fica residente durante o lote, descarrega aguardado e confirmado
  antes de outro motor subir.
- Checkpoint entre motores: rascunho gravado antes da troca;
  Retomar não refaz o pronto nem regasta.
- Parar cancela; guardado, chaves, cache e modelo nunca são limpos.

## Nível 4 — Prompt sem pensamento

- **Fato:** Qwen3 vem com pensamento ligado por padrão e escreve
  bloco `<think>` antes da resposta (cartão oficial do modelo).
- **Fato no código:** pensamento desligado por três vias juntas —
  `/no_think` no prompt, `enable_thinking: false` e
  `chat_template_kwargs` — e bloco `<think>` cortado na saída.
- **Hipótese:** pensamento gastaria tokens e tempo e ajudaria a
  cortar a saída num modelo pequeno. Confirmar medindo, não afirmar.

## Nível 5 — Validador: a revisão só entra se provar

Conferências determinísticas em `validarRevisao`
(`assets/nllb-qwen-cascata.js`), aplicadas em 25/12/2026 com teste
vermelho para verde (`tests/qwen-7niveis-validador-1285.test.mjs`):

1. não vazia e não eco da fonte;
2. sem `<think>` nem `/no_think` vazado (`think-vazado`);
3. sem metadado interno tipo `continuity=` ou `weak=`
   (`metadado-vazado`) — foi esse vazamento que apareceu no rodapé
   do campo de 25/12;
4. mesmo número de linhas do rascunho (`linhas-mudaram`);
5. sem resíduo japonês/CJK quando o destino não é CJK;
6. números da fonte preservados, termo de glossário presente;
7. tamanho plausível contra o rascunho;
8. saída cortada por limite de tokens recusada no worker
   (`saida-cortada`, `finish_reason` de comprimento).

Falhou qualquer uma: um retry reforçado nomeando o defeito, teto de
duas tentativas; persistiu, fica o rascunho NLLB com
`quemTrabalhou` e motivo no log. Qwen morto grava erro nomeado,
nunca some calado.

## Nível 6 — Log e checkpoint

- Por grupo: quem trabalhou, runtime (CPU ou WebGPU parcial),
  camadas GPU, tempo, tokens quando o runtime devolve, motivo de
  rejeição e tentativas.
- Checkpoint a cada grupo aceito; Retomar continua do guardado.
- Número sem instrumento sai `null` nomeado, nunca inventado:
  temperatura, pico de memória total e GPU útil são **não medidos**
  sem instrumento no aparelho.

## Nível 7 — Prova no aparelho

- Só o campo de Gustavo, bem e com celular frio, prova página
  limpa. Critério definido antes: detectados por categoria,
  erro de centro, residual zero em balão, cobertura, contorno
  diferença zero, onomatopeia com política e legenda numerada,
  log completo de quem trabalhou.
- Comparar rascunho contra revisão nas páginas dele é o que prova
  se o Qwen melhora a tradução. Até lá, ganho de qualidade é
  **hipótese**.
- Pico de memória e calor: medir sem exigir PC nem campo quente;
  alternativa só no celular é heap quando o navegador entrega,
  tarefas longas, tempo por grupo e checkpoint no ZIP.

## Fontes

- Cartão oficial Qwen3-0.6B (licença Apache-2.0, pensamento padrão,
  `enable_thinking=False`): https://huggingface.co/Qwen/Qwen3-0.6B
- Build ONNX citado pela externa (não usado aqui):
  https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX
- WebGPU no Chrome Android (adaptador pode voltar nulo):
  https://developer.chrome.com/blog/new-in-webgpu-121
- Análise externa em 7 níveis e PDF de tutorial recebidos em
  25/12/2026, autoria externa não nomeada, auditados contra o
  código real; esqueleto de código dela não foi testado e não
  entrou. Fontes dela não conferidas uma a uma saem nomeadas
  **não lidas** além da lista.

## O que segue não provado

Página limpa em campo novo, ganho de qualidade do Qwen sobre o
NLLB, pico de memória, temperatura, GPU útil, SHA do GGUF fixado.
Publicação só com aprovação de Gustavo. Nenhum ticket fechado
nesta rodada/pela IA.

## Atualização 25/12/2026 11:06 — as três opções juntas

Gustavo pediu as três opções numa única análise coerente: desligar
o pensamento no JavaScript, escrever o Web Worker e estruturar o
validador, tudo funcionando no Moto G15, com informação moderna,
provada ou não. A resposta externa colada (autoria não nomeada)
trouxe o formato; aqui ela é conferida contra o motor real deste
projeto, que é **GGUF via wllama**, não ONNX via Transformers.js.
Cada afirmação sai rotulada: **provado na fonte**, **provado no
código**, **hipótese** ou **não lido / não medido**.

### Opção 1 — Desligar o pensamento: três camadas

- **Provado na fonte:** `enable_thinking=False` no template de
  chat desliga o modo e o modelo não gera bloco `<think>`; com
  pensamento ligado, `/think` e `/no_think` alternam por turno,
  mas o bloco pode vir vazio (cartão oficial Qwen3).
- **Não lido:** se o Transformers.js repassa `enable_thinking`.
  Não importa aqui: este projeto não usa Transformers.js no Qwen.
- **Provado no código, camada A:** o worker GGUF manda
  `enable_thinking: false` e `chat_template_kwargs` com
  `enable_thinking: false` e `preserve_thinking: false`.
- **Provado no código, camada B:** `/no_think` entra no prompt de
  revisão e na mensagem do usuário quando falta.
- **Provado no código, camada C (rede de segurança):** bloco
  `<think>...</think>` é cortado na saída do worker e na limpeza;
  se ainda vazar, o validador reprova com `think-vazado` e vale o
  rascunho. Critério: zero bloco de pensamento na página final.

### Opção 2 — Web Worker do Qwen no navegador

- **Provado no código:** worker módulo próprio
  (`assets/qwen-gguf-worker.js`), criado uma vez por lote, modelo
  residente durante o grupo, progresso e fase por mensagens,
  descarregar aguardado e confirmado antes de outro motor subir.
- **Provado no código:** tempo limite por pedido sem progresso e
  teto total da tradução; estourou, o worker é terminado
  (`terminate()`), o erro sai nomeado ("Qwen GGUF timeout nomeado
  sem progresso" / teto total estourado), o guardado fica intacto
  e o fallback é nomeado. Qwen morto nunca some calado.
- **Provado no código:** erro do worker vira rejeição nomeada com
  motivo; Parar cancela pelo mesmo caminho.
- **Deriva externa não aplicada:** esqueleto `llm.worker.js` com
  pipeline ONNX `q4f16` de cerca de 930 MB é sugestão não testada
  para outro motor; trocar sem prova de licença, peso, SHA e
  campo no G15 não entra.

### Opção 3 — Validador de saída estruturado

Um motivo nomeado por reprovação, em `validarRevisao`; falhou,
um retry reforçado nomeando o defeito (teto de duas tentativas),
persistiu, fica o rascunho NLLB com motivo no log:

1. `vazia`, `eco-da-fonte`;
2. `think-vazado` — pensamento ou `/no_think` na saída;
3. `metadado-vazado` — `continuity=`, `weak=` e afins (vazamento
   real do campo de 25/12; regex estreita para não pegar `a=b`
   legítimo da tradução);
4. `linhas-mudaram` — contagem diferente do rascunho;
5. `numeracao-mudou` — rascunho numerado por região exige a mesma
   numeração linha a linha (aplicado 25/12 11:06, teste
   vermelho para verde);
6. `residuo-japones` — kana sobrando em destino não japonês,
   **exceto** onomatopeia com política manter ou desenhada com
   legenda no rodapé, que é desenho intacto (padrão de Gustavo);
7. `residuo-cjk`, `numero-perdido`, `glossario-perdido`;
8. `nao-cabe` — texto não cabe no destino medido, quando o plano
   declara medida (`caben` ou teto de caracteres por linha);
   sem medida declarada, nenhum limite é inventado;
9. `tamanho-implausivel` e saída cortada recusada no worker
   (`saida-cortada` por `finish_reason` de comprimento — aqui o
   corte é provado no runtime, não estimado por contagem).

### Moto G15: o que está provado e o que não está

| Afirmação | Estado |
|---|---|
| Helio G81 Extreme, Mali-G52 MC2, 4 GB, Android 15 | provado na fonte (Motorola) e palavra de Gustavo |
| WebGPU ligado por padrão no Chrome 121+, Android 12+, GPU ARM | provado na fonte |
| Adaptador WebGPU obtido neste aparelho (`arm-bifrost`, 4 camadas) | fato de campo nomeado |
| GPU útil, ganho de velocidade, pico de memória, temperatura | **não medidos** |
| Build ONNX `q4f16` ~930 MB cabe em 4 GB com calor aceitável | **não medido** e fora do motor atual |
| Qwen melhora o rascunho do NLLB | **hipótese** até comparar nas páginas de Gustavo |
| SHA do GGUF fixado | **não** — nomeado não fixado |

Ordem de prova: validador e testes em JavaScript puro primeiro;
depois capacidade e medição no aparelho frio; por último o campo
de Gustavo, bem e com celular frio, que é o único que prova
página limpa. Critérios numéricos de memória, temperatura e
grupos aceitos são de Gustavo, calibrados no aparelho.

Fontes desta atualização: cartão oficial Qwen3-0.6B
(https://huggingface.co/Qwen/Qwen3-0.6B), WebGPU no Chrome
Android (https://developer.chrome.com/blog/new-in-webgpu-121),
especificações moto g15 da Motorola e análise externa colada em
25/12/2026 11:06, autoria não nomeada, fontes dela não conferidas
uma a uma saem nomeadas não lidas. Nenhum ticket fechado nesta
rodada/pela IA; publicação só com aprovação de Gustavo.

## Estudo das fontes e referências sucessivas — 25/12/2026 11:06

Método de Gustavo: artigo lido e resumido, depois as referências
dele, sucessivamente. Só fontes legais, oficiais e abertas.
Sci-Hub pirata não foi usado. O que não foi lido sai nomeado
**NÃO LIDO**; resumo de trecho não vira leitura integral.

### LIDO — Qwen3 oficial
- Cartão Qwen3-0.6B e Quickstart oficial lidos: 0,6B parâmetros
  (0,44B sem embedding), 28 camadas, GQA 16 consultas/8 KV,
  contexto 32.768 no papel, 100+ línguas declaradas, pensamento
  ligado por padrão, `enable_thinking=False` desliga sem bloco
  `<think>`, `/no_think` é chave suave só com pensamento ligado
  e ainda emite bloco vazio. Licença dos modelos: Apache-2.0.
- Relatório técnico Qwen3 (arXiv:2505.09388) lido além da
  introdução: arquitetura, pré-treino em três estágios com
  36 trilhões de tokens e 119 línguas, pós-treino em quatro
  etapas (cold start CoT longo, RL de raciocínio, fusão dos
  modos pensar/não pensar, RL geral) e destilação forte→fraco
  dos modelos pequenos, incluindo o 0.6B. Avaliação multilíngue
  não testa as 119 línguas em tudo e não é benchmark direto de
  tradução; português do 0.6B fica longe dos modelos grandes.
  **NÃO LIDO inteiro:** tabelas finais por língua e referências
  completas. Licença do texto do relatório não verificada;
  pesos Apache-2.0 é outra coisa.
- Referências sucessivas lidas em resumo/trecho, **não integrais**:
  GQA (cache KV menor), SwiGLU (porta SiLU na camada
  feed-forward), RoPE (posição por rotação), RMSNorm
  (normalizar sem recentrar) e BPE/BBPE (pedaços de palavra;
  BBPE cobre qualquer UTF-8 sem desconhecido estrutural).
  São peças de eficiência do motor; nenhuma conserta
  diagramação nem prova ganho no Moto G15.

### LIDO — NLLB oficial
- README fairseq/nllb lido inteiro: 200+ línguas, modelos de
  54,5B MoE até destilado 600M, FLORES-200, LASER3, dados
  públicos/minerados/retrotradução. Código MIT; **pesos
  CC-BY-NC 4.0** (não comercial, com atribuição) — código
  livre não apaga o NC dos pesos. Artigo NLLB
  (arXiv:2207.04672): **LIDO resumo e metadados, NÃO LIDO
  inteiro**; +44% BLEU é número do benchmark deles, não prova
  mangá nem página limpa.

### LIDO — navegador, WebGPU e aparelho
- ONNX citado pela externa lido: exemplo oficial do repositório
  usa Transformers.js `device: "webgpu"`, `dtype: "q4f16"`.
  Não é o motor daqui; GGUF ~378 MB via wllama (MIT, binding
  WebAssembly do llama.cpp MIT) segue o caminho provado.
  Transformers.js: pipeline em worker, progresso por mensagem
  e `dispose()` ao trocar de motor são o padrão documentado.
- MDN WebGPU lido no começo e fim (**miolo NÃO LIDO**): fluxo
  `navigator.gpu` → adapter → device, GPU integrada compartilha
  RAM com CPU, modo core × compatibility, erro de memória GPU
  tem tipo próprio e contexto seguro HTTPS é obrigatório.
  Texto MDN CC BY-SA; código CC0.
- Chrome WebGPU 121/127/146 e troubleshooting lidos: 121 ligou
  por padrão em Android 12+ com GPU Qualcomm/ARM; 127 tratava
  OpenGL ES como experimental com flags/adb; 146 oficializou
  compatibility mode sobre OpenGL ES 3.1. Adapter nulo pode ser
  blocklist de driver ou crash do processo de GPU, não só
  aparelho fraco. Conteúdo Google CC BY 4.0, código Apache-2.0.
- Motorola oficial lido inteiro: Helio G81 Extreme, Mali-G52
  MC2, 4 GB LPDDR4X, Android 15. RAM Boost não é RAM física.
  Página não diz Vulkan/WebGPU; especificação não prova
  adaptador. Material proprietário: citar fato com link, não
  copiar texto.
- Android oficial: `dumpsys meminfo`/PSS e thermal são
  ferramenta de bancada via ADB ou API nativa; página web não
  lê thermal status nem meminfo. Temperatura e pico reais do
  G15 seguem **não medidos** sem instrumento nomeado.

### NÃO LIDO / fila sucessiva
Artigo NLLB inteiro, FLORES-200 e LASER3 em detalhe, XSTS,
GRPO, Belebele, YaRN, tabelas finais do Qwen3, miolo do MDN,
dtype WASM do ONNX e `enable_thinking` repassado pelo
Transformers.js. Entram na fila como NÃO LIDO, sem fingir.

### O que muda no projeto
Nada de motor trocado sem prova. Validador, worker residente,
pensamento desligado em camadas, log nomeando quem trabalhou e
fallback ao rascunho seguem o caminho. Licenças nomeadas:
Qwen Apache-2.0, wllama/llama.cpp MIT, NLLB pesos CC-BY-NC
opt-in decisão de Gustavo, Tradutor AGPL-3.0-only. Ganho de
qualidade, GPU útil, pico de memória e temperatura no G15:
**não medidos**. Só campo de Gustavo bem, celular frio, prova
página limpa. Nenhum ticket fechado nesta rodada/pela IA.

## Lacunas fechadas em 25/12/2026 11:11 — template, geração, licença, arquivo, fios e adapter

Esta seção responde à revisão externa das lacunas. Fato, hipótese,
sugestão e não provado ficam separados. Nada aqui publica versão,
fecha ticket ou prova página limpa; só campo de Gustavo bem, com
celular frio, prova página limpa. Nenhum ticket fechado nesta
rodada/pela IA.

### Template Jinja — lido integral na cópia Unsloth, oficial ainda nomear

- **LIDO integral:** `chat_template.jinja` da cópia
  `unsloth/Qwen3-0.6B`. Com ferramentas, ele monta sistema com
  instruções XML de `<tools>` e `<tool_call>`; sem ferramentas,
  sistema só entra se for a primeira mensagem. Ele procura a
  última pergunta real do usuário ignorando respostas de
  ferramenta no fim. Usuário e sistema fora do começo saem em
  ChatML `<|im_start|>papel ... <|im_end|>`. No histórico do
  assistente, raciocínio de `reasoning_content` ou de
  `<think>...</think>` só é remontado depois da última pergunta,
  e só se for a última mensagem ou se o raciocínio não estiver
  vazio; turnos antigos omitem raciocínio. Chamadas de
  ferramenta saem em XML e papel `tool` é agrupado em
  `<tool_response>` dentro de usuário.
- O ponto decisivo: com `add_generation_prompt`, o prompt termina
  em `<|im_start|>assistant`. Se `enable_thinking` estiver
  definido e falso, o template acrescenta **bloco vazio**
  `<think>\n\n</think>\n\n` no próprio prompt. Ou seja: o bloco
  vazio vai no prompt para o modelo não gerar raciocínio; a
  saída esperada depois disso é o conteúdo final, sem bloco de
  pensamento cheio. Isso corrige a leitura apressada de “sem
  bloco nenhum”: sem bloco cheio na saída, com bloco vazio no
  prompt.
- Se `enable_thinking` for verdadeiro ou não definido nesse
  template, nenhum `<think>` pré-aberto é acrescentado; o modelo
  pode gerar o bloco por conta própria. `/think` e `/no_think`
  não são parseados explicitamente pelo template lido; são
  comportamento do modelo/cartão, chave suave.
- **NÃO LIDO nesta rodada:** o arquivo de template oficial
  `Qwen/Qwen3-0.6B` aberto diretamente e o template embutido no
  GGUF exato baixado no aparelho. Por isso a fonte fica nomeada
  como cópia Unsloth integral, não como “template oficial
  conferido byte a byte”. No código real, o worker já manda
  `enable_thinking: false`, `chat_template_kwargs:
  { enable_thinking: false, preserve_thinking: false }`,
  `/no_think` no prompt, corte de `<think>` e validador
  `think-vazado`. Contagem de blocos think cheios no campo:
  critério 0, ainda a medir no arquivo exato.

### generation_config oficial — lido inteiro, amostragem explícita

- **LIDO inteiro:** `generation_config.json` oficial de
  `Qwen/Qwen3-0.6B`, 239 bytes: `bos_token_id: 151643`,
  `do_sample: true`, `eos_token_id: [151645, 151643]`,
  `pad_token_id: 151643`, `temperature: 0.6`, `top_k: 20`,
  `top_p: 0.95`, `transformers_version: "4.51.0"`.
- Esses são os padrões do modo com pensamento. O cartão oficial
  recomenda, sem pensamento, temperatura 0,7, `top_p` 0,8,
  `top_k` 20 e `min_p` 0, e avisa que ganancioso pode degradar
  ou repetir no modo com pensamento.
- No Tradutor real hoje: worker usa `temperature: 0.2`,
  `top_p: 0.8`, `max_tokens` até 128, contexto 512. Isso é
  escolha do produto para revisão curta com validador e
  fallback ao rascunho NLLB, não herança silenciosa do padrão
  com pensamento. Qualidade dessa amostragem contra 0,7/0,8/20:
  **não medida** em página real; não trocar sem comparação
  rascunho × revisão no mesmo material local.

### LICENSE oficial e licença do GGUF

- **LIDO inteiro:** `LICENSE` oficial de `Qwen/Qwen3-0.6B`:
  Apache License versão 2.0, janeiro de 2004, texto integral,
  apêndice com copyright 2024 Alibaba Cloud. Redistribuir exige
  cópia da licença, aviso visível em arquivo modificado, manter
  avisos de copyright, patente, marca e atribuição, tratar
  NOTICE se existir; sem concessão de marca; sem garantia, “AS
  IS”.
- O repositório GGUF usado no código é
  `unsloth/Qwen3-0.6B-GGUF`, arquivo
  `Qwen3-0.6B-Q4_K_M.gguf`. Metadados de terceiros declaram
  `license: apache-2.0`, modelo base `Qwen/Qwen3-0.6B`,
  derivado quantizado e link para a LICENSE oficial da Qwen.
  Antes de redistribuir peso, o projeto precisa manter
  licença, crédito e origem exata nos documentos; peso não vai
  embutido no site.
- NLLB continua outra peça: código MIT, **pesos CC-BY-NC 4.0**,
  opt-in não comercial, decisão de Gustavo registrada. Licença
  do Qwen não apaga o NC do NLLB.

### Origem GGUF exata, bytes e hash — candidato nomeado, não fixado no código

- No código real hoje: catálogo `qwen3-0.6b-gguf`, origem
  `unsloth/Qwen3-0.6B-GGUF/Qwen3-0.6B-Q4_K_M.gguf`,
  `downloadMB: 378`, `bytesAprox: 378300000`, contexto 512,
  licença Apache-2.0, URL em `resolve/main/...` e
  `sha256: 'nao-fixado-nomeado'`. A revisão é flutuante
  `main`, não fixada. O log nomeia SHA não fixado; magia GGUF,
  bytes e etag são conferidos, mas isso não é hash fixado.
- Fontes de terceiros apontam para esse arquivo Unsloth
  **396.705.472 bytes**, ou seja **378,33 MiB** e **396,7 MB**
  decimais. Isso explica o “378” do código: ele se comporta
  como MiB com nome de MB. As mesmas fontes de terceiros dão
  SHA-256 candidato
  `ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a`
  e revisão do repositório
  `50968a4468ef4233ed78cd7c3de230dd1d61a56b`, criado em
  2025-04-28 e modificado em 2025-06-23.
- **Não fixar ainda só por recorte de terceiro.** Bytes, hash e
  revisão acima são candidato a conferir direto nos metadados
  do Hugging Face ou hashando o arquivo baixado, com teste
  vermelho para verde, antes de entrar no código como pino.
  Outras conversões Q4_K_M têm outros bytes e outro hash; por
  isso origem e revisão importam. Medição sem hash continua
  “arquivo não identificado” e não conta como prova; hash
  mudou, é outro arquivo e medições antigas são de outro
  arquivo.

### COOP/COEP no GitHub Pages e modo de medição multithread

- O Tradutor publicado mora em GitHub Pages. Pesquisa de
  25/12/2026: Pages público em github.com não tem mecanismo
  documentado de cabeçalhos de resposta personalizados; o
  recurso de cabeçalhos é do GitHub Enterprise Server.
  Respostas observadas de Pages trazem CORS `*` e nenhum
  COOP/COEP. Sem `Cross-Origin-Opener-Policy: same-origin` e
  `Cross-Origin-Embedder-Policy: require-corp` ou
  `credentialless`, não há `crossOriginIsolated` nem
  `SharedArrayBuffer` por cabeçalho do servidor.
- Existe gambiarra de service worker que injeta COOP/COEP no
  cliente e recarrega a página. É sugestão a auditar, não
  decisão tomada nem provada no Tradutor: mexe em sub-recurso
  cross-origin, cache e primeira visita. Não entra cega.
- Modo honesto atual: **1 fio** sem isolamento. O plano de
  threads já lê `crossOriginIsolated` e presença de
  `SharedArrayBuffer`; sem os dois, 1 fio nomeado; isolado e
  aparelho fraco, teto 2; pressão medida volta para 1.
- Toda medição futura registra, no mesmo registro: hash e
  bytes do GGUF, contexto, `crossOriginIsolated`,
  `SharedArrayBuffer` disponível ou não, fios pedidos e fios
  reais, camadas de GPU e runtime, temperatura ou `null`
  nomeado sem instrumento. Sem esses campos, número de
  velocidade ou calor não compara com outra rodada.

### Adapter WebGPU nulo — motivo não vem para a página

- Chrome oficial, troubleshooting WebGPU: `navigator.gpu`
  indefinido pode ser versão do Chrome — Android pede 121 ou
  maior — ou contexto não seguro. Adapter nulo, nesta ordem:
  aceleração gráfica desligada; plataforma sem suporte ou
  flag; GPU em blocklist, com `chrome://gpu` podendo mostrar
  “WebGPU has been disabled via blocklist or the command
  line”; nenhuma GPU correspondente às opções passadas;
  nenhuma GPU detectada; processo de GPU caiu várias vezes.
- A página recebe `null`, sem o motivo específico. O motivo
  exato, quando existe, aparece manualmente em `chrome://gpu`.
  Por isso o log registra o que a página sabe: `navigator.gpu`
  presente ou ausente, contexto seguro, opções passadas,
  adapter nulo ou erro de device, informação do adapter quando
  houver e fallback escolhido. Não inventar blocklist como
  causa.
- No worker real já há nomeação: `navigator-gpu-ausente`,
  `adapter-nulo`, `adapter-fallback`, `adapter-obtido`,
  `adapter-erro-nomeado`, device obtido ou não, camadas de GPU
  e `gpu_util` não medido quando sem instrumento. Adapter
  obtido não é GPU útil provada; GPU útil, pico de memória e
  temperatura no Moto G15 seguem **não medidos**.

### Regra de parada das referências — sugestão externa, decisão de Gustavo

- Sugestão externa: ler referência só quando a resposta muda
  decisão de código, licença ou medição; YaRN, GRPO, XSTS e
  Belebele não mudam decisão agora e ficariam adiados.
- Isso **não** substitui sozinho o método de Gustavo: artigo
  lido e resumido, depois as referências dele,
  sucessivamente. A regra de parada é sugestão registrada;
  quem decide parar, adiar ou continuar é Gustavo. Enquanto
  ele não decidir, o que não foi lido continua nomeado
  **NÃO LIDO**, sem fingir leitura e sem travar o conserto da
  página por leitura teórica que não muda código.

### O que continua não provado

Template oficial byte a byte e template embutido no GGUF do
aparelho, hash fixado no código, ganho de qualidade do Qwen
sobre o rascunho NLLB, GPU útil, pico de memória, temperatura,
velocidade multithread no Pages e página limpa em campo novo.
Publicação só com aprovação de Gustavo. Nenhum ticket fechado
nesta rodada/pela IA.
