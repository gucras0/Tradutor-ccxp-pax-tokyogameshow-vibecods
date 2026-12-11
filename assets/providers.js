// Provedores de IA — fonte única e leve: a visual novel importa só isto
// para a tela de login; o motor (api.js) reexporta o mesmo objeto.
// temperature/maxTokens são opcionais por provedor: campo ausente não
// vai no corpo. Modelo novo que rejeita temperature (família o/gpt-5)
// ou endpoint custom desconhecido não recebe campo que pode recusar.
export const AI_PROVIDERS = {
  gemini: { name: 'Google Gemini', chatUrl: 'https://gemini.google.com/app', api: 'gemini', defaultModel: 'gemini-3.5-flash-lite' , tier: 'fast', supportsSystemPrompt: true },
  claude: { name: 'Claude', chatUrl: 'https://claude.ai/new', api: 'anthropic', defaultModel: 'claude-sonnet-4-5', maxTokens: 8192 , tier: 'strong', supportsSystemPrompt: true },
  chatgpt: { name: 'ChatGPT / OpenAI', chatUrl: 'https://chatgpt.com/', api: 'openai-compatible', endpoint: 'https://api.openai.com/v1/chat/completions', defaultModel: 'gpt-4.1-mini', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  openrouter: { name: 'OpenRouter', chatUrl: 'https://openrouter.ai/chat', api: 'openai-compatible', endpoint: 'https://openrouter.ai/api/v1/chat/completions', defaultModel: 'openrouter/free', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  deepseek: { name: 'DeepSeek', chatUrl: 'https://chat.deepseek.com/', api: 'openai-compatible', endpoint: 'https://api.deepseek.com/chat/completions', defaultModel: 'deepseek-chat', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  mistral: { name: 'Mistral', chatUrl: 'https://chat.mistral.ai/chat', api: 'openai-compatible', endpoint: 'https://api.mistral.ai/v1/chat/completions', defaultModel: 'mistral-small-latest', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  groq: { name: 'Groq', chatUrl: 'https://console.groq.com/playground', api: 'openai-compatible', endpoint: 'https://api.groq.com/openai/v1/chat/completions', defaultModel: 'llama-3.3-70b-versatile', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  xai: { name: 'xAI / Grok', chatUrl: 'https://grok.com/', api: 'openai-compatible', endpoint: 'https://api.x.ai/v1/chat/completions', defaultModel: 'grok-4', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  azure: { name: 'Azure OpenAI (Microsoft)', chatUrl: 'https://oai.azure.com/', api: 'openai-compatible', endpoint: '', defaultModel: '', authHeader: 'api-key', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  bedrock: { name: 'Amazon Bedrock (AWS)', chatUrl: 'https://console.aws.amazon.com/bedrock/', api: 'openai-compatible', endpoint: 'https://bedrock-runtime.us-east-1.amazonaws.com/openai/v1/chat/completions', defaultModel: 'openai.gpt-oss-120b-1:0', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  vertex: { name: 'Google Vertex AI', chatUrl: 'https://console.cloud.google.com/vertex-ai', api: 'openai-compatible', endpoint: '', defaultModel: 'google/gemini-2.5-flash', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  oracle: { name: 'Oracle Cloud Generative AI', chatUrl: 'https://cloud.oracle.com/', api: 'openai-compatible', endpoint: 'https://inference.generativeai.us-chicago-1.oci.oraclecloud.com/20231130/actions/v1/chat/completions', defaultModel: 'meta.llama-3.3-70b-instruct', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  qwen: { name: 'Qwen / Bailian (Alibaba)', chatUrl: 'https://modelstudio.console.alibabacloud.com/', api: 'openai-compatible', endpoint: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions', defaultModel: 'qwen-plus', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  // Tencent Hunyuan (doc oficial cloud.tencent.com/document/product/1729/111007):
  // OpenAI-compatível, Bearer, modelo do exemplo oficial. Serviço migrando
  // p/ TokenHub: modelo novo pode pedir tencent:MODELO:CHAVE.
  tencent: { name: 'Tencent Hunyuan', chatUrl: 'https://console.cloud.tencent.com/hunyuan/start', api: 'openai-compatible', endpoint: 'https://api.hunyuan.cloud.tencent.com/v1/chat/completions', defaultModel: 'hunyuan-turbos-latest', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  // Huawei Cloud MaaS/ModelArts (doc oficial support.huaweicloud.com
  // model-call-maas/model-call-021, 02/12/2026): OpenAI-compatível só
  // CN-Hong Kong (ap-southeast-1), Bearer, modelo precisa estar assinado
  // no console; lista oficial traz glm-5.3/deepseek-v4.1-flash-1017.
  // huawei:cn:MODELO:CHAVE usa o host da China (api.modelarts-maas.com).
  huawei: { name: 'Huawei Cloud MaaS (ModelArts/Pangu)', chatUrl: 'https://console-intl.huaweicloud.com/modelarts/', api: 'openai-compatible', endpoint: 'https://api-ap-southeast-1.modelarts-maas.com/openai/v1/chat/completions', defaultModel: 'glm-5.3', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  // NEC Generative AI API (SaaS) (doc oficial docs.genai-api.nec-cloud.com/
  // user-guide/development/api/genai-oai-api.html): OpenAI-compatível,
  // bearerAuth, stream, modelo do exemplo oficial cotomi-fast-v2.0, sem
  // function_call/logit_bias. A doc pública NÃO traz base URL: endpoint é
  // do tenant/contrato da pessoa — nec:ENDPOINT|MODELO|CHAVE (modelo pode
  // omitir = cotomi-fast-v2.0). Sem endpoint inventado.
  nec: { name: 'NEC cotomi (Generative AI API SaaS)', chatUrl: 'https://docs.genai-api.nec-cloud.com/user-guide/development/api/genai-oai-api.html', api: 'openai-compatible', endpoint: '', defaultModel: 'cotomi-fast-v2.0', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  kimi: { name: 'Kimi / Moonshot', chatUrl: 'https://platform.moonshot.ai/', api: 'openai-compatible', endpoint: 'https://api.moonshot.ai/v1/chat/completions', defaultModel: 'kimi-k2.6' , tier: 'strong', supportsSystemPrompt: true },
  watson: { name: 'IBM Watson (watsonx.ai)', chatUrl: 'https://dataplatform.cloud.ibm.com/', api: 'watsonx', endpoint: 'https://us-south.ml.cloud.ibm.com', defaultModel: 'ibm/granite-3-3-8b-instruct', needsProjectId: true, projectLabel: 'Project ID do IBM Watson (watsonx.ai)', temperature: 0.2, maxTokens: 8192 , tier: 'strong', supportsSystemPrompt: true },
  nvidia: { name: 'NVIDIA', chatUrl: 'https://build.nvidia.com/', api: 'openai-compatible', endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions', defaultModel: 'nvidia/riva-translate-4b-instruct-v2', temperature: 0, maxTokens: 8192 , tier: 'fast', trialWarning: 'NVIDIA hospedada é trial, não produção: prompt e tradução podem ser coletados para melhorar produtos/modelos. Não envie livro restrito, pessoal ou confidencial.', supportsSystemPrompt: true },
  together: { name: 'Together AI (Meta Llama)', chatUrl: 'https://api.together.ai/', api: 'openai-compatible', endpoint: 'https://api.together.xyz/v1/chat/completions', defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  cerebras: { name: 'Cerebras', chatUrl: 'https://cloud.cerebras.ai/', api: 'openai-compatible', endpoint: 'https://api.cerebras.ai/v1/chat/completions', defaultModel: 'llama-3.3-70b', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  sambanova: { name: 'SambaNova', chatUrl: 'https://cloud.sambanova.ai/', api: 'openai-compatible', endpoint: 'https://api.sambanova.ai/v1/chat/completions', defaultModel: 'Meta-Llama-3.3-70B-Instruct', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  github: { name: 'GitHub Models', chatUrl: 'https://github.com/marketplace/models', api: 'openai-compatible', endpoint: 'https://models.github.ai/inference/chat/completions', defaultModel: 'openrouter/free', temperature: 0.2 , tier: 'fast', supportsSystemPrompt: true },
  cloudflare: { name: 'Cloudflare Workers AI', chatUrl: 'https://dash.cloudflare.com/', api: 'openai-compatible', endpoint: 'https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/v1/chat/completions', defaultModel: '@cf/meta/llama-3.1-8b-instruct', needsProjectId: true, projectLabel: 'Account ID da Cloudflare', temperature: 0.2, tier: 'fast', supportsSystemPrompt: true },
  huggingface: { name: 'Hugging Face', chatUrl: 'https://huggingface.co/chat/', api: 'openai-compatible', endpoint: 'https://router.huggingface.co/v1/chat/completions', defaultModel: 'meta-llama/Llama-3.3-70B-Instruct', temperature: 0.2 , tier: 'strong', supportsSystemPrompt: true },
  muse: { name: 'Muse', chatUrl: 'https://muse.ai/', api: null, defaultModel: '' , tier: 'raw', supportsSystemPrompt: false },
  ollama: { name: 'Ollama (local, sem chave)', chatUrl: 'https://ollama.com/', api: 'openai-compatible', endpoint: 'http://localhost:11434/v1/chat/completions', defaultModel: 'llama3.1', temperature: 0.2, noKey: true , tier: 'fast', supportsSystemPrompt: true },
  custom: { name: 'API compatível com OpenAI', chatUrl: '', api: 'openai-compatible', endpoint: '', defaultModel: '' , tier: 'strong', supportsSystemPrompt: true }
};

// 1.1.89: detectou a chave, já entra no rápido — sem botão novo.
// Modelo pequeno/especializado, saída limpa pelo prompt, arranque
// AIMD por provedor (ticket #19: Gemini grátis tomou 429 arrancando
// em 4; começa em 2 e sobe no sucesso). Hint de modelo da pessoa vence.
export const FAST_PROVIDER_PROFILES = {
  gemini:{model:'gemini-3.5-flash-lite',start:2,cap:6}, claude:{model:'claude-haiku-4-5',start:2,cap:4},
  chatgpt:{model:'gpt-4.1-nano',start:4,cap:4}, openrouter:{model:'openrouter/free',start:4,cap:4},
  deepseek:{model:'deepseek-chat',start:2,cap:4}, mistral:{model:'mistral-small-latest',start:4,cap:4},
  groq:{model:'llama-3.1-8b-instant',start:4,cap:4}, xai:{start:2,cap:4},
  qwen:{model:'qwen-turbo',start:2,cap:4}, tencent:{model:'hunyuan-turbos-latest',start:2,cap:4},
  nvidia:{model:'nvidia/riva-translate-4b-instruct-v2',start:4,cap:4,warning:'NVIDIA hospedada é trial, não produção: prompt e tradução podem ser coletados para melhorar produtos/modelos. Não envie livro restrito, pessoal ou confidencial.'},
  cerebras:{model:'llama3.1-8b',start:4,cap:4}, together:{model:'meta-llama/Llama-3.3-70B-Instruct-Turbo',start:2,cap:4}, sambanova:{model:'Meta-Llama-3.3-70B-Instruct',start:2,cap:4}, huggingface:{model:'meta-llama/Llama-3.3-70B-Instruct',start:2,cap:4}, github:{model:'openai/gpt-4.1-nano',start:2,cap:4},
  cloudflare:{model:'@cf/meta/llama-3.1-8b-instruct',start:4,cap:4}, watson:{model:'ibm/granite-3-3-8b-instruct',start:2,cap:4},
  nec:{model:'cotomi-fast-v2.0',start:2,cap:4}, vertex:{model:'google/gemini-2.5-flash',start:2,cap:4}, kimi:{model:'kimi-k2.6',start:2,cap:4},
};
export function providerFastProfile(provider=''){
  const base=FAST_PROVIDER_PROFILES[provider]||{};
  return {model:base.model||AI_PROVIDERS[provider]?.defaultModel||'',start:base.start||2,cap:base.cap||4,warning:base.warning||AI_PROVIDERS[provider]?.trialWarning||''};
}

// 1.1.134: todas as IAs atreladas a cada API, Meta/Muse primeiro
// (Gustavo: "deixando a sua primeira, que a sua é melhor" — teoria
// dele: uma delas decodifica melhor o livro do Dr. Freud; testar é
// com a chave dele, qualidade não prometida aqui). Grupos que servem
// Meta Llama vêm primeiro no seletor e, dentro de cada API, o Llama
// vem primeiro; depois as outras famílias daquela mesma API.
// Catálogo de empresa gira e modelo sai sem aviso: ID é o
// documentado, escolha é opcional/editável na prática (trocar de
// opção ou gateway:URL|MODELO|CHAVE), padrão rápido automático
// continua exatamente como estava. A Meta não vende chave direta
// aqui: Llama entra pelas empresas que servem o modelo.
export const MODEL_OPTIONS = {
  together:['meta-llama/Llama-3.3-70B-Instruct-Turbo','meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo','meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo','deepseek-ai/DeepSeek-V3','deepseek-ai/DeepSeek-R1','Qwen/Qwen2.5-72B-Instruct-Turbo','Qwen/Qwen3-235B-A22B-Instruct-2507-tput','mistralai/Mixtral-8x22B-Instruct-v0.1','mistralai/Mistral-7B-Instruct-v0.3','openai/gpt-oss-120b','moonshotai/Kimi-K2-Instruct'],
  groq:['llama-3.3-70b-versatile','llama-3.1-8b-instant','meta-llama/llama-4-scout-17b-16e-instruct','meta-llama/llama-4-maverick-17b-128e-instruct','openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3-32b','moonshotai/kimi-k2-instruct-0905','deepseek-r1-distill-llama-70b','mistral-saba-24b','gemma2-9b-it'],
  sambanova:['Meta-Llama-3.3-70B-Instruct','Meta-Llama-3.1-8B-Instruct','Llama-4-Maverick-17B-128E-Instruct','Llama-4-Scout-17B-16E-Instruct','DeepSeek-V3.1','DeepSeek-V3-0324','DeepSeek-R1','DeepSeek-R1-Distill-Llama-70B','Qwen3-235B-A22B-Instruct-2507','Qwen3-32B','gpt-oss-120b','MiniMax-M2.7'],
  cerebras:['llama-3.3-70b','llama3.1-8b','llama-4-maverick-17b-128e-instruct','llama-4-scout-17b-16e-instruct','gpt-oss-120b','qwen-3-32b','qwen-3-235b-a22b-instruct-2507','qwen-3-235b-a22b-thinking-2507','qwen-3-coder-480b','zai-glm-4.6','deepseek-r1-distill-llama-70b'],
  openrouter:['meta-llama/llama-3.3-70b-instruct','openrouter/free','meta-llama/llama-4-maverick','meta-llama/llama-4-scout','openai/gpt-4.1-mini','openai/gpt-4.1-nano','anthropic/claude-sonnet-4','google/gemini-2.5-flash','deepseek/deepseek-chat','deepseek/deepseek-r1','qwen/qwen-2.5-72b-instruct','mistralai/mistral-large','mistralai/mixtral-8x7b-instruct','x-ai/grok-3','cohere/command-r-plus'],
  github:['meta/llama-3.3-70b-instruct','meta/meta-llama-3.1-405b-instruct','meta/meta-llama-3.1-70b-instruct','meta/llama-4-scout-17b-16e-instruct','meta/llama-4-maverick-17b-128e-instruct-fp8','openai/gpt-4.1','openai/gpt-4.1-mini','openai/gpt-4.1-nano','openai/gpt-4o','openai/gpt-4o-mini','deepseek/deepseek-v3-0324','deepseek/deepseek-r1','mistral-ai/mistral-large-2411','mistral-ai/mistral-medium-2505','mistral-ai/mistral-small-2503','cohere/cohere-command-a','ai21-labs/ai21-jamba-1.5-large','xai/grok-3','microsoft/phi-4'],
  huggingface:['meta-llama/Llama-3.3-70B-Instruct','meta-llama/Llama-3.1-8B-Instruct','Qwen/Qwen2.5-72B-Instruct','Qwen/Qwen3-235B-A22B-Instruct-2507','deepseek-ai/DeepSeek-V3','deepseek-ai/DeepSeek-R1','mistralai/Mistral-7B-Instruct-v0.3','mistralai/Mixtral-8x7B-Instruct-v0.1','google/gemma-2-27b-it','microsoft/phi-4'],
  nvidia:['meta/llama-3.3-70b-instruct','meta/llama-3.1-405b-instruct','meta/llama-3.1-70b-instruct','meta/llama-3.1-8b-instruct','nvidia/riva-translate-4b-instruct-v2','deepseek-ai/deepseek-r1','qwen/qwen3-235b-a22b','mistralai/mistral-large','microsoft/phi-4','google/gemma-3-27b-it'],
  oracle:['meta.llama-3.3-70b-instruct','meta.llama-3.1-70b-instruct','cohere.command-r-plus','cohere.command-r-08-2024','xai.grok-4'],
  cloudflare:['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/meta/llama-3.1-8b-instruct','@cf/meta/llama-3.1-8b-instruct-fp8','@cf/meta/llama-4-scout-17b-16e-instruct','@cf/meta/llama-3.2-11b-vision-instruct','@cf/meta/llama-3.2-3b-instruct','@cf/openai/gpt-oss-120b','@cf/openai/gpt-oss-20b','@cf/qwen/qwen3-30b-a3b-fp8','@cf/qwen/qwq-32b','@cf/qwen/qwen2.5-coder-32b-instruct','@cf/deepseek-ai/deepseek-r1-distill-qwen-32b','@cf/mistralai/mistral-small-3.1-24b-instruct','@cf/moonshotai/kimi-k2.6'],
  ollama:['llama3.3','llama3.1','llama3.2','qwen2.5','qwen3','deepseek-r1','mistral','gemma3','phi4'],
  gemini:['gemini-3.5-flash-lite','gemini-2.5-flash','gemini-2.5-pro','gemma-3-27b-it'],
  claude:['claude-sonnet-4-5','claude-haiku-4-5','claude-opus-4-20250514'],
  chatgpt:['gpt-4.1','gpt-4.1-mini','gpt-4.1-nano','gpt-4o','gpt-4o-mini','gpt-5-mini','gpt-5-nano','o4-mini'],
  deepseek:['deepseek-chat','deepseek-reasoner','deepseek-flash','deepseek-v4-pro'],
  mistral:['mistral-small-latest','mistral-large-latest','mistral-medium-latest','codestral-latest','ministral-8b-latest','ministral-3b-latest'],
  xai:['grok-4','grok-3','grok-3-mini'],
  qwen:['qwen-plus','qwen-turbo','qwen-max','qwen3-235b-a22b','qwen3-32b','qwq-32b'],
  kimi:['kimi-k2.6','kimi-k2.5','moonshot-v1-128k','moonshot-v1-32k','moonshot-v1-8k'],
  watson:['ibm/granite-3-3-8b-instruct','meta-llama/llama-3-3-70b-instruct','mistralai/mistral-large'],
  tencent:['hunyuan-turbos-latest','hunyuan-large','hunyuan-standard','hunyuan-lite'],
  huawei:['glm-5.3','deepseek-v4.1-flash-1017'],
  nec:['cotomi-fast-v2.0'],
  bedrock:['meta.llama3-3-70b-instruct-v1:0','meta.llama3-1-405b-instruct-v1:0','anthropic.claude-sonnet-4-5-20250929-v1:0','openai.gpt-oss-120b-1:0','openai.gpt-oss-20b-1:0','amazon.nova-pro-v1:0','amazon.nova-lite-v1:0','mistral.mistral-large-2407-v1:0','deepseek.r1-v1:0'],
  vertex:['google/gemini-2.5-flash','google/gemini-2.5-pro','meta/llama-3.3-70b-instruct-maas','anthropic/claude-sonnet-4-5@20250929','mistralai/mistral-large-2411'],
  azure:['gpt-4.1','gpt-4.1-mini','gpt-4o','gpt-4o-mini']
};
// Chave grátis: onde criar, visível na tela. Limite muda por
// empresa/conta — conferir lá, nunca prometido aqui.
export const FREE_KEY_LINKS = [
  ['Groq (Meta Llama)','https://console.groq.com/keys'],
  ['SambaNova (Meta Llama)','https://cloud.sambanova.ai/apis'],
  ['Cerebras (Meta Llama)','https://cloud.cerebras.ai/'],
  ['Together AI (Meta Llama)','https://api.together.ai/settings/api-keys'],
  ['OpenRouter (Meta Llama e outras)','https://openrouter.ai/keys'],
  ['GitHub Models (Meta Llama e outras)','https://github.com/marketplace/models'],
  ['Hugging Face (Meta Llama e outras)','https://huggingface.co/settings/tokens'],
  ['Google AI Studio (Gemini)','https://aistudio.google.com/apikey']
];

// Ticket #17 (1.1.82): Gemini 3+ rejeita thinkingBudget (400 em
// todas as partes); usa thinkingLevel. 2.5 usa budget. Flash/Lite
// MINIMAL, Pro LOW (MINIMAL não é aceito no Pro).
export function geminiThinkingConfig(model = '') {
  const m = String(model || '').toLowerCase().replace(/^models\//, '');
  const major = Number((m.match(/gemini-(\d+)/) || [])[1] || 0);
  if (major >= 3) return { thinkingLevel: /pro/.test(m) ? 'LOW' : 'MINIMAL' };
  return /flash/.test(m) ? { thinkingBudget: 0 } : { thinkingBudget: 128 };
}
export const geminiIsV3Plus = model => Number((String(model||'').toLowerCase().match(/gemini-(\d+)/)||[])[1]||0) >= 3;
// 1.1.86: usage do Gemini já apareceu como cachedContentTokenCount
// (API) e total_cached_tokens (docs/relatos); aceitar os dois nomes
// (e variantes) sem inventar: ausente continua 0.
export function geminiUsage(u) {
  if (!u) return null;
  const n = (...keys) => { for (const k of keys) if (Number.isFinite(Number(u[k])) && u[k] != null) return Number(u[k]); return 0; };
  return { promptTokens: n('promptTokenCount','prompt_token_count','inputTokens','input_tokens'),
    outputTokens: n('candidatesTokenCount','candidates_token_count','outputTokens','output_tokens'),
    cachedTokens: n('cachedContentTokenCount','total_cached_tokens','totalCachedTokens','cached_tokens','cachedTokenCount'),
    thinkingTokens: n('thoughtsTokenCount','thoughts_token_count','thinking_tokens','thinkingTokenCount'),
    totalTokens: n('totalTokenCount','total_token_count','total_tokens') };
}

// Um campo só: a empresa é detectada pelo formato/prefixo da chave.
// Sem seletor. Chave nunca sai da aba; detecção é local, sem sondar
// empresa nenhuma com a chave da pessoa. Desconhecida = null (dito
// na tela), nunca chutada pra outra empresa.
// Tier pelo modelo que a pessoa realmente usa, não só pelo provedor:
// chave ChatGPT com modelo forte roteia parte crítica; Claude Haiku
// roteia narrativa. Nome desconhecido cai no tier do provedor.
export function modelTier(provider='', model=''){
  const m=String(model||'').toLowerCase();
  if(/(^|[-/])(mini|nano|haiku|flash-lite|turbo|instant|small|lite|8b|7b|3b|1b)/.test(m))return 'fast';
  if(/(opus|sonnet|reasoner|-pro\b|pro-|gpt-4o(?!-)|gpt-5(?!-)|large|max|70b|120b|405b|o[134]\b)/.test(m))return 'strong';
  return AI_PROVIDERS[provider]?.tier||'fast';
}
// watsonx.ai por região: watson:eu-de:CHAVE (Frankfurt), jp-tok,
// au-syd, ca-tor, eu-gb; sem região, us-south. Várias chaves em
// regiões diferentes = sharding de verdade: o pool distribui as
// partes entre elas. Região fora da lista não se adivinha.
export const WATSON_REGIONS=['us-south','eu-de','eu-gb','jp-tok','au-syd','ca-tor'];
export function watsonEndpoint(region='us-south'){
  const r=WATSON_REGIONS.includes(String(region||'').trim().toLowerCase())?String(region).trim().toLowerCase():'us-south';
  return `https://${r}.ml.cloud.ibm.com`;
}
export const ORACLE_REGIONS=['us-chicago-1','us-ashburn-1','us-phoenix-1','eu-frankfurt-1','ap-hyderabad-1','ap-osaka-1'];
export function oracleEndpoint(region='us-chicago-1'){
  const clean=String(region||'').trim().toLowerCase();
  const r=/^[a-z]{2}-[a-z]+-\d+$/.test(clean)?clean:'us-chicago-1';
  return `https://inference.generativeai.${r}.oci.oraclecloud.com/20231130/actions/v1/chat/completions`;
}
export function stripProviderHint(raw=''){
  const k=String(raw||'').trim().replace(/^Bearer\s+/i,'');
  // Oracle: oracle:CHAVE (Chicago) ou oracle:REGIAO:CHAVE — a chave
  // Generative AI da OCI é segredo simples sk-... no Authorization,
  // diferente da chave IAM de par público/privado; precisa estar na
  // mesma região do modelo e de permissão IAM no compartimento.
  const o=k.match(/^(?:oracle|oci):(?:([a-z]{2}-[a-z]+-\d+):)?(.+)$/i); // Q-027: oci: também extrai região
  if(o)return{provider:'oracle',key:o[2].trim(),endpoint:oracleEndpoint((o[1]||'us-chicago-1').toLowerCase())};
  // Corporativos com endereço próprio da empresa da pessoa:
  // azure:RECURSO/DEPLOYMENT:CHAVE (api-key no header, deployment
  // é o modelo), bedrock:[REGIAO:]CHAVE (chave Bedrock oficial),
  // vertex:PROJETO/LOCAL:TOKEN (token OAuth curto do Google Cloud;
  // sem service-account JSON no navegador).
  const az=k.match(/^azure:([a-z0-9][a-z0-9-]*[a-z0-9])\/([\w.-]+):(.+)$/i);
  if(az)return{provider:'azure',key:az[3].trim(),model:az[2],endpoint:`https://${az[1].toLowerCase()}.openai.azure.com/openai/deployments/${encodeURIComponent(az[2])}/chat/completions?api-version=2024-10-21`};
  const bd=k.match(/^bedrock:(?:([a-z]{2}-[a-z]+-\d+):)?(.+)$/i);
  if(bd)return{provider:'bedrock',key:bd[2].trim(),endpoint:`https://bedrock-runtime.${(bd[1]||'us-east-1').toLowerCase()}.amazonaws.com/openai/v1/chat/completions`};
  const vx=k.match(/^vertex:([a-z][a-z0-9-]{4,})\/([a-z]+-[a-z]+\d+|global):(.+)$/i);
  if(vx){const loc=vx[2].toLowerCase();return{provider:'vertex',key:vx[3].trim(),endpoint:loc==='global'?`https://aiplatform.googleapis.com/v1/projects/${vx[1]}/locations/global/endpoints/openapi/chat/completions`:`https://${loc}-aiplatform.googleapis.com/v1/projects/${vx[1]}/locations/${loc}/endpoints/openapi/chat/completions`};}
  // Watson/Cloudflare pedem código junto da chave (Project/Account
  // ID): watson:[REGIAO:]PROJECT_ID:CHAVE, cloudflare:ACCOUNT_ID:CHAVE.
  // Sem o código, validateKeys barra antes de gastar (Q-001 revisor).
  const wxp=k.match(/^watsonx?:(us-south|eu-de|eu-gb|jp-tok|au-syd|ca-tor):([^:\s]+):(.+)$/i);
  if(wxp)return{provider:'watson',key:wxp[3].trim(),projectId:wxp[2].trim(),endpoint:watsonEndpoint(wxp[1])};
  const wx=k.match(/^watsonx?:(us-south|eu-de|eu-gb|jp-tok|au-syd|ca-tor):(.+)$/i);
  if(wx)return{provider:'watson',key:wx[2].trim(),endpoint:watsonEndpoint(wx[1])};
  const wp=k.match(/^watsonx?:([0-9a-f]{8}-[0-9a-f-]{20,}):(.+)$/i);
  if(wp)return{provider:'watson',key:wp[2].trim(),projectId:wp[1].trim(),endpoint:watsonEndpoint('us-south')};
  const cf=k.match(/^cloudflare:([A-Za-z0-9_-]{16,}):(.+)$/i);
  if(cf)return{provider:'cloudflare',key:cf[2].trim(),projectId:cf[1].trim()};
  // NEC SaaS: nec:ENDPOINT|MODELO|CHAVE ou nec:ENDPOINT|CHAVE (modelo
  // padrão cotomi-fast-v2.0). Endpoint https do contrato, sem credencial
  // na URL; nec:CHAVE sozinho não valida (validateKeys barra pedindo o
  // endpoint) porque a doc oficial pública não publica base URL.
  const nec=k.match(/^(?:nec|cotomi):(https:\/\/[^|\s]+)\|(?:([^|]+)\|)?(.+)$/i);
  if(nec){let u=null;try{u=new URL(nec[1])}catch{}
    if(u&&u.protocol==='https:'&&!u.username&&!u.password)
      return{provider:'nec',key:nec[3].trim(),model:(nec[2]||'cotomi-fast-v2.0').trim(),endpoint:nec[1]};
    return{provider:null,key:k};}
  if(/^(?:nec|cotomi):https?:\/\//i.test(k))return{provider:null,key:k}; // endpoint malformado/http/credencial não vira nec sem endpoint
  if(/^(?:nec|cotomi):/i.test(k))return{provider:'nec',key:k.replace(/^(?:nec|cotomi):/i,'').trim()};
  // Empresa desconhecida OpenAI-compatível: gateway:URL|MODELO|CHAVE
  // (modelo é obrigatório na maioria; sem ele validateKeys barra).
  // Forma antiga gateway:URL|CHAVE continua lida, mas não valida.
  const gw=k.match(/^gateway:(https:\/\/[^|\s]+|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/[^|\s]*)?)\|([^|]+)\|(.+)$/i); // http só localhost (LM Studio/vLLM, Q-020)
  if(gw)return{provider:'custom',key:gw[3].trim(),model:gw[2].trim(),endpoint:gw[1]};
  const gw2=k.match(/^gateway:(https:\/\/[^|\s]+|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/[^|\s]*)?)\|(.+)$/i);
  if(gw2)return{provider:'custom',key:gw2[2].trim(),endpoint:gw2[1]};
  const cu=k.match(/^custom:(https:\/\/[^|\s]+|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/[^|\s]*)?)\|([^|]+)\|(.+)$/i);
  if(cu)return{provider:'custom',key:cu[3].trim(),model:cu[2].trim(),endpoint:cu[1]};
  if(/^custom:https?:\/\//i.test(k))return{provider:null,key:k}; // custom:URL malformada não vira custom sem endpoint
  // Tencent/Huawei: tencent:[MODELO:]CHAVE, huawei:[cn:][MODELO:]CHAVE.
  // Modelo é segmento sem espaço; chave com ':' depois dele fica inteira.
  const tc=k.match(/^(?:tencent|hunyuan):(?:([a-z0-9][\w.-]*):)?(.+)$/i);
  if(tc&&!/^https?:$/i.test(tc[1]||''))return{provider:'tencent',key:tc[2].trim(),...(tc[1]?{model:tc[1]}:{})};
  const hw=k.match(/^(?:huawei|modelarts|maas):(?:(cn):)?(?:([a-z0-9][\w.-]*):)?(.+)$/i);
  if(hw)return{provider:'huawei',key:hw[3].trim(),...(hw[2]?{model:hw[2]}:{}),
    ...(hw[1]?{endpoint:'https://api.modelarts-maas.com/openai/v1/chat/completions'}:{})};
  const m=k.match(/^(gemini|claude|chatgpt|openai|openrouter|deepseek|mistral|groq|xai|nvidia|cerebras|sambanova|together|github|cloudflare|huggingface|watson|watsonx|qwen|bailian|dashscope|alibaba|oci|ollama|kimi|moonshot|custom):(.+)$/i);
  const alias={watsonx:'watson',bailian:'qwen',dashscope:'qwen',alibaba:'qwen',oci:'oracle',openai:'chatgpt',moonshot:'kimi'};return m?{provider:alias[m[1].toLowerCase()]||m[1].toLowerCase(),key:m[2].trim()}:{provider:null,key:k};
}

// Servidor local colado no campo (Ollama, LM Studio, LAN): a URL é
// o endpoint, não uma chave. Normaliza pra /v1/chat/completions
// quando a pessoa cola só a raiz ou /v1. '' = padrão do provedor.
export function localEndpoint(raw=''){
  const k=String(raw||'').trim();
  if(!/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(k))return '';
  const base=k.replace(/\/+$/,'');
  if(/\/chat\/completions$/i.test(base))return base;
  if(/\/v1$/i.test(base))return base+'/chat/completions';
  return base+'/v1/chat/completions';
}

export function detectProvider(raw=''){
  const {provider:hint,key:k}=stripProviderHint(raw);
  if(hint)return hint;
  if(/^ollama$/i.test(k)||/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(k))return 'ollama';
  if(k.length<8)return null;
  if(/^AIza[\w-]{20,}$/.test(k)||/^AQ\.[\w-]{20,}$/.test(k))return 'gemini'; // AIza = chave antiga; AQ. = chave de autorização nova do AI Studio (desde 28/05/2026), vai no x-goog-api-key
  if(/^sk-ant-/.test(k))return 'claude';
  if(/^sk-or-/.test(k))return 'openrouter';
  if(/^nvapi-/.test(k))return 'nvidia';
  if(/^gsk_/.test(k))return 'groq';
  if(/^xai-/.test(k))return 'xai';
  if(/^cskb?-/.test(k))return 'cerebras';
  if(/^hf_/.test(k))return 'huggingface';
  if(/^(ghp|gho|ghu|ghs|ghr)_/.test(k)||/^github_pat_/.test(k))return 'github';
  if(/^sk-[0-9a-f]{32}$/i.test(k))return 'deepseek';
  if(/^sk-(proj|svcacct)-/.test(k))return 'chatgpt';
  if(/^ABSK[\w+/=-]{20,}$/.test(k))return 'bedrock'; // chave Bedrock de longa duração
  if(/^ya29\.[\w.-]{20,}$/.test(k))return 'vertex'; // token OAuth Google Cloud (curto)
  if(/^[0-9a-f]{64}$/i.test(k))return 'together'; // Together: 64 hex // sk- longo pelado é ambíguo (Qwen/Bailian, Oracle, OpenAI antigo): sem prefixo não se adivinha — qwen:/chatgpt: na frente
  // Formatos sem prefixo próprio: UUID é o formato da SambaNova;
  // token de 40 é o da Cloudflare; 32 alfanumérico, Mistral; 44 com
  // -/_ , Watson. Ambíguo de verdade? A pessoa força com prefixo
  // "sambanova:" / "cloudflare:" / "mistral:" / "watson:" / "qwen:" / "oracle:" na frente
  // (chave DashScope/Bailian começa com sk-, igual a outras: sem
  // prefixo não dá pra saber a empresa, então não se adivinha)
  // da chave (stripProviderHint tira antes de enviar). Sem chute
  // pra empresa com prefixo conhecido.
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k))return 'sambanova';
  if(/^[A-Za-z0-9_-]{40}$/.test(k))return 'cloudflare';
  if(/^[A-Za-z0-9]{32}$/.test(k))return 'mistral';
  if(/^[\w-]{44}$/.test(k)&&/[_-]/.test(k))return 'watson';
  return null;
}

// Tabela de preços datada (USD por 1M de tokens, entrada/saída
// separados, cache quando a empresa publica). Conferida nas páginas
// oficiais abertas em 09/12/2026; preço muda sem aviso, por isso a
// data e a fonte vão junto em cada linha. Modelo fora da tabela =
// preço desconhecido dito, nunca chutado pelo nome parecido (ex.:
// mistral-small-latest e grok-4 ficaram fora: fontes divergiam ou o
// modelo saiu da lista atual). Chave é provedor:modelo porque o
// mesmo modelo custa diferente em empresas diferentes.
export const PRICE_TABLE_AS_OF = '2026-12-09';
const P = (inputPer1M, outputPer1M, extra = {}) => ({ inputPer1M, outputPer1M, currency: 'USD', asOf: PRICE_TABLE_AS_OF, ...extra });
export const MODEL_PRICES = {
  'gemini:gemini-3.5-flash-lite': P(0.30, 2.50, { cachedInputPer1M: 0.03, batchInputPer1M: 0.15, batchOutputPer1M: 1.25, source: 'https://ai.google.dev/gemini-api/docs/pricing', note: 'tier pago; cache tem armazenamento cobrado à parte' }),
  'claude:claude-sonnet-4-5': P(3, 15, { cachedInputPer1M: 0.30, cacheWritePer1M: 3.75, batchInputPer1M: 1.5, batchOutputPer1M: 7.5, source: 'https://platform.claude.com/docs/en/about-claude/pricing', note: 'prompt até 200k tokens; acima disso a empresa cobra mais' }),
  'chatgpt:gpt-4.1-mini': P(0.40, 1.60, { cachedInputPer1M: 0.10, batchInputPer1M: 0.20, batchOutputPer1M: 0.80, source: 'https://developers.openai.com/api/docs/pricing' }),
  'chatgpt:gpt-4.1-nano': P(0.10, 0.40, { cachedInputPer1M: 0.025, source: 'https://developers.openai.com/api/docs/pricing' }),
  'deepseek:deepseek-chat': P(0.15, 0.60, { cachedInputPer1M: 0.003, peakMultiplier: 2, source: 'https://api-docs.deepseek.com/quick_start/pricing/', note: 'fora de pico; pico (01–04h e 06–10h UTC, dias úteis) dobra — faixa usa fora de pico no mínimo e pico no máximo' }),
  'deepseek:deepseek-flash': P(0.15, 0.60, { cachedInputPer1M: 0.003, peakMultiplier: 2, source: 'https://api-docs.deepseek.com/quick_start/pricing/', note: 'fora de pico; pico dobra' }),
  'deepseek:deepseek-v4-pro': P(0.66, 1.98, { cachedInputPer1M: 0.022, peakMultiplier: 2, source: 'https://api-docs.deepseek.com/quick_start/pricing/', note: 'fora de pico; pico dobra' }),
  'groq:llama-3.3-70b-versatile': P(0.59, 0.79, { source: 'https://groq.com/pricing', note: 'sem preço de cache publicado' }),
  'qwen:qwen-plus': P(0.40, 1.20, { cachedInputPer1M: 0.08, source: 'https://www.alibabacloud.com/help/en/model-studio/billing-for-model-studio', note: 'internacional (Singapura), pedido até 256k tokens, sem thinking; acima disso ou com thinking custa mais' })
};
// Preço de um provedor/modelo: tabela injetada (plano da pessoa)
// vence, depois a datada; aceita chave provedor:modelo, modelo ou
// provedor (compatibilidade). Modelo vazio = padrão do provedor.
// Ollama local não cobra por token (energia do aparelho não entra).
export function priceFor(provider = '', model = '', prices = null) {
  const m = model || AI_PROVIDERS[provider]?.defaultModel || '';
  const lookup = table => table?.[`${provider}:${m}`] || table?.[m] || table?.[provider] || null;
  const found = lookup(prices) || lookup(MODEL_PRICES);
  if (found && Number.isFinite(found.inputPer1M) && Number.isFinite(found.outputPer1M))
    return { ...found, provider, model: m, currency: found.currency || 'USD', asOf: found.asOf || PRICE_TABLE_AS_OF };
  if (provider === 'ollama')
    return { inputPer1M: 0, outputPer1M: 0, currency: 'USD', asOf: PRICE_TABLE_AS_OF, provider, model: m, note: 'local neste aparelho: sem custo de API por token' };
  return null;
}
export function formatMoney(value, currency = 'USD') {
  if (!Number.isFinite(value)) return '?';
  const symbol = currency === 'USD' ? 'US$' : currency + ' ';
  return symbol + (value < 0.01 && value > 0 ? value.toFixed(4) : value.toFixed(2)).replace('.', ',');
}

// 1.1.171 (Gustavo: "tem que ser automático"): formato ambíguo
// (sk- pelado: OpenAI/DeepSeek/Qwen/Kimi/Tencent) não pede escolha
// à pessoa. Sondagem automática segura: GET na lista de modelos
// das empresas plausíveis pelo formato, uma por vez, para na
// primeira que aceita a chave. Não gera texto, não gasta tradução,
// não leva livro — só a chave, pra empresa candidata. Formato com
// prefixo próprio nunca sonda. Sem candidata plausível = [].
export function keyProbeCandidates(raw=''){
  const {provider:hint,key:k}=stripProviderHint(raw);
  if(hint||detectProvider(raw)||k.length<20)return [];
  if(/^sk-/.test(k))return [
    ['chatgpt','https://api.openai.com/v1/models'],
    ['deepseek','https://api.deepseek.com/models'],
    ['qwen','https://dashscope-intl.aliyuncs.com/compatible-mode/v1/models'],
    ['kimi','https://api.moonshot.ai/v1/models'],
    ['tencent','https://api.hunyuan.cloud.tencent.com/v1/models'],
  ].map(([provider,url])=>({provider,url}));
  return [];
}
export async function probeUnknownKey(raw='', {fetchImpl, timeoutMs=6000}={}){
  const {key}=stripProviderHint(raw);
  for(const c of keyProbeCandidates(raw)){
    try{
      const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),timeoutMs);
      const r=await fetchImpl(c.url,{method:'GET',headers:{Authorization:'Bearer '+key},signal:ctl.signal}).finally(()=>clearTimeout(t));
      if(r?.ok)return c.provider;
    }catch{} // CORS/rede/401: próxima candidata, sem chute
  }
  return null;
}
