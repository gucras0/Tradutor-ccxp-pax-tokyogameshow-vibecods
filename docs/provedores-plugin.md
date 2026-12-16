# Provedores como plugin — preparação (docs oficiais, 10/12/2026)

Objetivo: cada empresa vira um plugin pequeno e honesto — detectou a
chave, já entra no rápido daquela empresa, sem botão novo. Este
documento prepara isso com documentação **oficial** de cada empresa.
Nada aqui troca modelo no código sem prova com chave real: modelo
novo pode não existir na conta da pessoa, e erro 400 para o livro
(ticket #17). Troca só depois da sessão de medição
(`docs/medicao-android.md`).

Regras comuns (valem pra todos):

- Saída só tradução (prompt), streaming ligado, glossário só do
  trecho, prefixo fixo primeiro, parte pulada/reusada sem IA.
- Raciocínio interno mínimo/desligado **no formato daquela empresa**
  — campo errado = 400 em todas as partes. Nunca mandar campo de
  raciocínio pra modelo que não raciocina.
- Estimativa antes, gasto real depois (`usage` da resposta).
  Preço só da pessoa ou da tabela oficial citada; sem inventar.
- Livro restrito/só-local/Modo Missão nunca sai, qualquer plugin.
- Erro de rede/CORS desliga o provedor na sessão e gira pra outro
  (1.1.88, tickets #20/#21). 429 corta/pausa (AIMD), sem martelar.
- CORS de navegador **não documentado** na maioria das empresas:
  não assumir que funciona do GitHub Pages; prova é com chave real
  no aparelho. Chave é da pessoa, risco dito na tela.

## Tabela de prova

Estado: **codificado** = já no Tradutor; **doc** = confirmado em doc
oficial, ainda não codificado/provado; **não verificado** = não
assumir. Prova real = sessão no celular com chave da pessoa.

| Empresa | Rápido oficial | Raciocínio mínimo | Cache / usage | Limite / CORS | Estado | Fonte oficial |
|---|---|---|---|---|---|---|
| Google Gemini | gemini-3.5-flash-lite | thinkingLevel MINIMAL (3+); budget 0 (2.5 Flash) | cache implícito (piso 2.048/4.096; nossa âncora ~226 não bate); usageMetadata + cached/thoughts | por projeto/modelo/tier; chave no browser é risco da pessoa | codificado; conta real não provada | ai.google.dev/gemini-api/docs |
| Google Vertex | gemini-3.5-flash-lite | thinking_level MINIMAL | implícito + explícito (TTL 60min) | IAM/OAuth, não é chave simples; CORS não verificado | doc | cloud.google.com/vertex-ai/docs |
| Anthropic Claude | claude-haiku (doc cita haiku-5-5; código usa haiku-4-5) | effort low; budget_tokens só 4.5 | cache_control, read 0,1×; usage cache_read/creation | CORS só com header dangerous-direct-browser-access; ZDR bloqueia | codificado parcial; modelo novo não provado | platform.claude.com/docs |
| OpenAI | doc cita gpt-5.6-luna (código: gpt-4.1-nano) | reasoning_effort none/minimal conforme modelo | cache automático ≥1.024 tokens, prompt_cache_key | doc manda servidor em produção; CORS não verificado | codificado parcial; modelo novo não provado | developers.openai.com/api/docs |
| Azure OpenAI | deployment da pessoa | reasoning_effort minimal/none onde suporta | prompt caching Standard | quota por deployment; CORS não verificado | doc | learn.microsoft.com/azure/ai-services/openai |
| GitHub Models | **aposentado 30/07/2026** segundo doc | — | — | inference API indisponível | **remover/desativar** (pendente) | docs.github.com/en/github-models |
| OpenRouter | slug rápido + provider.sort throughput/latency ou :nitro | reasoning effort none/minimal + exclude (exclude só esconde) | depende do upstream; usage.cost = gasto real | free 50/dia, 20/min; CORS não verificado | doc | openrouter.ai/docs |
| DeepSeek | deepseek-flash (legado chat/reasoner aposentado) | thinking disabled / reasoning_effort none — **ligado por padrão, desligar explícito** | cache disco automático 64 tokens; prompt_cache_hit_tokens | limite atual não verificado | doc; código usa deepseek-chat (revisar) | api-docs.deepseek.com |
| Mistral | ministral-3b/8b-2512 (código: mistral-small-latest) | linha não-raciocínio, sem campo | prompt_cache_key; benefício nos rápidos não verificado | RPS/TPM por org/modelo, 429 | doc | docs.mistral.ai |
| Groq | openai/gpt-oss-20b ou qwen3.8-27b (llama-3.1-8b-instant aposentado segundo doc) | gpt-oss low (sem none); qwen none | cache automático só gpt-oss, 50% desconto | RPM/TPM por tier; retry-after | doc; código usa modelo aposentado (revisar) | console.groq.com/docs |
| xAI Grok | modelo rápido não verificado na doc lida | reasoning_effort low; flagship não desliga | cache prefixo automático, prompt_cache_key | não verificado | doc parcial | docs.grok.com |
| Cerebras | qwen-3.8-27b ou gpt-oss-120b (código: llama3.1-8b) | qwen none (padrão high, setar); gpt-oss low | cache automático + prompt_cache_key opcional | balde duplo TPM; max_completion_tokens pequeno sempre | doc | inference-docs.cerebras.ai |
| SambaNova | gpt-oss-120b (padrão) / gemma-4-31B-it / MiniMax-M3.1-Flash / GLM-5.3 — lista do relay; Llama antigo tomou 400 no campo (#130) | sem campo (não-raciocínio) | cache não verificado | free 20 RPD/modelo; Preview; direto CORS morto, rota relay da Sala (#129) | alinhado ao relay no #130 | docs.sambanova.ai |
| NVIDIA | Riva Translate 4B (tradução, pt-BR) / Nemotron Nano | Riva sem raciocínio; Nemotron /no_think ou reasoning_effort none | cache não verificado no hospedado | trial ~40 RPM, coleta prompt/saída, não produção | codificado com aviso; qualidade não provada | docs.api.nvidia.com/nim |
| Cloudflare Workers AI | llama-3.1-8b-instruct-fp8-fast | instruct, sem campo | cache não verificado | 10.000 Neurons/dia grátis | codificado; conta real não provada | developers.cloudflare.com/workers-ai |
| Hugging Face | router + sufixo :cerebras/:groq | reasoning effort low; none não verificado | depende do provider | créditos/limites não verificados | doc | huggingface.co/docs/inference-providers |
| Qwen/Bailian | qwen-flash (código: qwen-turbo) | enable_thinking false (extra_body); thinking_budget opcional | cache implícito + explícito cache_control ≥1.024 | RPM/TPM por região | doc | alibabacloud.com/help/en/model-studio |
| Tencent Hunyuan | hunyuan-turbos-latest | sem switch universal verificado; evitar reasoning | cache não verificado | **5 concorrentes** padrão | codificado; limite ajustar | cloud.tencent.com/document/product/1729 |
| Huawei MaaS | longcat-flash-chat / DeepSeek-V3 | thinking disabled onde suporta | cached_tokens na resposta; regra não verificada | região Guiyang/HK; RPM não verificado | doc | support.huaweicloud.com |
| NEC cotomi | cotomi-fast-v2.0 | sem parâmetro documentado | nenhum documentado | contrato; limites não verificados | codificado | docs.genai-api.nec-cloud.com |
| IBM watsonx | granite-4-h-small (código: granite-3-3-8b) | sem toggle documentado | nenhum documentado | IAM token + project_id; browser impraticável | codificado; modelo novo não provado | ibm.com/docs/en/watsonx |
| Oracle OCI | cohere.command-r-08-2024 (catálogo atual não verificado) | evitar variantes reasoning | nenhum documentado | assinatura OCI, não browser direto | doc | docs.oracle.com/iaas |
| Amazon Bedrock | amazon.nova-micro-v1:0 (mais rápido oficial, tradução citada) | sem modo reasoning | cachePoint explícito ≥1K, TTL 5min | SigV4/IAM, não browser direto | doc; código usa gpt-oss-120b (revisar) | docs.aws.amazon.com/bedrock |
| Ollama local | menor instruct que a máquina aguenta | think false | keep_alive -1 mantém modelo carregado | contexto padrão 4.096 — subir num_ctx; OLLAMA_ORIGINS p/ browser | codificado parcial | docs.ollama.com |

## Ordem de implementação (plugin por plugin)

1. **Corrigir o que a doc diz aposentado**: GitHub Models fora;
   Groq llama-3.1-8b-instant e DeepSeek deepseek-chat revisar com
   chave real antes de trocar ID (400 para o livro).
2. **Campo de raciocínio por empresa** no perfil rápido: DeepSeek
   thinking disabled, Qwen enable_thinking false, Cerebras/Groq
   reasoning_effort, Claude effort low, OpenAI reasoning_effort.
   Cada um com teste de payload mock, sem gastar chave.
3. **Usage real por empresa**: ler cached/reasoning/cost onde a
   doc confirma o campo; ausente continua 0, sem inventar.
4. **Limite por empresa no arranque AIMD**: Tencent 5 concorrentes,
   SambaNova free 20 RPD, OpenRouter free 20/min, NVIDIA trial.
5. **Prova**: sessão única no celular, livro pequeno, uma chave por
   família, anotando TTFT/total/429/usage. Só então trocar modelo
   padrão de qualquer plugin.

EN: per-provider plugin prep from official docs only; fast model,
minimal-reasoning field, cache/usage, limits/CORS, proof state.
No model ID changes without a real-key measurement session.


## 1.1.134 — todas as IAs de cada API, Meta primeiro

`MODEL_OPTIONS` com 193 opções agrupadas por empresa: grupos que servem Meta Llama primeiro (Together/Groq/SambaNova/Cerebras/OpenRouter/GitHub/HF/NVIDIA/Oracle/Cloudflare/Ollama), Llama abrindo cada um, famílias de cada API depois; Kimi/Moonshot API OpenAI-compatível (`kimi:CHAVE`). Padrão intacto, escolha opcional só mesma empresa, catálogo gira — ID fora do ar troca de opção ou usa gateway.

## 1.1.132 — opções de modelo

Catálogo em `assets/providers.js` (`MODEL_OPTIONS`, `FREE_KEY_LINKS`): seletor opcional em Opções da chave, agrupado por empresa; Meta Llama pelas empresas que servem o modelo; Together AI novo (`together:CHAVE`). Padrão rápido automático não muda; escolha só vale pra chave da mesma empresa.
