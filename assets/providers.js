// Provedores de IA — fonte única e leve: a visual novel importa só isto
// para a tela de login; o motor (api.js) reexporta o mesmo objeto.
// temperature/maxTokens são opcionais por provedor: campo ausente não
// vai no corpo. Modelo novo que rejeita temperature (família o/gpt-5)
// ou endpoint custom desconhecido não recebe campo que pode recusar.
export const AI_PROVIDERS = {
  gemini: { name: 'Google Gemini', chatUrl: 'https://gemini.google.com/app', api: 'gemini', defaultModel: 'gemini-2.5-flash' },
  claude: { name: 'Claude', chatUrl: 'https://claude.ai/new', api: 'anthropic', defaultModel: 'claude-sonnet-4-5', maxTokens: 8192 },
  chatgpt: { name: 'ChatGPT / OpenAI', chatUrl: 'https://chatgpt.com/', api: 'openai-compatible', endpoint: 'https://api.openai.com/v1/chat/completions', defaultModel: 'gpt-4.1-mini', temperature: 0.2 },
  openrouter: { name: 'OpenRouter', chatUrl: 'https://openrouter.ai/chat', api: 'openai-compatible', endpoint: 'https://openrouter.ai/api/v1/chat/completions', defaultModel: 'openai/gpt-4.1-mini', temperature: 0.2 },
  deepseek: { name: 'DeepSeek', chatUrl: 'https://chat.deepseek.com/', api: 'openai-compatible', endpoint: 'https://api.deepseek.com/chat/completions', defaultModel: 'deepseek-chat', temperature: 0.2 },
  mistral: { name: 'Mistral', chatUrl: 'https://chat.mistral.ai/chat', api: 'openai-compatible', endpoint: 'https://api.mistral.ai/v1/chat/completions', defaultModel: 'mistral-small-latest', temperature: 0.2 },
  groq: { name: 'Groq', chatUrl: 'https://console.groq.com/playground', api: 'openai-compatible', endpoint: 'https://api.groq.com/openai/v1/chat/completions', defaultModel: 'llama-3.3-70b-versatile', temperature: 0.2 },
  xai: { name: 'xAI / Grok', chatUrl: 'https://grok.com/', api: 'openai-compatible', endpoint: 'https://api.x.ai/v1/chat/completions', defaultModel: 'grok-4', temperature: 0.2 },
  qwen: { name: 'Qwen', chatUrl: 'https://chat.qwen.ai/', api: null, defaultModel: '' },
  kimi: { name: 'Kimi', chatUrl: 'https://www.kimi.com/', api: null, defaultModel: '' },
  watson: { name: 'IBM Watson (watsonx.ai)', chatUrl: 'https://dataplatform.cloud.ibm.com/', api: 'watsonx', endpoint: 'https://us-south.ml.cloud.ibm.com', defaultModel: 'ibm/granite-3-3-8b-instruct', needsProjectId: true, temperature: 0.2, maxTokens: 8192 },
  nvidia: { name: 'NVIDIA', chatUrl: 'https://build.nvidia.com/', api: 'openai-compatible', endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions', defaultModel: 'meta/llama-3.3-70b-instruct', temperature: 0.2, maxTokens: 8192 },
  muse: { name: 'Muse', chatUrl: 'https://muse.ai/', api: null, defaultModel: '' },
  custom: { name: 'API compatível com OpenAI', chatUrl: '', api: 'openai-compatible', endpoint: '', defaultModel: '' }
};
