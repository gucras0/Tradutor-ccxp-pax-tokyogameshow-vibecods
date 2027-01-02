import { conferirPinadoEMontarManifesto, textoProgressoHash } from './hash-rapido-seguro.js';
import { marcadorHyConferido } from './estacao.js';
import { criarSequenciaMotores } from './motor-sequencia.js?v=1.2.171';
import { rodarBenchmarkMotores, textoResumoBenchmark } from './benchmark-local.js?v=1.2.171';
import { promptOficialHyMt3 } from './hy-prompt.js?v=1.2.171';
import { planoThreadsMotorLocal } from './worker-pool.js?v=1.2.171';
import { QWEN_G15_BENCHMARK, AMOSTRAS_QWEN_G15, residuoCjkTexto, resumirBackendQwenG15, decidirBenchmarkQwenG15, textoResumoQwenG15 } from './benchmark-qwen-g15.js?v=1.2.171';
export { promptOficialHyMt3, nomeCompletoLinguaHy } from './hy-prompt.js?v=1.2.171';
// Modelo local do Tradutor (1.1.183, pedido do Gustavo): LLM gratuito rodado no
// próprio computador/celular, via WebLLM + WebGPU, num Web Worker
// isolado. Desligada por padrão: nada baixa sem a pessoa apertar o
// checkbox "De graça, sem fichinha", escolher o modelo e confirmar o
// download com tamanho estimado na tela. Geração é local: zero
// chamada de API de empresa, zero fichinha. Erro é honesto e nunca
// cai em silêncio pra API externa.
//
// Catálogo (pedido do Gustavo 11/12/2026: todas do mercado, por
// ordem de peso): todas as famílias de chat do catálogo pré-pronto
// do WebLLM 0.2.89, um build q4f16_1 por modelo (SmolLM2 135M só
// tem q0f16; Llama 70B só q3f16), ordenadas pela memória estimada
// ao rodar (vram_required_MB do catálogo oficial, arredondada).
// Fora: embedding, visão (VLM) e modelo base sem chat. Licença é
// a do modelo, não a do site: onde não é Apache/MIT, vai escrito
// "ver cartão" e a pessoa confirma sabendo. Download dos 3
// originais é o estimado de antes; o resto é estimativa grosseira
// (~55% da memória, build q4), nunca medição. Padrão continua o
// SmolLM2 360M (menor prático já testado no campo). Um por vez.
export const WEBLLM_VERSAO = '0.2.89';
// Supply chain (auditoria Google 11/12/2026): import() dinâmico não
// tem SRI. O bundle /+esm do jsDelivr é gerado na hora e o próprio
// jsDelivr avisa "Do NOT use SRI with dynamically generated files" —
// hash dele pode mudar sem o pacote mudar. Por isso o motor vem do
// arquivo estático do pacote (lib/index.js, imutável por versão,
// ~6,8 MB, Apache-2.0, ESM sem imports externos) e o worker confere
// o SHA-256 fixado abaixo ANTES de importar: baixou, conferiu,
// importou via blob. Divergiu: erro honesto, nada executa. Self-host
// dos 6,8 MB no repo foi descartado por ora: incha clone/Pages e a
// publicação labs117 já estourou 413 em lotes; hash fixado dá a
// integridade sem vendorizar. Pesos do modelo continuam vindo do
// Hugging Face pelo próprio WebLLM. Limite honesto: o WebLLM
// 0.2.89 aceita integridade opcional pra config/WASM/tokenizer,
// mas os registros pré-prontos do catálogo não trazem esses hashes
// e o Tradutor ainda não os fixa; os fragmentos de pesos ficam fora
// desse mecanismo. Hash do motor JS NÃO fecha a supply chain
// inteira — ver docs/tutorial-modelo-local.md.
export const WEBLLM_RUNTIME_URL =
  'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@' + WEBLLM_VERSAO + '/lib/index.js';
export const WEBLLM_RUNTIME_SHA256 =
  '2655840c7eb90cd8b310a3e3394a91fae30d20012fd8274e9291d688e88325b5';
export async function sha256Hex(dados, subtle = globalThis.crypto?.subtle) {
  if (!subtle?.digest) throw new Error('este navegador não tem crypto.subtle — não dá pra conferir a integridade do motor local; nada foi executado');
  const buf = await subtle.digest('SHA-256', dados);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Baixa o motor, confere o hash fixado e só então importa. Injetável
// pra teste sem rede. Nunca importa código não conferido.
export async function carregarMotorVerificado({
  url = WEBLLM_RUNTIME_URL, sha256 = WEBLLM_RUNTIME_SHA256,
  fetchImpl = globalThis.fetch, importImpl = (u) => import(u),
  subtle = globalThis.crypto?.subtle,
  criarBlobUrl = (bytes) => URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' })),
  revogarBlobUrl = (u) => URL.revokeObjectURL(u),
} = {}) {
  const resp = await fetchImpl(url);
  if (!resp?.ok) throw new Error('download do motor WebLLM falhou (HTTP ' + (resp?.status ?? '?') + ') — nada foi executado');
  const bytes = await resp.arrayBuffer();
  const hash = await sha256Hex(bytes, subtle);
  if (hash !== sha256)
    throw new Error('integridade do motor WebLLM não confere (SHA-256 divergiu do fixado no Tradutor) — código não conferido não executa; nenhuma API externa foi chamada');
  const blobUrl = criarBlobUrl(bytes);
  try {
    return await importImpl(blobUrl);
  } finally {
    // Sem revoke, cada reinício do worker retém o blob do motor
    // (~6,8 MB) na tabela de URLs do processo. Import assentou
    // (sucesso ou erro), a URL não é mais necessária: o módulo
    // carregado é arquivo único, sem import relativo tardio.
    try { revogarBlobUrl(blobUrl); } catch {}
  }
}
export const MODELOS_LOCAIS = [
  { id: 'smollm2-135m-instruct', porte: 'pequeno', nome: 'SmolLM2 135M', modelId: 'SmolLM2-135M-Instruct-q0f16-MLC', downloadMB: 198, memoriaMB: 360, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'smollm2-360m', porte: 'pequeno', nome: 'SmolLM2 360M', modelId: 'SmolLM2-360M-Instruct-q4f16_1-MLC', downloadMB: 210, memoriaMB: 376, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'lfm2.5-350m', porte: 'pequeno', nome: 'LFM2.5 350M', modelId: 'LFM2.5-350M-q4f16_1-MLC', downloadMB: 293, memoriaMB: 532, licenca: 'LFM Open License — ver cartão', contexto: 4096 },
  { id: 'tinyllama-1.1b-chat-v0.4', porte: 'pequeno', nome: 'TinyLlama 1.1B Chat v0.4', modelId: 'TinyLlama-1.1B-Chat-v0.4-q4f16_1-MLC', downloadMB: 383, memoriaMB: 697, licenca: 'Apache-2.0', contexto: 2048 },
  { id: 'tinyllama-1.1b-chat-v1.0', porte: 'pequeno', nome: 'TinyLlama 1.1B Chat v1.0', modelId: 'TinyLlama-1.1B-Chat-v1.0-q4f16_1-MLC', downloadMB: 383, memoriaMB: 697, licenca: 'Apache-2.0', contexto: 2048 },
  { id: 'gemma3-1b-it', porte: 'pequeno', nome: 'Gemma 3 1B', modelId: 'gemma3-1b-it-q4f16_1-MLC', downloadMB: 391, memoriaMB: 711, licenca: 'Termos Gemma — ver cartão', contexto: 4096 },
  { id: 'llama-3.2-1b-instruct', porte: 'pequeno', nome: 'Llama 3.2 1B', modelId: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', downloadMB: 483, memoriaMB: 879, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'qwen2-0.5b-instruct', porte: 'pequeno', nome: 'Qwen2 0.5B', modelId: 'Qwen2-0.5B-Instruct-q4f16_1-MLC', downloadMB: 520, memoriaMB: 945, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2.5-0.5b', porte: 'pequeno', nome: 'Qwen2.5 0.5B', modelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', downloadMB: 270, memoriaMB: 945, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2.5-coder-0.5b-instruct', porte: 'pequeno', nome: 'Qwen2.5-Coder 0.5B', modelId: 'Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC', downloadMB: 520, memoriaMB: 945, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen3-0.6b-gguf', porte: 'pequeno', nome: 'Qwen3 0.6B GGUF', modelId: 'unsloth/Qwen3-0.6B-GGUF/Qwen3-0.6B-Q4_K_M.gguf', downloadMB: 378, memoriaMB: 1000, licenca: 'Apache-2.0', contexto: 512, raciocina: false },
  { id: 'lfm2.5-1.2b-instruct', porte: 'médio', nome: 'LFM2.5 1.2B', modelId: 'LFM2.5-1.2B-Instruct-q4f16_1-MLC', downloadMB: 551, memoriaMB: 1001, licenca: 'LFM Open License — ver cartão', contexto: 4096 },
  { id: 'qwen2.5-0.5b-gguf', porte: 'pequeno', nome: 'Qwen2.5 0.5B GGUF', modelId: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF/qwen2.5-0.5b-instruct-q4_k_m.gguf', downloadMB: 491, memoriaMB: 1100, licenca: 'Apache-2.0', contexto: 512, raciocina: false },
  { id: 'qwen3.5-0.8b-gguf', porte: 'pequeno', nome: 'Qwen3.5 0.8B GGUF', modelId: 'unsloth/Qwen3.5-0.8B-GGUF/Qwen3.5-0.8B-Q4_K_M.gguf', downloadMB: 533, memoriaMB: 1200, licenca: 'Apache-2.0', contexto: 512, raciocina: false },
  { id: 'qwen3-0.6b', porte: 'médio', nome: 'Qwen3 0.6B', modelId: 'Qwen3-0.6B-q4f16_1-MLC', downloadMB: 772, memoriaMB: 1403, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'gemma-2b-it', porte: 'médio', nome: 'Gemma 2B (antigo)', modelId: 'gemma-2b-it-q4f16_1-MLC', downloadMB: 812, memoriaMB: 1477, licenca: 'Termos Gemma — ver cartão', contexto: 4096 },
  { id: 'minicpm5-2b', porte: 'médio', nome: 'MiniCPM5 2B', modelId: 'MiniCPM5-2B-q4f16_1-MLC', downloadMB: 872, memoriaMB: 1586, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'qwen3.5-0.8b', porte: 'médio', nome: 'Qwen3.5 0.8B', modelId: 'Qwen3.5-0.8B-q4f16_1-MLC', downloadMB: 896, memoriaMB: 1629, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'qwen2-1.5b-instruct', porte: 'médio', nome: 'Qwen2 1.5B', modelId: 'Qwen2-1.5B-Instruct-q4f16_1-MLC', downloadMB: 897, memoriaMB: 1630, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2-math-1.5b-instruct', porte: 'médio', nome: 'Qwen2-Math 1.5B', modelId: 'Qwen2-Math-1.5B-Instruct-q4f16_1-MLC', downloadMB: 897, memoriaMB: 1630, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2.5-1.5b', porte: 'médio', nome: 'Qwen2.5 1.5B', modelId: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', downloadMB: 880, memoriaMB: 1630, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2.5-coder-1.5b-instruct', porte: 'médio', nome: 'Qwen2.5-Coder 1.5B', modelId: 'Qwen2.5-Coder-1.5B-Instruct-q4f16_1-MLC', downloadMB: 897, memoriaMB: 1630, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2.5-math-1.5b-instruct', porte: 'médio', nome: 'Qwen2.5-Math 1.5B', modelId: 'Qwen2.5-Math-1.5B-Instruct-q4f16_1-MLC', downloadMB: 897, memoriaMB: 1630, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'smollm2-1.7b-instruct', porte: 'médio', nome: 'SmolLM2 1.7B', modelId: 'SmolLM2-1.7B-Instruct-q4f16_1-MLC', downloadMB: 976, memoriaMB: 1774, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'olmo-2-0425-1b-instruct', porte: 'médio', nome: 'OLMo 2 1B', modelId: 'OLMo-2-0425-1B-Instruct-q4f16_1-MLC', downloadMB: 977, memoriaMB: 1777, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'gemma-2-2b-it', porte: 'médio', nome: 'Gemma 2 2B', modelId: 'gemma-2-2b-it-q4f16_1-MLC', downloadMB: 1042, memoriaMB: 1895, licenca: 'Termos Gemma — ver cartão', contexto: 4096 },
  { id: 'gemma-2-2b-jpn-it', porte: 'médio', nome: 'Gemma 2 2B japonês', modelId: 'gemma-2-2b-jpn-it-q4f16_1-MLC', downloadMB: 1042, memoriaMB: 1895, licenca: 'Termos Gemma — ver cartão', contexto: 4096 },
  { id: 'qwen3-1.7b', porte: 'médio', nome: 'Qwen3 1.7B', modelId: 'Qwen3-1.7B-q4f16_1-MLC', downloadMB: 1120, memoriaMB: 2037, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'smollm3-3b', porte: 'médio', nome: 'SmolLM3 3B', modelId: 'SmolLM3-3B-q4f16_1-MLC', downloadMB: 1129, memoriaMB: 2053, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'stablelm-2-zephyr-1-6b', porte: 'médio', nome: 'StableLM 2 Zephyr 1.6B', modelId: 'stablelm-2-zephyr-1_6b-q4f16_1-MLC', downloadMB: 1148, memoriaMB: 2088, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'qwen3.5-2b', porte: 'médio', nome: 'Qwen3.5 2B', modelId: 'Qwen3.5-2B-q4f16_1-MLC', downloadMB: 1235, memoriaMB: 2245, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'hermes-3-llama-3.2-3b', porte: 'médio', nome: 'Hermes 3 Llama 3.2 3B', modelId: 'Hermes-3-Llama-3.2-3B-q4f16_1-MLC', downloadMB: 1245, memoriaMB: 2264, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'llama-3.2-3b-instruct', porte: 'médio', nome: 'Llama 3.2 3B', modelId: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', downloadMB: 1245, memoriaMB: 2264, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'hy-mt3-1.8b-q4', porte: 'grande', nome: 'Tencent Hy-MT3 1.8B Q4_K_M', modelId: 'tencent/Hy-MT3-1.8B-GGUF', downloadMB: 1286, memoriaMB: 2338, licenca: 'Apache-2.0', contexto: 8192 },
  { id: 'qwen2.5-3b-instruct', porte: 'grande', nome: 'Qwen2.5 3B', modelId: 'Qwen2.5-3B-Instruct-q4f16_1-MLC', downloadMB: 1378, memoriaMB: 2505, licenca: 'Qwen Research (não comercial) — ver cartão', contexto: 4096 },
  { id: 'qwen2.5-coder-3b-instruct', porte: 'grande', nome: 'Qwen2.5-Coder 3B', modelId: 'Qwen2.5-Coder-3B-Instruct-q4f16_1-MLC', downloadMB: 1378, memoriaMB: 2505, licenca: 'Qwen Research (não comercial) — ver cartão', contexto: 4096 },
  { id: 'ministral-3-3b-instruct-2512-bf16', porte: 'grande', nome: 'Ministral 3 3B Instruct', modelId: 'Ministral-3-3B-Instruct-2512-BF16-q4f16_1-MLC', downloadMB: 1575, memoriaMB: 2864, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'ministral-3-3b-reasoning-2512', porte: 'grande', nome: 'Ministral 3 3B Reasoning', modelId: 'Ministral-3-3B-Reasoning-2512-q4f16_1-MLC', downloadMB: 1575, memoriaMB: 2864, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'redpajama-incite-chat-3b-v1', porte: 'grande', nome: 'RedPajama INCITE Chat 3B', modelId: 'RedPajama-INCITE-Chat-3B-v1-q4f16_1-MLC', downloadMB: 1635, memoriaMB: 2972, licenca: 'Apache-2.0', contexto: 2048 },
  { id: 'gemma-4-e2b-it', porte: 'grande', nome: 'Gemma 4 E2B', modelId: 'gemma-4-E2B-it-q4f16_1-MLC', downloadMB: 1863, memoriaMB: 3387, licenca: 'Termos Gemma — ver cartão', contexto: 4096 },
  { id: 'qwen3-4b', porte: 'grande', nome: 'Qwen3 4B', modelId: 'Qwen3-4B-q4f16_1-MLC', downloadMB: 1888, memoriaMB: 3432, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'phi-4-mini-instruct', porte: 'grande', nome: 'Phi-4 mini', modelId: 'Phi-4-mini-instruct-q4f16_1-MLC', downloadMB: 1891, memoriaMB: 3438, licenca: 'MIT', contexto: 4096 },
  { id: 'phi-3-mini-4k-instruct', porte: 'grande', nome: 'Phi-3 mini 4k (antigo)', modelId: 'Phi-3-mini-4k-instruct-q4f16_1-MLC', downloadMB: 2020, memoriaMB: 3672, licenca: 'MIT', contexto: 4096 },
  { id: 'phi-3.5-mini-instruct', porte: 'grande', nome: 'Phi-3.5 mini', modelId: 'Phi-3.5-mini-instruct-q4f16_1-MLC', downloadMB: 2020, memoriaMB: 3672, licenca: 'MIT', contexto: 4096 },
  { id: 'qwen3.5-4b', porte: 'grande', nome: 'Qwen3.5 4B', modelId: 'Qwen3.5-4B-q4f16_1-MLC', downloadMB: 2127, memoriaMB: 3868, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'hermes-2-pro-mistral-7b', porte: 'grande', nome: 'Hermes 2 Pro Mistral 7B', modelId: 'Hermes-2-Pro-Mistral-7B-q4f16_1-MLC', downloadMB: 2218, memoriaMB: 4033, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'mistral-7b-instruct-v0.2', porte: 'grande', nome: 'Mistral 7B v0.2', modelId: 'Mistral-7B-Instruct-v0.2-q4f16_1-MLC', downloadMB: 2515, memoriaMB: 4573, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'mistral-7b-instruct-v0.3', porte: 'grande', nome: 'Mistral 7B v0.3', modelId: 'Mistral-7B-Instruct-v0.3-q4f16_1-MLC', downloadMB: 2515, memoriaMB: 4573, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'neuralhermes-2.5-mistral-7b', porte: 'grande', nome: 'NeuralHermes 2.5 Mistral 7B', modelId: 'NeuralHermes-2.5-Mistral-7B-q4f16_1-MLC', downloadMB: 2515, memoriaMB: 4573, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'openhermes-2.5-mistral-7b', porte: 'grande', nome: 'OpenHermes 2.5 Mistral 7B', modelId: 'OpenHermes-2.5-Mistral-7B-q4f16_1-MLC', downloadMB: 2515, memoriaMB: 4573, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'wizardmath-7b-v1.1', porte: 'grande', nome: 'WizardMath 7B', modelId: 'WizardMath-7B-V1.1-q4f16_1-MLC', downloadMB: 2515, memoriaMB: 4573, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'hermes-3-llama-3.1-8b', porte: 'grande', nome: 'Hermes 3 Llama 3.1 8B', modelId: 'Hermes-3-Llama-3.1-8B-q4f16_1-MLC', downloadMB: 2682, memoriaMB: 4876, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'hermes-2-pro-llama-3-8b', porte: 'grande', nome: 'Hermes 2 Pro Llama 3 8B', modelId: 'Hermes-2-Pro-Llama-3-8B-q4f16_1-MLC', downloadMB: 2737, memoriaMB: 4976, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'hermes-2-theta-llama-3-8b', porte: 'grande', nome: 'Hermes 2 Theta Llama 3 8B', modelId: 'Hermes-2-Theta-Llama-3-8B-q4f16_1-MLC', downloadMB: 2737, memoriaMB: 4976, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'deepseek-r1-distill-llama-8b', porte: 'gigante', nome: 'DeepSeek R1 Distill Llama 8B', modelId: 'DeepSeek-R1-Distill-Llama-8B-q4f16_1-MLC', downloadMB: 2751, memoriaMB: 5001, licenca: 'MIT', contexto: 4096, raciocina: true },
  { id: 'llama-3-8b-instruct', porte: 'gigante', nome: 'Llama 3 8B', modelId: 'Llama-3-8B-Instruct-q4f16_1-MLC', downloadMB: 2751, memoriaMB: 5001, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'llama-3.1-8b-instruct', porte: 'gigante', nome: 'Llama 3.1 8B', modelId: 'Llama-3.1-8B-Instruct-q4f16_1-MLC', downloadMB: 2751, memoriaMB: 5001, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'deepseek-r1-distill-qwen-7b', porte: 'gigante', nome: 'DeepSeek R1 Distill Qwen 7B', modelId: 'DeepSeek-R1-Distill-Qwen-7B-q4f16_1-MLC', downloadMB: 2809, memoriaMB: 5107, licenca: 'MIT', contexto: 4096, raciocina: true },
  { id: 'qwen2-7b-instruct', porte: 'gigante', nome: 'Qwen2 7B', modelId: 'Qwen2-7B-Instruct-q4f16_1-MLC', downloadMB: 2809, memoriaMB: 5107, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'qwen2-math-7b-instruct', porte: 'gigante', nome: 'Qwen2-Math 7B', modelId: 'Qwen2-Math-7B-Instruct-q4f16_1-MLC', downloadMB: 2809, memoriaMB: 5107, licenca: 'ver licença no cartão do modelo', contexto: 4096 },
  { id: 'qwen2.5-7b-instruct', porte: 'gigante', nome: 'Qwen2.5 7B', modelId: 'Qwen2.5-7B-Instruct-q4f16_1-MLC', downloadMB: 2809, memoriaMB: 5107, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen2.5-coder-7b-instruct', porte: 'gigante', nome: 'Qwen2.5-Coder 7B', modelId: 'Qwen2.5-Coder-7B-Instruct-q4f16_1-MLC', downloadMB: 2809, memoriaMB: 5107, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'qwen3-8b', porte: 'gigante', nome: 'Qwen3 8B', modelId: 'Qwen3-8B-q4f16_1-MLC', downloadMB: 3133, memoriaMB: 5696, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'gemma-2-9b-it', porte: 'gigante', nome: 'Gemma 2 9B', modelId: 'gemma-2-9b-it-q4f16_1-MLC', downloadMB: 3532, memoriaMB: 6422, licenca: 'Termos Gemma — ver cartão', contexto: 4096 },
  { id: 'qwen3.5-9b', porte: 'gigante', nome: 'Qwen3.5 9B', modelId: 'Qwen3.5-9B-q4f16_1-MLC', downloadMB: 3538, memoriaMB: 6433, licenca: 'Apache-2.0', contexto: 4096, raciocina: true },
  { id: 'olmo-2-1124-7b-instruct', porte: 'gigante', nome: 'OLMo 2 7B', modelId: 'OLMo-2-1124-7B-Instruct-q4f16_1-MLC', downloadMB: 3563, memoriaMB: 6479, licenca: 'Apache-2.0', contexto: 4096 },
  { id: 'llama-2-7b-chat-hf', porte: 'gigante', nome: 'Llama 2 7B Chat', modelId: 'Llama-2-7b-chat-hf-q4f16_1-MLC', downloadMB: 3712, memoriaMB: 6749, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'llama-2-13b-chat-hf', porte: 'gigante', nome: 'Llama 2 13B Chat', modelId: 'Llama-2-13b-chat-hf-q4f16_1-MLC', downloadMB: 6498, memoriaMB: 11814, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'llama-3-70b-instruct', porte: 'gigante', nome: 'Llama 3 70B', modelId: 'Llama-3-70B-Instruct-q3f16_1-MLC', downloadMB: 17134, memoriaMB: 31153, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
  { id: 'llama-3.1-70b-instruct', porte: 'gigante', nome: 'Llama 3.1 70B', modelId: 'Llama-3.1-70B-Instruct-q3f16_1-MLC', downloadMB: 17134, memoriaMB: 31153, licenca: 'licença Llama (Meta) — ver cartão', contexto: 4096 },
];
// Aparelho/qualidade derivados do porte (catálogo grande demais
// pra escrever um por um sem inventar): honesto por faixa.
for (const m of MODELOS_LOCAIS) {
  m.runtime = (m.id === 'hy-mt3-1.8b-q4' || m.id.endsWith('-gguf')) ? 'wllama-gguf'
    : m.id === 'smollm2-135m-instruct' ? 'webllm-webgpu+wasm-cpu-reserva'
    : 'webllm-webgpu';
  m.aparelho = m.porte === 'pequeno' ? 'leve: celular talvez aguente (moto g15 ainda sem prova); qualidade fraca, confira tudo'
    : m.porte === 'médio' ? 'médio: celular forte ou computador comum; no celular fraco pode fechar a aba'
    : m.porte === 'grande' ? 'pesado: computador bom; celular comum, melhor não'
    : 'gigante: computador de NASA da tia que fugiu da Iugoslávia (brincadeira); celular, não';
  m.qualidade = m.porte === 'pequeno' ? 'fraca' : m.porte === 'médio' ? 'fraca a média' : 'média, ainda abaixo de IA grande';
}
export const MODELO_LOCAL_PADRAO = MODELOS_LOCAIS.find(m => m.id === 'qwen3-0.6b-gguf');
// 1.2.7 (instrucao externa auditada, Gustavo mandou seguir sem
// encolher nada): principal REAL wllama GGUF Qwen3.5 0.8B Q4_K_M
// ~533 MB Apache-2.0 do Hugging Face pro OPFS, CPU 1 fio, sem
// WebGPU. Reserva Qwen3 0.6B GGUF ~378 MB. MLC 0.8B/2B/Gemma/
// Smol/Hy continuam no catalogo avancado/reserva, nada removido.
// Foco japones<->portugues e japones<->ingles, outras linguas ficam.
// Campo G15 NAO PROVADO; SHA/bytes/revisao GGUF fixados e conferidos no worker antes de executar (v1.2.170).
export const MODELO_PRINCIPAL_ID = 'qwen3-0.6b-gguf';
export const QWEN_GGUF_CONFIG = Object.freeze({
  n_gpu_layers: 0, n_ctx: 512, n_batch: 64, n_threads: 1,
  parallelDownloads: 1, enable_thinking: false, max_tokens: 128,
  temperature: 0.2, textoSomente: true, carregaSoNoToque: true });
export const QWEN_GGUF_PINOS = Object.freeze({
  'qwen3.5-0.8b-gguf': Object.freeze({ id: 'qwen3.5-0.8b-gguf',
    nome: 'Qwen3.5 0.8B GGUF', arquivo: 'qwen3.5-0.8b-q4_k_m.gguf',
    repo: 'unsloth/Qwen3.5-0.8B-GGUF', licenca: 'Apache-2.0',
    downloadMB: 533, bytes: 532517120, bytesAprox: 532517120, revisao: '6ab461498e2023f6e3c1baea90a8f0fe38ab64d0',
    url: 'https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF/resolve/6ab461498e2023f6e3c1baea90a8f0fe38ab64d0/Qwen3.5-0.8B-Q4_K_M.gguf',
    wllamaVersao: '4.1.0', wllamaLicenca: 'MIT',
    quemTrabalhou: 'wllama-qwen08', config: QWEN_GGUF_CONFIG,
    sha256: 'bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517' }),
  'qwen3-0.6b-gguf': Object.freeze({ id: 'qwen3-0.6b-gguf',
    nome: 'Qwen3 0.6B GGUF', arquivo: 'qwen3-0.6b-q4_k_m.gguf',
    repo: 'unsloth/Qwen3-0.6B-GGUF', licenca: 'Apache-2.0',
    downloadMB: 378, bytes: 396705472, bytesAprox: 396705472, revisao: '50968a4468ef4233ed78cd7c3de230dd1d61a56b',
    url: 'https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/50968a4468ef4233ed78cd7c3de230dd1d61a56b/Qwen3-0.6B-Q4_K_M.gguf',
    wllamaVersao: '4.1.0', wllamaLicenca: 'MIT',
    quemTrabalhou: 'wllama-qwen06', config: QWEN_GGUF_CONFIG,
    sha256: 'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a' }),
  'qwen2.5-0.5b-gguf': Object.freeze({ id: 'qwen2.5-0.5b-gguf',
    nome: 'Qwen2.5 0.5B GGUF', arquivo: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
    repo: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF', licenca: 'Apache-2.0',
    downloadMB: 491, bytes: 491400032, bytesAprox: 491400032, revisao: '9217f5db79a29953eb74d5343926648285ec7e67',
    url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf',
    wllamaVersao: '4.1.0', wllamaLicenca: 'MIT',
    quemTrabalhou: 'wllama-qwen25-05', config: QWEN_GGUF_CONFIG,
    sha256: '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db' }),
});
// Integradora 11-13: configuracao conferivel do Qwen GGUF.
// Quantizacao vem do arquivo/URL pinados (Q4_K_M), nunca de um
// objeto externo declarando configurado. Threads seguem o plano
// do aparelho: Pages sem COOP/COEP = 1 fio honesto; isolado e
// fraco = teto 2. Cache exato nao usa pagina sozinha como chave
// (mesma pagina pode mudar lingua/glossario/texto); checkpoint
// de pagina continua no guardado/Retomar confirmado. Memoria
// liberada e temperatura sem instrumento sao null.
export function planoConfigQwenGguf(modeloId = MODELO_PRINCIPAL_ID,
    ambiente = {}) {
  const pinos = QWEN_GGUF_PINOS[modeloId];
  if (!pinos) throw new Error('modelo GGUF desconhecido: ' + modeloId);
  const plano = planoThreadsMotorLocal(ambiente);
  const quantizacao = /q4_k_m/i.test(pinos.arquivo + ' ' + pinos.url)
    ? 'Q4_K_M' : 'nao-nomeada-no-pino';
  return Object.freeze({ modeloId, nome: pinos.nome,
    arquivo: pinos.arquivo, quantizacao, threads: plano.nThreads,
    threadsMotivo: plano.motivo, contextoTokens: 512,
    cache: Object.freeze({ tetoEntradas: 128,
      escopo: 'modelo-linguas-glossario-texto-exato' }),
    checkpointPagina: 'guardado-retomar-confirmado',
    descarregar: 'aguardar-confirmacao-worker',
    memoriaLiberadaMB: null, temperatura: null });
}
export function chaveCacheQwenGguf({ modeloId = '', origem = '',
    destino = '', glossario = '', texto = '' } = {}) {
  return [modeloId, origem, destino, glossario, texto].join('|');
}
export function maxTokensQwenGguf(texto=''){return Math.max(32,Math.min(256,24+Math.ceil(String(texto||'').length*1.2)));}
// Externa GPU 25/12: adaptador obtido nao aprova GPU util. So
// aprova com caminho de medicao: mesmo prompt/modelo/hash,
// camadas reais CPU x GPU (n_gpu_layers pedido e efetivo do
// worker), ms medidos dos dois lados, validadores iguais.
// PSS e gpuUtil sem instrumento ficam null nomeados, nunca
// inventados; sem medicao completa, estado nao-aprovado.
export function medicaoGpuCpuQwen(m = {}) {
  const faltas = [];
  const num = v => Number.isFinite(Number(v)) && v != null && v !== '' ? Number(v) : null;
  const cpuMs = num(m.cpuMs), gpuMs = num(m.gpuMs);
  const camadasCpu = num(m.camadasCpu), camadasGpu = num(m.camadasGpu);
  const camadasTotal = num(m.camadasTotal);
  if (!m.modeloId || !m.sha256 || m.sha256 === 'nao-fixado-nomeado') faltas.push('modelo-hash-nao-identificado');
  if (!m.promptHash) faltas.push('prompt-sem-hash-mesmo-teste');
  if (cpuMs == null || gpuMs == null) faltas.push('ms-cpu-gpu-nao-medidos');
  if (camadasCpu == null || camadasGpu == null || camadasTotal == null ||
      camadasCpu + camadasGpu !== camadasTotal || camadasGpu <= 0)
    faltas.push('camadas-reais-cpu-gpu-nao-provadas');
  if (m.validadorCpu !== true || m.validadorGpu !== true) faltas.push('validadores-nao-iguais');
  if (m.aparelho !== 'Moto G15') faltas.push('aparelho-nao-nomeado-g15');
  const ganhoPct = cpuMs && gpuMs ? Math.round((1 - gpuMs / cpuMs) * 1000) / 10 : null;
  const aprovado = !faltas.length && ganhoPct >= 10;
  return Object.freeze({ estado: aprovado ? 'gpu-util-aprovada-medida'
      : faltas.length ? 'gpu-nao-aprovada-sem-medicao' : 'gpu-medida-sem-ganho',
    aprovado, faltas, ganhoPct, cpuMs, gpuMs,
    camadasCpu, camadasGpu, camadasTotal,
    pssMB: num(m.pssMB), gpuUtil: num(m.gpuUtil),
    naoMedidos: [num(m.pssMB) == null && 'pss', num(m.gpuUtil) == null && 'gpuUtil'].filter(Boolean),
    instrumento: m.instrumento || 'worker-ms-camadas-validador' });
}
export function promptQwenGguf(texto, { origem = 'Japanese',
    destino = 'Brazilian Portuguese', glossario = '', reforco = false } = {}) {
  return '/no_think\nTranslate ' + origem + ' to ' + destino +
    '. Only translation, preserve names/numbers/breaks.' +
    (reforco ? ' The previous attempt kept source text: translate every word now.' : '') +
    (glossario ? ' Glossary: ' + glossario : '') +
    '\nSource:\n' + String(texto || '') + '\nTranslation:';
}
export function limparSaidaQwenGguf(saida) {
  return String(saida || '')
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, '')
    .replace(/[\/／]\s*no[\s_-]*think\b/gi, '')
    .replace(/^\s*(translation|tradução|traducao)\s*:\s*/i, '')
    .replace(/^["“”']+|["“”']+$/g, '').trim();
}
export function saidaQwenValida(saida, entrada, destino='') {
  const s = limparSaidaQwenGguf(saida);
  if (!s || s === String(entrada || '').trim()) return false;
  // Destino chega como nome ("Japanese") ou código ("ja"); fora de
  // japonês/chinês/coreano vale qualquer alfabeto, não só o latino.
  const cjk = (s.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length;
  const letras = (s.match(/\p{L}/gu) || []).length - cjk;
  if (/^(ja|jpn|zh|zho|ko|kor)([-_]|$)|japon|japanese|chin|corean|korean/i.test(destino)) return cjk > 0;
  return letras > 0 && cjk <= letras;
}
export function modeloLocalPorId(id) {
  return MODELOS_LOCAIS.find(m => m.id === id || m.modelId === id) || MODELO_LOCAL_PADRAO;
}
export function ehModeloLocal(k = {}) {
  return k?.provider === 'local-webllm' || k?.local === true;
}
export function agenteModeloLocal(modelo = MODELO_LOCAL_PADRAO) {
  const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
  return { provider: 'local-webllm', local: true, key: '', endpoint: '',
    name: 'Modelo local · ' + m.nome + ' (no aparelho, sem fichinha)',
    nick: 'Modelo local', model: m.modelId, modeloLocalId: m.id };
}
// Detecção sem baixar nada: só pergunta ao navegador se há WebGPU,
// adaptador e shader-f16 (os builds q4f16 exigem). Não cria worker,
// não importa runtime, não toca rede.
export async function detectarWebGPU(nav = globalThis.navigator, { prazoMs = 5000 } = {}) {
  if (!nav?.gpu?.requestAdapter)
    return { ok: false, webgpu: false, shaderF16: false,
      navigatorGpu: 'ausente', adapter: 'nao-tentado',
      motivo: 'este navegador não mostra WebGPU — a modelo local não roda aqui; nada foi baixado' };
  let adapter = null;
  let timer;
  try { adapter = await Promise.race([nav.gpu.requestAdapter(), new Promise(r=>{timer=setTimeout(()=>r(null),prazoMs);})]); }
  catch { adapter = null; } finally { clearTimeout(timer); }
  if (!adapter)
    return { ok: false, webgpu: true, shaderF16: false,
      navigatorGpu: 'presente', adapter: 'nulo',
      motivo: 'WebGPU existe, mas nenhum adaptador de GPU respondeu — a modelo local não roda aqui; nada foi baixado' };
  const shaderF16 = !!adapter.features?.has?.('shader-f16');
  if (!shaderF16)
    return { ok: false, webgpu: true, shaderF16: false,
      navigatorGpu: 'presente', adapter: 'obtido-sem-shader-f16',
      motivo: 'a GPU deste aparelho não tem shader-f16, que os modelos locais do Tradutor exigem — nada foi baixado e nenhuma API externa foi chamada' };
  return { ok: true, webgpu: true, shaderF16: true,
    navigatorGpu: 'presente', adapter: 'obtido',
    motivo: 'WebGPU com shader-f16 detectado, sem baixar nada' };
}
// Capacidade unificada (externas 22/12 adaptadas): deviceMemory
// nao existe no Safari/iOS (memoria = nao-medida, nunca numero
// inventado), requestAdapter real ja esta em detectarWebGPU,
// iOS Smol135 primeiro, Android 4GB Smol135 real primeiro
// (198MB download/360MB memoria do catalogo, nao 70MB), Hy
// wllama CPU nao exige WebGPU. Decisao Gustavo 22/12 22:55:
// "nao ha nenhuma barreira em lugar nenhum" — Hy permitido
// tambem em 4GB, so confirmado, risco nomeado, sem promessa.
export function detectarCapacidadeLocal({ userAgent = '', deviceMemory = null,
    hardwareConcurrency = null, webgpuOk = null } = {}) {
  const ua = String(userAgent || '');
  const ios = /iPad|iPhone|iPod/i.test(ua);
  const android = /Android/i.test(ua);
  const mem = Number(deviceMemory) || null;
  const desktop = /Windows|Macintosh|Mac OS|X11|Linux x86_64|CrOS/i.test(ua) && !android;
  const plataforma = ios ? 'ios' : android ? 'android' : desktop ? 'desktop' : 'nao-identificada';
  let motorRecomendado = 'qwen3-0.6b-gguf';
  const podeHy = true; // sem barreira; confirmacao e salvaguarda
  let ordemFallback = ['qwen3-0.6b-gguf', 'qwen3.5-0.8b-gguf', 'smollm2-135m-instruct', 'hy-mt3-1.8b-q4'];
  if (!ios && mem && mem >= 8) {
    motorRecomendado = 'hy-mt3-1.8b-q4';
    ordemFallback = ['hy-mt3-1.8b-q4', 'smollm2-360m', 'smollm2-135m-instruct'];
  } else if (!ios && !android && mem && mem >= 4) {
    motorRecomendado = 'qwen3-0.6b-gguf';
    ordemFallback = ['qwen3-0.6b-gguf', 'qwen3.5-0.8b-gguf', 'smollm2-360m', 'smollm2-135m-instruct', 'hy-mt3-1.8b-q4'];
  }
  return { plataforma, isIOS: ios, isAndroid: android, isMobile: ios || android,
    memoriaGB: mem, memoriaEstado: mem ? 'deviceMemory' : 'nao-medida',
    nucleosCPU: Number(hardwareConcurrency) || null, webgpuOk,
    motorRecomendado, podeHy, ordemFallback,
    hyEstado: (!mem || mem <= 4) ? 'permitido-confirmado-risco-4gb'
      : 'permitido-confirmado',
    texto: (ios ? 'iOS: Smol135 primeiro (memoria nao-medida no Safari). '
      : android && (!mem || mem <= 4) ? 'Android fraco/4GB: Smol135 real primeiro/reserva. '
      : 'Smol leve primeiro/reserva. ') +
      'Hy especialista sem barreira, so com confirmacao explicita mostrando ' +
      '1.348.432.160 bytes e RAM estimada 2338 MB (estimativa nao verificada), ' +
      'um motor residente por vez, n_gpu_layers 0 no fraco, contexto curto ' +
      'por balao; risco calor/memoria NAO PROVADOS, campo frio futuro decide.' };
}
// Instrumentacao honesta p/ auditoria.json/log (externa 22:35):
// runtime escolhido + navigator.gpu + adapter + heap nomeado.
// Heap JS nao e RAM total; sem medida = nomeado, nunca '?'.
export function registroRuntimeAuditoria({ deteccao = null,
    runtimeEscolhido = 'nao-escolhido', perf = globalThis.performance } = {}) {
  const heap = perf?.memory?.usedJSHeapSize
    ? Math.round(perf.memory.usedJSHeapSize / 1048576) : null;
  return { runtimeEscolhido: String(runtimeEscolhido || 'nao-escolhido'),
    navigatorGpu: deteccao?.navigatorGpu || 'nao-tentado',
    adapter: deteccao?.adapter || 'nao-tentado',
    webgpuOk: !!deteccao?.ok,
    heapJsUsadoMB: heap,
    heapTexto: heap == null
      ? 'Heap JS nao-medido neste navegador — nao e RAM total.'
      : 'Heap JS medido: ' + heap + ' MB — nao e RAM total do aparelho.' };
}
export async function aparelhoAuditoria(nav = globalThis.navigator) {
  let bateria = { estado: 'indisponivel-nomeado' };
  try { const b = await nav?.getBattery?.();
    if (b) bateria = { estado: 'medido',
      nivelPct: Math.round(b.level * 100), carregando: !!b.charging };
  } catch {}
  return { bateria, termico: { estado: 'indisponivel-nomeado',
    motivo: 'calor NAO MEDIDO neste navegador' } };
}
export async function detectarCapacidadeAtual(nav = globalThis.navigator) {
  const gpu = await detectarWebGPU(nav).catch(() => ({ ok: false,
    navigatorGpu: 'nao-tentado', adapter: 'nao-tentado' }));
  const cap = detectarCapacidadeLocal({ userAgent: nav?.userAgent || '',
    deviceMemory: nav?.deviceMemory ?? null,
    hardwareConcurrency: nav?.hardwareConcurrency ?? null, webgpuOk: !!gpu.ok });
  cap.runtimeAuditoria = registroRuntimeAuditoria({ deteccao: gpu,
    runtimeEscolhido: cap.motorRecomendado.endsWith('-gguf') || cap.motorRecomendado === 'hy-mt3-1.8b-q4'
      ? 'wllama-gguf-cpu' : (gpu.ok ? 'webllm-webgpu' : 'wasm-cpu-reserva') });
  return cap;
}
// Contexto do modelo pequeno é 4k tokens: prompt gigante (mula/ZIP/
// log) é cortado com marca honesta, guardando começo e fim. A
// instrução de português vai sempre, porque modelo pequeno erra a
// língua fácil. Qualidade fraca é dita, nunca disfarçada.
// Envelope igual ao da Sala (auditoria 11/12/2026): prompt 4500,
// resposta 400. Antes o Tradutor aceitava 9000/1200 e a geração
// local ficava muda fora do critério escrito.
export const PROMPT_LOCAL_MAX_CHARS = 4500;
export const MAX_TOKENS_LOCAL = 400;
export function promptLocal(prompt = '') {
  let texto = String(prompt || '');
  if (texto.length > PROMPT_LOCAL_MAX_CHARS) {
    const cabeca = texto.slice(0, 1600);
    const cauda = texto.slice(-(PROMPT_LOCAL_MAX_CHARS - 1600 - 120));
    texto = cabeca + '\n\n[…corte honesto da modelo local: o meio não coube no modelo pequeno…]\n\n' + cauda;
  }
  return 'Responda em português simples e curto. Você é um modelo pequeno rodando no aparelho da pessoa: se não souber, diga que não sabe; não invente fato, número nem fonte.\n\n' + texto;
}
export function textoConfirmacaoDownload(modelo = MODELO_LOCAL_PADRAO) {
  const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
  const pinos = QWEN_GGUF_PINOS[m.id];
  if (pinos) return 'Baixar ' + pinos.nome + ' (~' + pinos.downloadMB +
    ' MB, Apache-2.0) do Hugging Face direto pro OPFS deste aparelho?\n\n' +
    'Motor wllama MIT pinado via CDN (wasm nao vai no snapshot de texto do GitHub, limite nomeado). ' +
    'CPU 1 fio, n_ctx 512, so texto, foco japones-portugues/ingles, outras linguas continuam. ' +
    'Progresso so bytes reais; se ja baixou, reusa OPFS sem baixar de novo. ' +
    'SHA-256, bytes exatos e revisao do GGUF fixados nos pinos e conferidos antes de executar. ' +
    'Um motor por vez; nada do guardado/chaves/cache e limpo. Campo G15 NAO PROVADO.\n\nBaixar agora?';
  return 'Baixar o modelo local ' + m.nome + ' (' + m.porte + ', licença ' + m.licenca + ')?\n\n' +
    'Download estimado: cerca de ' + m.downloadMB + ' MB, uma vez só, do Hugging Face (pesos, WASM e tokenizer, ainda sem hash fixado pela Sala) e do jsDelivr (motor WebLLM ' + WEBLLM_VERSAO + ', esse sim conferido por SHA-256 fixado no Tradutor antes de rodar). O cache do navegador não tem assinatura da Sala. ' +
    'Memória estimada ao rodar: cerca de ' + m.memoriaMB + ' MB. Um modelo por vez; aparelho fraco pode ficar lento, esquentar ou fechar a aba.\n\n' +
    'Depois do download ele traduz neste aparelho, sem chave, sem chamada de API e sem gastar fichinha. ' + m.aparelho + '. ' +
    'O download mostra ao hospedeiro seu endereço de internet e qual modelo baixou; o texto do livro não sai do aparelho. ' +
    'Modelo pequeno erra mais: qualidade ' + m.qualidade + ', confira nomes, números e glossário. Dá pra apagar o cache depois.\n\nBaixar agora?';
}
// Cliente RPC do worker isolado. O worker não tem acesso ao DOM nem
// ao localStorage (chaves guardadas ficam fora do alcance dele);
// recebe só o prompt e devolve texto. Um worker, um modelo por vez.
export const WATCHDOG_ABORT_MS = 15000;
// Aula JS 11/12/2026 (D2): ociosidade no gerar — heartbeat de
// prefill chega a cada 2s; 30s sem NENHUM sinal = worker travado
// antes do primeiro pedaço (watchdog antigo só armava no Parar).
export const OCIOSO_GERAR_MS = 30000;
export function criarClienteModeloLocal({ WorkerImpl = globalThis.Worker, workerUrl = null,
  watchdogAbortMs = WATCHDOG_ABORT_MS, ociosoMs = OCIOSO_GERAR_MS,
  agendar = (fn, ms) => setTimeout(fn, ms),
  cancelarTimer = (t) => clearTimeout(t) } = {}) {
  let worker = null, seq = 0, modeloCarregado = null, geracao = 0;
  // Fila serial de operações (auditoria 11/12/2026): o motor tem
  // UMA geração por vez. Antes, Parar rejeitava a promessa do
  // cliente na hora e um gerar seguinte era postado enquanto a
  // geração anterior ainda assentava no worker — o WebLLM podia
  // responder "Cannot generate while another generation is in
  // progress" ou misturar resetChat. Agora toda operação com id
  // (carregar/gerar/cache/descarregar) entra numa fila: a próxima
  // só é postada quando a anterior respondeu, errou ou o worker
  // morreu. Abort rejeita quem chamou na hora, mas NÃO libera a
  // fila: a vaga só abre quando o worker assenta a operação
  // interrompida. Se o worker nunca assentar (driver WebGPU
  // congelado, provado com worker falso que nunca responde: a
  // próxima geração ficava pendente pra sempre), o watchdog do
  // abort mata o worker após watchdogAbortMs e libera a fila —
  // sem watchdog, fila serial vira deadlock. terminar() também
  // esvazia a fila externa na hora, sem esperar a cadeia.
  let fila = Promise.resolve();
  let cancelarAte = 0; // terminar() cancela o que estava na fila
  const pendentes = new Map();
  const naFila = new Map(); // id -> estado ainda não postado
  let operacaoAtual = null; // estado em voo, pro watchdog/interromper
  // Barreira de geração (auditoria Google 11/12/2026): handler de
  // worker velho não pode matar o novo. Antes, onerror fechava sobre
  // a variável `worker` — erro tardio do worker morto chamava
  // terminate() no worker recém-criado e rejeitava as promessas da
  // geração nova. Agora cada handler captura a instância e a
  // geração; evento de geração antiga é ignorado, e pendente guarda
  // a geração pra rejeição atômica só da geração que quebrou.
  const encerrarGeracao = (w, erro) => {
    if (worker !== w) return;
    geracao++;
    for (const [id, p] of [...pendentes])
      if (p.geracao !== geracao) { pendentes.delete(id); p.reject(erro); }
    try { w.terminate(); } catch {}
    worker = null; modeloCarregado = null;
  };
  const garantirWorker = () => {
    if (worker) return worker;
    if (typeof WorkerImpl !== 'function')
      throw new Error('este navegador não tem Web Worker — a modelo local não roda aqui; nenhuma API externa foi chamada');
    const w = new WorkerImpl(workerUrl || new URL('./modelo-local-worker.js?v='+(new URL(import.meta.url).searchParams.get('v')||'dev'), import.meta.url),
      { type: 'module' });
    worker = w;
    w.onmessage = (e) => {
      if (worker !== w) return; // mensagem tardia de worker morto
      const { id, tipo, texto, progresso, erro, uso, ...resto } = e.data || {};
      const p = pendentes.get(id);
      if (!p) return;
      if (tipo === 'progresso') { p.sinalDeVida?.(); p.onProgress?.({ texto, progresso, ...resto }); return; }
      pendentes.delete(id);
      if (tipo === 'erro') p.reject(new Error(erro || 'modelo local falhou sem dizer o motivo'));
      else p.resolve({ texto, uso: uso || null });
    };
    w.onerror = (e) => {
      const erro = Object.assign(new Error('worker da modelo local quebrou: ' + (e?.message || 'erro sem mensagem') +
        ' — nenhuma API externa foi chamada'), { name: 'WorkerTerminatedError' });
      encerrarGeracao(w, erro);
    };
    return w;
  };
  const erroAbort = () => Object.assign(
    new Error('parado pela pessoa (Parar tudo) — geração local cancelada, nenhuma API externa foi chamada'),
    { name: 'AbortError' });
  const chamar = (tipo, dados = {}, { onProgress = null, signal = null } = {}) => {
    // Já abortado antes de entrar: rejeita sem postar nada — nem
    // 'interromper', que mataria uma geração anterior alheia.
    if (signal?.aborted) return Promise.reject(erroAbort());
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const estado = { iniciou: false, encerrada: false, assentada: false,
        wAtual: null, timerWatchdog: null, timerOcioso: null, reject };
      const armarWatchdog = () => {
        if (estado.assentada || estado.timerWatchdog != null || !(watchdogAbortMs > 0)) return;
        estado.timerWatchdog = agendar(() => {
          estado.timerWatchdog = null;
          if (estado.assentada || !estado.wAtual) return;
          // Worker não assentou depois do Parar: mata e libera a
          // fila. Modelo cai junto — próxima geração diz honesto
          // que não está carregada, sem fingir continuidade.
          encerrarGeracao(estado.wAtual, Object.assign(
            new Error('worker da modelo local não assentou após o Parar em ' +
              Math.round(watchdogAbortMs / 1000) + 's — watchdog desligou o worker pra fila não travar; ' +
              'carregue o modelo de novo se quiser continuar. Nenhuma API externa foi chamada'),
            { name: 'WorkerTerminatedError' }));
        }, watchdogAbortMs);
      };
      estado.armarWatchdog = armarWatchdog;
      const aoAbortar = () => {
        if (estado.encerrada) return;
        estado.encerrada = true;
        naFila.delete(id);
        // Só interrompe se ESTA operação já está no worker. Na fila,
        // abortar só tira da fila: nada é postado quando a vaga abrir.
        if (estado.iniciou) {
          try { estado.wAtual?.postMessage({ tipo: 'interromper' }); } catch {}
          armarWatchdog();
        }
        reject(erroAbort());
        // A vaga da fila continua ocupada até o worker assentar
        // ou o watchdog matar o worker.
      };
      signal?.addEventListener?.('abort', aoAbortar, { once: true });
      naFila.set(id, estado);
      const executar = () => new Promise((liberarFila) => {
        naFila.delete(id);
        estado.iniciou = true;
        operacaoAtual = estado;
        const assentar = (fn, valor) => {
          if (estado.assentada) return;
          estado.assentada = true;
          if (operacaoAtual === estado) operacaoAtual = null;
          if (estado.timerWatchdog != null) {
            try { cancelarTimer(estado.timerWatchdog); } catch {}
            estado.timerWatchdog = null;
          }
          if (estado.timerOcioso != null) {
            try { cancelarTimer(estado.timerOcioso); } catch {}
            estado.timerOcioso = null;
          }
          signal?.removeEventListener?.('abort', aoAbortar);
          if (!estado.encerrada) { estado.encerrada = true; fn(valor); }
          liberarFila();
        };
        estado.assentar = assentar;
        if (estado.encerrada) { assentar(reject, erroAbort()); return; } // abortada/terminada na fila
        if (id <= cancelarAte) {
          assentar(reject, Object.assign(
            new Error('modelo local desligada antes desta operação sair da fila — nenhuma API externa foi chamada'),
            { name: 'WorkerTerminatedError' }));
          return;
        }
        let w;
        try { w = garantirWorker(); } catch (e) { assentar(reject, e); return; }
        estado.wAtual = w;
        const armarOcioso = () => {
          // Q4: gerar 30s sem sinal; carregar (download/compilação
          // de shader) teto longo 10x — mudo total não pendura a
          // fila pra sempre, mas download lento legítimo não morre
          // no teto do gerar. Progresso rearma nos dois.
          const msEfetivo = tipo === 'gerar' ? ociosoMs
            : tipo === 'carregar' ? ociosoMs * 10 : 0;
          if (!(msEfetivo > 0) || estado.assentada) return;
          if (estado.timerOcioso != null) { try { cancelarTimer(estado.timerOcioso); } catch {} }
          estado.timerOcioso = agendar(() => {
            estado.timerOcioso = null;
            if (estado.assentada || !estado.wAtual) return;
            encerrarGeracao(estado.wAtual, Object.assign(
              new Error('sem sinal do modelo local por ' + Math.round(msEfetivo / 1000) +
                's (' + tipo + ') — worker travado; desliguei o worker pra fila não travar. Nenhuma API externa foi chamada'),
              { name: 'IdleTimeoutError' }));
          }, msEfetivo);
        };
        pendentes.set(id, {
          sinalDeVida: armarOcioso,
          onProgress: estado.encerrada ? null : onProgress, geracao,
          resolve: (v) => assentar(resolve, v),
          reject: (e) => assentar(reject, e),
        });
        armarOcioso();
        try { w.postMessage({ id, tipo, ...dados }); }
        catch (e) {
          pendentes.delete(id);
          assentar(reject, new Error('não deu pra falar com o worker da modelo local: ' +
            (e?.message || e) + ' — nenhuma API externa foi chamada'));
        }
      });
      fila = fila.then(executar, executar);
    });
  };
  return {
    get modeloCarregado() { return modeloCarregado; },
    get pronta() { return !!modeloCarregado; },
    async carregar(modelo, { onProgress = null, signal = null } = {}) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      await chamar('carregar', { modelId: m.modelId }, { onProgress, signal });
      modeloCarregado = m;
      return m;
    },
    async gerar({ prompt = '', maxTokens = MAX_TOKENS_LOCAL, signal = null, onUsage = null, onProgress = null, promptPronto = false } = {}) {
      if (!modeloCarregado)
        throw new Error('modelo local não está carregada — aperte “De graça, sem fichinha”, escolha o modelo e confirme o download; nenhuma API externa foi chamada no lugar dela');
      const r = await chamar('gerar',
        { prompt: (promptPronto ? String(prompt || '') : promptLocal(prompt)) + (modeloCarregado.raciocina ? '\n/no_think' : ''), maxTokens: Math.max(16, Math.min(MAX_TOKENS_LOCAL, +maxTokens || MAX_TOKENS_LOCAL)) },
        { signal, onProgress });
      try { onUsage?.(r.uso); } catch {}
      return String(r.texto || '');
    },
    interromper() {
      try { worker?.postMessage({ tipo: 'interromper' }); } catch {}
      // Mesmo sem abort do chamador, Parar arma o watchdog: se o
      // worker não assentar, ele morre e a fila anda.
      operacaoAtual?.armarWatchdog?.();
    },
    async temCache(modelo) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      const r = await chamar('tem-cache', { modelId: m.modelId });
      return r.texto === 'sim';
    },
    async apagarCache(modelo) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      await chamar('apagar-cache', { modelId: m.modelId });
      if (modeloCarregado?.modelId === m.modelId) modeloCarregado = null;
      return m;
    },
    descarregar() {
      modeloCarregado = null;
      if (!worker) return;
      // Pela fila: descarregar não atropela geração em voo.
      return chamar('descarregar').catch(() => {});
    },
    terminar() {
      cancelarAte = seq; // o que espera na fila não sai
      // Esvazia a fila externa NA HORA: quem esperava rejeita já,
      // sem depender da operação em voo assentar. Quando a vaga
      // abrir, executar vê encerrada e só libera a cadeia.
      for (const [idFila, estado] of [...naFila]) {
        naFila.delete(idFila);
        if (!estado.encerrada) {
          estado.encerrada = true;
          estado.reject(Object.assign(
            new Error('modelo local desligada antes desta operação sair da fila — nenhuma API externa foi chamada'),
            { name: 'WorkerTerminatedError' }));
        }
      }
      if (worker) encerrarGeracao(worker, Object.assign(
        new Error('modelo local desligada — nenhuma API externa foi chamada'),
        { name: 'WorkerTerminatedError' }));
      modeloCarregado = null;
    },
  };
}


// Tradução local: pedaços curtos pro contexto de 4k, marcadores de
// página preservados pelo chamador. Qualidade honesta: modelo
// pequeno erra termo/número; saída vazia é erro, nunca inventa.
export function fatiarParaModeloLocal(texto = '', maxChars = 2200) {
  const t = String(texto || '');
  const limite = Math.max(1, Math.floor(+maxChars || 2200));
  if (t.length <= limite) return t ? [t] : [];
  const out = []; let resto = t;
  while (resto.length > limite) {
    let corte = resto.lastIndexOf('\n\n', limite);
    if (corte < limite * 0.4) corte = resto.lastIndexOf('. ', limite);
    if (corte < limite * 0.4) corte = resto.lastIndexOf(' ', limite);
    if (corte < 1) corte = limite;
    // Sem separador, corte == limite: pedaço é limite, nunca limite+1.
    const fim = corte >= limite ? limite : corte + 1;
    out.push(resto.slice(0, fim)); resto = resto.slice(fim);
  }
  if (resto) out.push(resto);
  return out;
}
export function promptTraducaoLocal(texto, { language = 'português brasileiro', glossary = [] } = {}) {
  const cabecalho = `Traduza o texto abaixo para ${language}. Devolva só a tradução, sem explicação, sem resumir, sem inventar. Preserve markdown, números, nomes e quebras de parágrafo.`;
  const rodape = `\n\n---\n${String(texto || '')}\n---`;
  // Glossário só entra o que couber no envelope 4500 (até 40 termos):
  // prompt gigante era prefill mudo no aparelho fraco.
  const espaco = Math.max(0, PROMPT_LOCAL_MAX_CHARS - cabecalho.length - rodape.length - 40);
  let termos = '';
  for (const g of (glossary || []).filter(g => g?.original && g?.translation).slice(0, 40)) {
    const par = `${g.original} = ${g.translation}`;
    const novo = termos ? termos + '; ' + par : par;
    if (novo.length > espaco) break;
    termos = novo;
  }
  return cabecalho + (termos ? `\nGlossário obrigatório: ${termos}` : '') + rodape;
}
export async function traduzirComModeloLocal(cliente, texto, { language, glossary, signal, onProgress } = {}) {
  const partes = [];
  const pedacos = fatiarParaModeloLocal(texto);
  for (let i = 0; i < pedacos.length; i++) {
    if (signal?.aborted) throw Object.assign(new Error('parado pela pessoa — tradução local cancelada'), { name: 'AbortError' });
    const out = String(await cliente.gerar({
      prompt: promptTraducaoLocal(pedacos[i], { language, glossary }),
      promptPronto: true, maxTokens: MAX_TOKENS_LOCAL, signal,
      onProgress: onProgress ? (p) => onProgress({ ...p, parte: i + 1, totalPartes: pedacos.length }) : null })).trim();
    if (!out) throw new Error('modelo local devolveu tradução vazia — nada inventado; o pronto fica guardado');
    partes.push(out);
  }
  return partes.join('\n\n');
}

// Gustavo 07:02: colocou modelo local, apertou o botao e nada
// mudou; Hy-MT3 nem apareceu, caiu no small escondido. Botao
// Hy-MT3 responde na hora com estado visivel, nunca silencio:
// toque/baixando/rodando/erro nomeado + ticket por opcao.
export function estadoBotaoHyMt3(acao = 'toque', { erro = '' } = {}) {
  const limpo = String(erro || '').replace(/[A-Za-z0-9_\-]{24,}/g, '[removido]').slice(0, 160);
  const base = { silencio: false, ticket: 'Não funcionou? Clique aqui',
    provedor: 'tencent-hy-mt3', nome: 'Tencent Hy-MT3' };
  if (acao === 'baixando') return { ...base, estado: 'baixando',
    texto: 'Tencent Hy-MT3 baixando/carregando neste aparelho — estado visível, Parar continua valendo.' };
  if (acao === 'rodando') return { ...base, estado: 'rodando',
    texto: 'Tencent Hy-MT3 rodando primeiro na cascata — leitor de japonês ativo neste aparelho/endpoint.' };
  if (acao === 'erro') return { ...base, estado: 'erro-nomeado',
    texto: 'Tencent Hy-MT3 não rodou: ' + (limpo || 'erro sem detalhe') +
      ' — cai para Gemini le japones, Smol/local-balao traduz, sem travar e sem perder o guardado.' };
  if (acao === 'desligado') return { ...base, estado: 'desligado',
    texto: 'Tencent Hy-MT3 desligado por sua escolha — próximo da cascata assume, nada baixou.' };
  return { ...base, estado: 'toque-recebido',
    texto: 'Tencent Hy-MT3 primeiro: toque recebido, preparando agora — baixando/rodando/erro aparece aqui, nunca silêncio.' };
}

// v425 campo: Hy ja baixado mas baixava toda vez. Estado visivel
// do cache OPFS (final ou .part com tamanho exato); hash em fluxo
// confere no Worker antes de rodar, so baixa se faltar/divergir.
export async function estadoCacheHyMt3({ root = null, nav = globalThis.navigator } = {}) {
  try {
    const dir = root || await nav?.storage?.getDirectory?.();
    if (!dir) return { estado: 'sem-opfs', baixado: false, texto: 'Tencent Hy-MT3: navegador sem OPFS, cache nao guardado.' };
    for (const nome of ['hy-mt3-1.8b-q4_k_m.gguf', 'hy-mt3-1.8b-q4_k_m.gguf.part']) {
      try {
        const f = await (await dir.getFileHandle(nome)).getFile();
        if (f.size === HY_MT3_PINOS.q4Bytes)
          return { estado: 'ja-baixado', baixado: true, arquivo: nome, bytes: f.size,
            texto: 'Tencent Hy-MT3 ja baixado neste aparelho (' + f.size + ' bytes) — reusar sem baixar de novo; SHA conferido uma vez e marcador guardado, trocar de aba/pagina nao reconfere.' };
      } catch {}
    }
  } catch {}
  return { estado: 'nao-baixado', baixado: false, texto: 'Tencent Hy-MT3 ainda nao baixado neste aparelho.' };
}


// v426 campo 14:24: Chrome "Ah, nao!" pagina caiu apos Hy.
// Perfil de memoria ANTES de carregar (sem barreira, decisao
// Gustavo 22/12 22:55): G15 4 GB usa perfil fraco em vez de
// n_ctx 8192 + KV f16 (estimativa 2338 MB nao verificada).
// n_ctx 1024, batch 64, KV q8_0, sem warmup, 1 paralelo.
// Quant menor oficial Tencent nao existe (so Q4_K_M/Q8_0 no
// repo oficial); comunitario menor nao entra sem pinos/hash.
// Marcador de carga: se a aba cair, proxima abertura sabe e
// reduz n_ctx para 512 em vez de repetir o crash.
// Opcao da pessoa: usar a propria GPU no LLM local.
export function opcaoGpuLocal(valor = 'auto') {
  const modo = ['ligada', 'desligada'].includes(valor) ? valor : 'auto';
  return { modo, usarGpu: modo === 'ligada' ? true : modo === 'desligada' ? false : null,
    fallback: 'cpu-wasm-nomeado', promessa: 'gpu-util-nao-medida' };
}
export function barreiraMemoriaHyMt3({ deviceMemory = null, caiuAntes = false, gpuLocal = 'auto' } = {}) {
  const gpu = opcaoGpuLocal(gpuLocal);
  const mem = Number(deviceMemory) || null;
  const fraco = !mem || mem <= 4;
  const nCtx = (caiuAntes || (mem && mem <= 2)) ? 512 : (fraco ? 1024 : 8192);
  return { ok: true, estado: caiuAntes ? 'reduzido-apos-queda' : (fraco ? 'perfil-fraco-4gb' : 'perfil-forte'),
    nCtx, nBatch: fraco || caiuAntes ? 64 : 512, nUbatch: fraco || caiuAntes ? 64 : 512,
    cacheTypeK: fraco || caiuAntes ? 'q8_0' : 'f16', cacheTypeV: fraco || caiuAntes ? 'q8_0' : 'f16',
    warmup: false, nParallel: 1, contBatching: false,
    // Fraco/mobile: GPU layers 0 (CPU wllama) evita crash Adreno/
    // device-lost; forte: null = padrao do wllama, sem inventar 20.
    nGpuLayers: gpu.modo === 'desligada' ? 0 : gpu.modo === 'ligada' ? null : (fraco || caiuAntes) ? 0 : null,
    texto: 'Perfil de memoria Hy-MT3 sem barreira: n_ctx ' + nCtx + ', batch ' + (fraco || caiuAntes ? 64 : 512) +
      ', KV ' + (fraco || caiuAntes ? 'q8_0' : 'f16') + ', n_gpu_layers ' +
      ((fraco || caiuAntes) ? 0 : 'padrao-wllama') +
      (caiuAntes ? ' (reduzido: aba caiu na carga anterior)' : '') +
      ' — risco calor/memoria NAO PROVADOS, Parar cancela e descarrega.' };
}
// Delta Google auditado no codigo (inventado fora): OPFS streaming
// ja existe no Hy (download-retomavel + createWritable), n_ctx baixo
// ja existe no perfil Hy (1024/512), pipeline sequencial ja libera
// bitmap/canvas no manga (bitmap.close, canvas 0), COOP/COEP o Pages
// nao serve: multi-thread so com crossOriginIsolated, senao honesto.
export function perfilContextoBaixo({ deviceMemory = null,
    crossOriginIsolated = globalThis.crossOriginIsolated } = {}) {
  const mem = Number(deviceMemory) || null;
  const fraco = !mem || mem <= 4;
  const nCtx = fraco ? 1024 : 4096;
  const threads = crossOriginIsolated
    ? 'multi-thread-coop-coep' : 'single-thread-honesto-sem-coop-coep';
  return { nCtx, threads, fraco,
    texto: 'Perfil contexto baixo: n_ctx ' + nCtx + ', ' + threads +
      ', OPFS streaming download retomavel, pipeline sequencial ' +
      'bitmap/canvas liberado por pagina, log diagnostico nomeado; ' +
      'calor/memoria NAO PROVADOS no aparelho.' };
}
export function marcadorCargaHyMt3(store) {
  try { return JSON.parse(store?.getItem?.('tradutor-hy-mt3-carregando') || 'null'); } catch { return null; }
}
export async function acionarHyMt3(pinta, versao = '', deps = {}) {
  pinta(estadoBotaoHyMt3('toque').texto, 'preparando');
  try {
    const cache = await estadoCacheHyMt3(deps);
    if (cache.baixado) pinta(cache.texto, 'ja-baixado');
    const confirmar = deps.confirmar || globalThis.confirm;
    if (typeof confirmar === 'function' && !confirmar(cache.baixado
      ? 'Tencent Hy-MT3 ja baixado neste aparelho (1.348.432.160 bytes; RAM estimada 2338 MB, estimativa nao verificada; risco calor/memoria NAO PROVADOS). Reusar sem baixar de novo? SHA-256 conferido e motor carrega no Worker, um residente por vez, Parar cancela.'
      : 'Baixar Tencent Hy-MT3 1.8B Q4_K_M: 1.348.432.160 bytes neste aparelho? RAM estimada 2338 MB (estimativa nao verificada); risco calor/memoria NAO PROVADOS. Nenhum download automatico: timer, percentual e barra mostram, Parar cancela.'))
      { pinta(estadoBotaoHyMt3('desligado').texto, 'desligado'); return estadoBotaoHyMt3('desligado').texto; }
    if (!cache.baixado) {
      const espaco = await espacoModeloLocal(
        { downloadMB: Math.ceil(HY_MT3_PINOS.q4Bytes / 1048576) }, deps.nav);
      if (espaco.ok === false) throw new Error('sem espaço/cota para 1,348 GB do Hy-MT3 — nada baixado, guardado intacto');
    }
    const caiuAntes = !!marcadorCargaHyMt3(deps.store || globalThis.localStorage);
    const barreira = barreiraMemoriaHyMt3({ deviceMemory: deps.deviceMemory ?? globalThis.navigator?.deviceMemory, caiuAntes, gpuLocal: (() => { try { return globalThis.localStorage?.getItem('tradutor-gpu-local') || 'auto'; } catch { return 'auto'; } })() });
    if (!barreira.ok) throw new Error(barreira.texto);
    pinta(barreira.texto, barreira.estado);
    try { (deps.store || globalThis.localStorage)?.setItem?.('tradutor-hy-mt3-carregando', JSON.stringify({ versao, nCtx: barreira.nCtx })); } catch {}
    pinta(estadoBotaoHyMt3('baixando').texto, 'baixando');
    const motor = await carregarMotorHyMt3Wllama({ pinta, perfil: barreira, ...deps });
    try { (deps.store || globalThis.localStorage)?.removeItem?.('tradutor-hy-mt3-carregando'); } catch {}
    const texto = estadoBotaoHyMt3('rodando').texto + ' n_ctx ' + motor.nCtx +
      ', threads ' + motor.nThreads + ', hash pinado ' + HY_MT3_PINOS.q4Sha256.slice(0, 12) + '…';
    try { sessionStorage.setItem('tradutor-hy-mt3-ativo', '1'); } catch {} // patch externo v423 auditado
    pinta(texto, 'rodando'); return texto;
  } catch (err) {
    try { (deps.store || globalThis.localStorage)?.removeItem?.('tradutor-hy-mt3-carregando'); } catch {}
    try { sessionStorage.removeItem('tradutor-hy-mt3-ativo'); } catch {}
    const texto = estadoBotaoHyMt3('erro', { erro: err?.message || err }).texto;
    pinta(texto, 'erro nomeado');
    try { localStorage.setItem('tradutor-ticket-hy-mt3', JSON.stringify({
      provedor: 'tencent-hy-mt3', estado: 'erro-nomeado',
      erro: String(err?.message || err).replace(/[A-Za-z0-9_\-]{24,}/g, '[removido]').slice(0, 160),
      botao: 'Não funcionou? Clique aqui', versao })); } catch {}
    return texto;
  }
}

// Gustavo: Hy-MT3 nao baixou e ele nao sabe se o SmolLM2 baixou
// nem se trabalhou em paralelo. Estado visivel por modelo com
// bytes/progresso/pronto/erro; cascata paralela nomeia quem
// trabalhou, quem errou e quem espera. Nunca silencio.
export function estadoDownloadModelo(nome, { estado = 'nao-baixado', baixados = 0, total = 0, erro = '' } = {}) {
  const mb = b => (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace('.', ',') + ' MB';
  const limpo = String(erro || '').replace(/[A-Za-z0-9_\-]{24,}/g, '[removido]').slice(0, 160);
  if (estado === 'baixando') {
    const pct = total > 0 ? Math.min(100, Math.floor(baixados / total * 100)) : null;
    return { estado, silencio: false, texto: nome + ' baixando: ' + mb(baixados) +
      (total > 0 ? ' de ' + mb(total) + ' (' + pct + '%)' : ' baixados, total ainda nao informado pelo navegador') + '.' };
  }
  if (estado === 'pronto') return { estado, silencio: false,
    texto: nome + ' pronto neste aparelho' + (total > 0 ? ' (' + mb(total) + ' baixados)' : '') + '.' };
  if (estado === 'erro') return { estado: 'erro-nomeado', silencio: false,
    texto: nome + ' erro: ' + (limpo || 'erro sem detalhe') + ' — baixados ' + mb(baixados) + '.' };
  return { estado: 'nao-baixado', silencio: false,
    texto: nome + ' não baixou ainda: 0 bytes neste aparelho.' };
}
export function registroParaleloCascata(itens = []) {
  const partes = itens.map(i => i.nome + ': ' + i.estado);
  return 'Cascata em paralelo — ' + (partes.join(' · ') || 'nenhum trabalhador nomeado ainda') + '.';
}

// Gustavo: colocar quais modelos estao disponiveis, lista
// visivel Hy-MT3, SmolLM2 etc com tamanho e estado download.
export function listaModelosDisponiveis(estados = {}) {
  const linha = (nome, mb, estado) => nome + ' — ~' + mb + ' MB — ' +
    estadoDownloadModelo(nome, estados[nome] || { estado: estado || 'nao-baixado' }).texto;
  return ['Tencent Hy-MT3 1.8B Q4_K_M — 1348432160 bytes (1,348 GB) — ' + estadoDownloadModelo('Tencent Hy-MT3', estados['Tencent Hy-MT3'] || { estado: 'nao-baixado' }).texto,
    ...MODELOS_LOCAIS.map(m => linha(m.nome, m.downloadMB))];
}

// Prova local v433: criterios sem baixar nada. Hy wllama (MIT) +
// Hy-MT3 Apache-2.0 1348432160 bytes/memoria estimada 2338MB =
// risco em 4GB, so por escolha confirmada; WebLLM Apache-2.0 +
// SmolLM2 135M Apache-2.0 ~198MB/360MB leve primeiro (exige
// WebGPU+shader-f16); Transformers.js Apache-2.0 WASM reserva
// texto (sem WebGPU, mais lento, modelo por escolha); Tesseract
// Apache-2.0 le OCR reserva, nao traduz; Gemini visao le japones
// com chave da pessoa (nuvem, nao e prova local). Botao prova
// mede suporte/memoria/espaco/OPFS/Worker, zero download.
export function provaLocalPlan({ deviceMemoryGB = null, webgpuOk = null,
    shaderF16 = null, workerOk = null, opfsOk = null,
    espacoLivreMB = null } = {}) {
  const mem = Number(deviceMemoryGB) || null;
  const hyCabe = true; // sem barreira; risco nomeado em 4GB
  return { baixouAlgo: false, campoFrio: 'nao-provado-sem-execucao-fria',
    criterios: [
      { id: 'hy-mt3-wllama', licenca: 'MIT+Apache-2.0', downloadMB: 1286,
        memoriaMB: 2338, estado: 'permitido-confirmado-risco-4gb-sem-barreira' },
      { id: 'webllm-smollm2-135m', licenca: 'Apache-2.0+Apache-2.0',
        downloadMB: 198, memoriaMB: 360,
        estado: webgpuOk && shaderF16 ? 'leve-primeiro-so-escolha'
          : webgpuOk === false || shaderF16 === false
            ? 'sem-webgpu-ou-shader-f16-erro-nomeado' : 'medir-no-botao' },
      { id: 'transformers-wasm', licenca: 'Apache-2.0',
        downloadMB: null, memoriaMB: null,
        estado: 'reserva-wasm-modelo-so-escolha-tamanho-no-cartao' },
      { id: 'tesseract-jpn', licenca: 'Apache-2.0', downloadMB: null,
        memoriaMB: null, estado: 'ocr-reserva-le-nao-traduz' },
      { id: 'gemini-visao', licenca: 'termos-google-chave-pessoa',
        downloadMB: 0, memoriaMB: 0,
        estado: 'nuvem-le-japones-nao-e-prova-local' }],
    suporte: { deviceMemoryGB: mem, webgpuOk, shaderF16, workerOk,
      opfsOk, espacoLivreMB },
    texto: 'Prova local sem baixar: Hy risco 4GB, Smol leve primeiro ' +
      'se WebGPU+shader-f16, Transformers WASM reserva, Tesseract ' +
      'le, Gemini nuvem. Campo frio NAO PROVADO sem execucao fria.' };
}

// v449 campo 01:14: SmolLM2 135M erro GPUBuffer.mapAsync,
// "valid external Instance reference no longer exists", baixados
// 0,0 MB. Adaptador WebGPU existia, mas o aparelho GPU morreu no
// WebLLM. Reserva real CPU/WASM leve (Transformers.js Apache-2.0,
// SmolLM2-135M-Instruct Apache-2.0, ONNX q8 ~137 MB + runtime),
// um fio, Worker separado. Erro GPU vira troca nomeada, nunca
// silencio nem nuvem; prova diz quem trabalhou de verdade.
export const SMOL_WASM_DOWNLOAD_MB = 137;
export function erroEhPerdaWebGPU(erro) {
  return /mapAsync|GPUBuffer|external Instance|device.*lost|VK_ERROR_DEVICE_LOST|WebGPU|shader-f16|already been disposed/i
    .test(String(erro?.message || erro || ''));
}
export function criarClienteSmolWasm({ WorkerImpl = globalThis.Worker,
    workerUrl = null } = {}) {
  let worker = null, seq = 0, modeloCarregado = null;
  let fila = Promise.resolve();
  const pendentes = new Map();
  const garantirWorker = () => {
    if (worker) return worker;
    if (typeof WorkerImpl !== 'function')
      throw new Error('este navegador nao tem Web Worker — reserva CPU/WASM nao roda aqui; nenhuma API externa foi chamada');
    const w = new WorkerImpl(workerUrl || new URL(
      './modelo-local-wasm-worker.js?v=' +
      (new URL(import.meta.url).searchParams.get('v') || 'dev'),
      import.meta.url), { type: 'module' });
    worker = w;
    w.onmessage = (e) => {
      if (worker !== w) return;
      const { id, tipo, texto, progresso, erro, uso, ...resto } = e.data || {};
      const pend = pendentes.get(id);
      if (!pend) return;
      if (tipo === 'progresso') {
        pend.onProgress?.({ texto, progresso, ...resto }); return;
      }
      pendentes.delete(id);
      if (tipo === 'erro') pend.reject(new Error(erro || 'Smol CPU/WASM falhou sem dizer o motivo'));
      else pend.resolve({ texto, uso: uso || null });
    };
    w.onerror = (e) => {
      if (worker !== w) return;
      const erro = Object.assign(new Error(
        'worker Smol CPU/WASM quebrou: ' + (e?.message || 'erro sem mensagem') +
        ' — nenhuma API externa foi chamada'), { name: 'WorkerTerminatedError' });
      for (const [, pend] of [...pendentes]) pend.reject(erro);
      pendentes.clear();
      try { w.terminate(); } catch {}
      worker = null; modeloCarregado = null;
    };
    return w;
  };
  const chamar = (tipo, dados = {}, { onProgress = null, signal = null } = {}) => {
    if (signal?.aborted)
      return Promise.reject(Object.assign(
        new Error('parado pela pessoa — Smol CPU/WASM cancelado'),
        { name: 'AbortError' }));
    const id = ++seq;
    const executar = () => new Promise((resolve, reject) => {
      let w;
      try { w = garantirWorker(); } catch (e) { reject(e); return; }
      const aoAbortar = () => {
        // Pipeline WASM nao interrompe no meio: matar o Worker e o
        // Parar honesto; modelo cai e proxima vez carrega do cache.
        pendentes.delete(id);
        if (worker === w) { worker = null; modeloCarregado = null; }
        try { w.terminate(); } catch {}
        reject(Object.assign(
          new Error('parado pela pessoa — Smol CPU/WASM cancelado'),
          { name: 'AbortError' }));
      };
      signal?.addEventListener?.('abort', aoAbortar, { once: true });
      pendentes.set(id, { onProgress,
        resolve: v => { signal?.removeEventListener?.('abort', aoAbortar); resolve(v); },
        reject: e => { signal?.removeEventListener?.('abort', aoAbortar); reject(e); } });
      try { w.postMessage({ id, tipo, ...dados }); }
      catch (e) {
        pendentes.delete(id);
        reject(new Error('nao deu pra falar com o worker Smol CPU/WASM: ' +
          (e?.message || e)));
      }
    });
    const resultado = fila.then(executar, executar);
    fila = resultado.catch(() => {});
    return resultado;
  };
  return {
    backend: 'wasm-cpu',
    get modeloCarregado() { return modeloCarregado; },
    get pronta() { return !!modeloCarregado; },
    async carregar(modelo, { onProgress = null, signal = null } = {}) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      if (m.id !== 'smollm2-135m-instruct')
        throw new Error('reserva CPU/WASM leve so tem SmolLM2 135M — nada baixado');
      await chamar('carregar', { modelId: m.id }, { onProgress, signal });
      modeloCarregado = m;
      return m;
    },
    async gerar({ prompt = '', maxTokens = MAX_TOKENS_LOCAL, signal = null,
        onUsage = null, onProgress = null, promptPronto = false } = {}) {
      if (!modeloCarregado)
        throw new Error('Smol CPU/WASM nao esta carregado — aperte “Smol leve — baixar e usar”; nenhuma API externa foi chamada');
      const r = await chamar('gerar', {
        prompt: promptPronto ? String(prompt || '') : promptLocal(prompt),
        maxTokens: Math.max(16, Math.min(MAX_TOKENS_LOCAL, +maxTokens || MAX_TOKENS_LOCAL)),
      }, { signal, onProgress });
      try { onUsage?.(r.uso); } catch {}
      return String(r.texto || '');
    },
    async temCache() { return false; },
    interromper() { this.terminar(); },
    descarregar() {
      modeloCarregado = null;
      if (worker) return chamar('descarregar').catch(() => {});
    },
    terminar() {
      for (const [, pend] of [...pendentes]) pend.reject(Object.assign(
        new Error('Smol CPU/WASM desligado — nenhuma API externa foi chamada'),
        { name: 'WorkerTerminatedError' }));
      pendentes.clear();
      try { worker?.terminate(); } catch {}
      worker = null; modeloCarregado = null;
    },
  };
}
let clienteWasmCompartilhado = null;
export function clienteSmolWasmCompartilhado() {
  if (!clienteWasmCompartilhado) clienteWasmCompartilhado = criarClienteSmolWasm();
  return clienteWasmCompartilhado;
}
async function provarSmol(cliente, m, backend, onEstado) {
  onEstado(m.nome + ' pronto (' + backend + ') — prova curta neste aparelho, sem nuvem.');
  const provaTexto = String(await cliente.gerar({
    prompt: 'Traduza para português brasileiro, só a tradução: こんにちは、元気ですか？',
    promptPronto: true, maxTokens: 32 })).trim();
  if (!provaTexto)
    throw new Error(m.nome + ' carregou mas a prova curta veio vazia — erro nomeado, nada inventado');
  const quemTrabalhou = ['local-llm-' + backend + '/' + m.id +
    ' trabalhou na prova curta neste aparelho'];
  onEstado(m.nome + ' trabalhou aqui (' + backend + '): “' +
    provaTexto.slice(0, 120) + '” — quem trabalhou: ' + quemTrabalhou[0] +
    '. Modelo local ligado para traduzir sem fichinha.');
  return { estado: 'pronto', modeloId: m.id, backend, provaTexto, quemTrabalhou };
}
export async function baixarEProvarSmolLeve({ cliente = null,
    clienteWasm = null, confirmFn = null, detectarGpu = detectarWebGPU,
    onProgress = null, onEstado = () => {} } = {}) {
  const m = modeloLocalPorId('smollm2-135m-instruct');
  const c = cliente || clienteModeloLocalCompartilhado();
  const cw = clienteWasm || clienteSmolWasmCompartilhado();
  if (cw.modeloCarregado?.id === m.id)
    return provarSmol(cw, m, 'wasm-cpu', onEstado);
  if (c.modeloCarregado?.id === m.id) {
    try { return await provarSmol(c, m, 'webgpu', onEstado); }
    catch (err) {
      if (!erroEhPerdaWebGPU(err)) throw err;
      onEstado('WebGPU perdeu o aparelho (' +
        String(err?.message || err).slice(0, 160) +
        ') — trocando para Smol CPU/WASM leve, mais lento, sem nuvem.');
    }
  } else {
    const confirma = confirmFn || (typeof confirm === 'function' ? confirm : () => false);
    if (!confirma('Baixar ' + m.nome + ' leve neste aparelho e usar sem chave/fichinha? ' +
        'WebGPU ~' + m.downloadMB + ' MB; se a GPU falhar, reserva CPU/WASM ~' +
        SMOL_WASM_DOWNLOAD_MB + ' MB + runtime. Se ja baixou, usa o guardado sem baixar de novo.'))
      return { estado: 'cancelado', modeloId: m.id, quemTrabalhou: [] };
    const gpu = await detectarGpu();
    if (gpu.ok) {
      try {
        onEstado(m.nome + ' baixando/carregando via WebGPU neste aparelho — progresso aqui, Parar continua valendo.');
        await c.carregar(m, { onProgress });
        return await provarSmol(c, m, 'webgpu', onEstado);
      } catch (err) {
        if (!erroEhPerdaWebGPU(err)) throw err;
        onEstado('WebGPU perdeu o aparelho (' +
          String(err?.message || err).slice(0, 160) +
          '), baixados do modelo 0,0 MB na prova — trocando para Smol CPU/WASM leve (~' +
          SMOL_WASM_DOWNLOAD_MB + ' MB), mais lento, sem nuvem.');
      }
    } else {
      onEstado((gpu.motivo || 'sem WebGPU neste navegador') +
        ' — usando reserva Smol CPU/WASM leve (~' + SMOL_WASM_DOWNLOAD_MB +
        ' MB), mais lento, sem nuvem.');
    }
  }
  try {
    onEstado(m.nome + ' CPU/WASM baixando/carregando neste aparelho — progresso aqui, um fio so para nao esquentar.');
    await cw.carregar(m, { onProgress });
    return await provarSmol(cw, m, 'wasm-cpu', onEstado);
  } catch (err) {
    throw new Error('Smol leve nao rodou: WebGPU indisponivel/perdeu o aparelho e a reserva CPU/WASM falhou (' +
      String(err?.message || err).slice(0, 220) +
      ') — nenhuma API externa foi chamada no lugar dele');
  }
}

// Botao nomeia o modelo ESCOLHIDO no menu (print 14:14: Qwen
// selecionada e botao ainda dizia Smol). Confirmar tamanho antes
// de baixar, um modelo por vez: o outro e descarregado antes.
export function rotuloBotaoBaixarModelo(id) {
  const m = modeloLocalPorId(id);
  return '🆓 ' + m.nome + ' — baixar e usar neste aparelho (~' +
    m.downloadMB + ' MB)';
}
// Campo 1.2.4 (Gustavo 23/12 17:04): Qwen travou de novo. Sem
// watchdog, carregar/provar travado trava para sempre. Teto por
// SEM-PROGRESSO (progresso renova o prazo, download grande nao e
// cortado) e teto da prova curta; estourou: worker terminado,
// estado nomeado, fallback cpu-reserva-moto-g15, medicoes no
// retorno/ticket, guardado intacto, quem trabalhou ninguem.
function comWatchdog(promessa, ms, codigo) {
  let timer = null, renovar = () => {};
  const vigia = new Promise((_, reject) => {
    renovar = () => { clearTimeout(timer);
      timer = setTimeout(() => reject(Object.assign(
        new Error(codigo), { codigo })), ms); };
    renovar();
  });
  return { promessa: Promise.race([promessa, vigia])
      .finally(() => clearTimeout(timer)), renovar };
}

// Cliente Qwen GGUF/wllama: Worker separado, so carrega no toque/
// confirmacao (sem auto-reload apos queda), um residente por vez,
// watchdog sem-progresso, fallback nomeado cpu-reserva-moto-g15.
let qwenWorker = null, qwenSeq = 0, qwenCarregado = null, qwenTrava = Promise.resolve(), qwenFila = Promise.resolve(), qwenCargas = 0;
// Cache curto de traducao Qwen validada: balao repetido entre
// paginas nao repete prefill/decode. Chave inclui modelo, linguas
// e glossario relevante; teto 128 entradas, so memoria da rodada.
const cacheQwenGguf = new Map();
function guardarCacheQwen(chave, valor) {
  if (!chave || !valor) return;
  cacheQwenGguf.delete(chave); cacheQwenGguf.set(chave, valor);
  while (cacheQwenGguf.size > 128) cacheQwenGguf.delete(cacheQwenGguf.keys().next().value);
}
// Gates G0-G4 (externo auditado): G0 escolhido conhecido, G1 memoria
// 4GB avisa Qwen3.5 sem bloquear (Gustavo decide), G2 trava um
// residente, G3 timeout/Parar, G4 quem trabalhou nomeado.
export function gatesQwenLocal({ modeloId='', deviceMemory=null, residenteId=null }={}) {
  const m = QWEN_GGUF_PINOS[modeloId] || null;
  const mem = Number(deviceMemory) || null;
  const aviso35 = /^qwen3\.5/.test(modeloId) && (!mem || mem<=4);
  return { g0Escolhido: !!m, modeloId, nome: m?.nome || modeloLocalPorId(modeloId)?.nome || modeloId,
    g1Memoria: aviso35 ? 'aviso-4gb-nao-bloqueia' : 'ok', aviso35,
    g2UmResidente: !residenteId || residenteId===modeloId,
    g3TimeoutParar: true, g4QuemNomeado: m?.quemTrabalhou || 'ninguem',
    decisao: aviso35 ? 'Gustavo decide bloquear ou so avisar' : 'seguir' };
}
const qwenPendentes = new Map();
export function pararQwenGguf(motivo = 'parado pela pessoa') {
  const w = qwenWorker; qwenWorker = null; qwenCarregado = null;
  try { w?.terminate?.(); } catch {}
  for (const [, pend] of qwenPendentes) {
    clearTimeout(pend.timer); clearTimeout(pend.teto); pend.reject(new Error(motivo +
      ' — guardado intacto, fallback cpu-reserva-moto-g15')); }
  qwenPendentes.clear();
  return { estado: 'parado', quemTrabalhou: [] };
}
// Desligar nao e bandeira: pede exit ao worker e so confirma
// quando ele responde descarregado; depois termina o worker.
// Falha/timeout termina tambem (nao deixa residente), mas volta
// confirmado:false com erro nomeado. Memoria liberada: null.
export async function descarregarQwenGgufConfirmado(
    { timeoutMs = 5000 } = {}) {
  const modeloId = qwenCarregado?.id || null;
  if (!qwenWorker) { qwenCarregado = null;
    return Object.freeze({ confirmado: true, modeloId,
      estado: 'nenhum-residente', memoriaLiberadaMB: null }); }
  try {
    const r = await qwenPedido({ tipo: 'descarregar' },
      { timeoutMs });
    if (r?.estado !== 'descarregado')
      throw new Error('Qwen GGUF nao confirmou descarregar');
    const w = qwenWorker; qwenWorker = null; qwenCarregado = null;
    try { w?.terminate?.(); } catch {}
    return Object.freeze({ confirmado: true, modeloId,
      estado: 'descarregado', memoriaLiberadaMB: null });
  } catch (e) {
    pararQwenGguf('descarregar Qwen GGUF nao confirmado');
    return Object.freeze({ confirmado: false, modeloId,
      estado: 'descarregar-erro',
      erro: String(e?.message || e).slice(0, 200),
      memoriaLiberadaMB: null });
  }
}
export function qwenGgufPronto(modeloId=''){return !!qwenCarregado&&(!modeloId||qwenCarregado.id===modeloId);}
function qwenPedido(msg, { onEstado = () => {}, onProgress = null,
    timeoutMs = 180000, WorkerImpl = globalThis.Worker,
    workerUrl = null, signal = null } = {}) {
  return new Promise((resolve, reject) => {
    if (!qwenWorker) {
      if (typeof WorkerImpl !== 'function') {
        reject(new Error('navegador sem Web Worker — Qwen GGUF nao roda na pagina principal; fallback cpu-reserva-moto-g15')); return; }
      qwenWorker = new WorkerImpl(workerUrl || new URL(
        './qwen-gguf-worker.js?v=' +
        (new URL(import.meta.url).searchParams.get('v') || 'dev'),
        import.meta.url), { type: 'module' });
      qwenWorker.onmessage = e => {
        const m = e.data || {}; const pend = qwenPendentes.get(m.id);
        if (!pend) return;
        if (m.tipo === 'fase') { pend.renova(); pend.onEstado?.(m.texto); return; }
        if (m.tipo === 'progresso') { pend.renova();
          pend.onProgress?.({ baixados: m.loaded, total: m.total,
            totalAprox: !!m.totalAprox, fase: m.fase,
            texto: 'bytes reais OPFS: ' + m.loaded }); return; }
        qwenPendentes.delete(m.id); clearTimeout(pend.timer); clearTimeout(pend.teto);
        if (m.tipo === 'erro') pend.reject(new Error(m.erro));
        else pend.resolve(m);
      };
      qwenWorker.onerror = e => pararQwenGguf(
        'Qwen GGUF worker quebrou: ' + (e?.message || 'erro sem detalhe'));
    }
    const id = ++qwenSeq;
    const pend = { resolve, reject, timer: null, onEstado, onProgress,
      renova() { clearTimeout(pend.timer);
        pend.timer = setTimeout(() => pararQwenGguf(
          'Qwen GGUF timeout nomeado sem progresso'), timeoutMs); } };
    // Teto total: fase repetida nao renova para sempre (campo
    // v1.2.60, 180s pagina 1). Carga/download mantem teto maior.
    if (msg.tipo === 'traduzir') pend.teto = setTimeout(() => {
      if (qwenPendentes.has(id)) pararQwenGguf(
        'Qwen GGUF teto total da traducao estourado — fallback nomeado, guardado intacto');
    }, Math.max(timeoutMs, 75000));
    qwenPendentes.set(id, pend); pend.renova();
    if (signal?.aborted) { pararQwenGguf('parado pela pessoa (Parar)'); return; }
    signal?.addEventListener?.('abort', () => pararQwenGguf('parado pela pessoa (Parar)'), { once:true });
    qwenWorker.postMessage({ ...msg, id });
  });
}
export async function carregarMotorQwenGguf(modeloId, opts = {}) {
  const pinos = QWEN_GGUF_PINOS[modeloId];
  if (!pinos) throw new Error('modelo GGUF desconhecido: ' + modeloId);
  const gates = gatesQwenLocal({ modeloId, deviceMemory: opts.deviceMemory ?? globalThis.navigator?.deviceMemory, residenteId: qwenCarregado?.id });
  if (gates.aviso35) opts.onEstado?.('Aviso 4GB: ' + gates.nome + ' escolhido sera usado e nomeado, sem bloquear — Gustavo decide bloquear ou so avisar.');
  const tarefa = qwenTrava.then(async () => {
    if (qwenCarregado?.id === modeloId) return qwenCarregado;
    if (qwenCarregado) {
      const fora = await descarregarQwenGgufConfirmado();
      if (!fora.confirmado) throw new Error(
        'um motor por vez: descarregar ' + fora.modeloId +
        ' nao confirmado (' + (fora.erro || fora.estado) +
        '); ' + modeloId + ' nao sobe junto, guardado intacto');
    }
    opts.onEstado?.('Modelo escolhido em uso: ' + gates.nome + ' (' + modeloId + '), quem vai trabalhar: ' + gates.g4QuemNomeado + '.');
    const r = await qwenPedido({ tipo: 'carregar', pinos }, opts); qwenCargas++;
    // O id da resposta é o número do pedido: o do modelo vem por último.
    qwenCarregado = { ...r, id: modeloId, estado: 'rodando', gates };
    return qwenCarregado;
  });
  qwenTrava = tarefa.catch(() => {});
  return tarefa;
}
// Benchmark CPU x GPU do mesmo GGUF no protocolo G15 (15 baloes
// por backend); hash/bytes/revisao fixados nos pinos.
// Gate do botao de benchmark Qwen: modelo vem da selecao da tela,
// nunca do principal em silencio; sem confirmacao explicita com
// tamanho, nada carrega nem baixa.
export function gateBenchmarkQwenG15({ modeloId = '', confirmado = false } = {}) {
  if (!modeloId) return Object.freeze({ ok:false, motivo:'modelo-nao-escolhido-na-tela' });
  if (!QWEN_GGUF_PINOS[modeloId]) return Object.freeze({ ok:false, motivo:'modelo-desconhecido-' + modeloId });
  if (confirmado !== true) return Object.freeze({ ok:false, motivo:'sem-confirmacao-explicita' });
  return Object.freeze({ ok:true, motivo:'confirmado', modeloId,
    downloadMB: QWEN_GGUF_PINOS[modeloId].downloadMB });
}
export async function medirGanhoGpuQwenGguf({ modeloId = MODELO_PRINCIPAL_ID,
    prompt = null, onEstado = () => {}, ...opts } = {}) {
  const pinos = QWEN_GGUF_PINOS[modeloId];
  if (!pinos) throw new Error('modelo GGUF desconhecido: ' + modeloId);
  // Protocolo G15: 15 baloes por backend, 3 frios + 12 aquecidos,
  // lote logico 3, contexto 512, carga uma vez por backend e ms so
  // da inferencia (motorMs do worker). Temperatura e GPU fisica
  // null nomeados; qualidade medida da saida real.
  const amostras = Array.isArray(prompt) ? prompt.map(String)
    : prompt ? Array(15).fill(String(prompt)) : [...AMOSTRAS_QWEN_G15];
  if (amostras.length !== QWEN_G15_BENCHMARK.baloesPorBackend)
    throw new Error('benchmark G15 exige exatamente 15 baloes por backend; nada reduzido silenciosamente');
  const heapMB = () => globalThis.performance?.memory?.usedJSHeapSize
    ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
  const resultados = { cpu: [], gpu: [] };
  const meta = { cpu: {}, gpu: {} };
  let memoriaPicoMB = heapMB();
  try {
    for (const backend of ['cpu', 'gpu']) {
      const fora = await descarregarQwenGgufConfirmado();
      if (!fora.confirmado) throw new Error(
        'benchmark um motor por vez: descarregar nao confirmado (' +
        (fora.erro || fora.estado) + '), guardado intacto');
      onEstado('G15 ' + backend.toUpperCase() + ': carregando uma vez (n_gpu_layers=' +
        (backend === 'gpu' ? 4 : 0) + '), 15 baloes; 3 frios + 12 aquecidos; lote 3; contexto 512.');
      const pronto = await qwenPedido(
        { tipo: 'carregar', pinos, forcarBackend: backend },
        { ...opts, onEstado });
      qwenCarregado = { ...pronto, id: modeloId, estado: 'rodando' };
      meta[backend] = { runtime: pronto.runtime || 'nao-carregado',
        camadasGpuEfetivas: pronto.camadasGpuEfetivas ?? pronto.nGpuLayers ?? 0,
        fallbackMotivo: pronto.fallbackMotivo || 'nenhum',
        hash: pronto.sha256 || QWEN_GGUF_PINOS[modeloId]?.sha256 || null };
      for (let i = 0; i < amostras.length; i++) {
        const lote = Math.floor(i / QWEN_G15_BENCHMARK.lote) + 1;
        const t0 = performance.now();
        try {
          const r = await qwenPedido({ tipo: 'traduzir', maxTokens: 32,
            mensagens: [{ role: 'system', content: 'Translator. Only translation.' },
              { role: 'user', content: amostras[i] }] },
            { ...opts, onEstado, timeoutMs: opts.timeoutMs || 75000 });
          resultados[backend].push({
            ms: Number.isFinite(r.motorMs) && r.motorMs > 0 ? Math.round(r.motorMs)
              : Math.max(1, Math.round(performance.now() - t0)),
            lote, balao: i + 1, tokensOut: r.tokensOut ?? null,
            residuoCjk: residuoCjkTexto(r.texto), truncado: false, erro: null });
          if (r.runtime) meta[backend].runtime = r.runtime;
          if (r.fallbackMotivo) meta[backend].fallbackMotivo = r.fallbackMotivo;
        } catch (e) {
          const msg = String(e?.message || e).slice(0, 200);
          resultados[backend].push({ ms: null, lote, balao: i + 1,
            tokensOut: null, residuoCjk: 0,
            truncado: /saida-cortada/.test(msg), erro: msg });
          onEstado('G15 ' + backend + ' balao ' + (i + 1) + ' erro nomeado: ' + msg);
        }
        const h = heapMB();
        if (h !== null) memoriaPicoMB = Math.max(memoriaPicoMB ?? 0, h);
      }
    }
    const cpu = resumirBackendQwenG15(resultados.cpu);
    const gpu = resumirBackendQwenG15(resultados.gpu);
    const decisaoMotor = decidirBenchmarkQwenG15({ cpu, gpu,
      runtime: meta.gpu.runtime, camadasGpuEfetivas: meta.gpu.camadasGpuEfetivas,
      fallbackMotivo: meta.gpu.fallbackMotivo });
    const resumo = textoResumoQwenG15({ cpu, gpu, decisao: decisaoMotor });
    onEstado(resumo + ' memoriaPicoHeapMB=' + (memoriaPicoMB ?? 'null') +
      ' hash=' + meta.gpu.hash);
    return { cpu, gpu, resultados, meta, decisaoMotor, resumo,
      ganhoPct: decisaoMotor.ganhoPct, vitorias: decisaoMotor.vitorias,
      memoriaPicoMB, memoriaEstado: memoriaPicoMB === null ? 'nao-medida' : 'heap-js-amostrado-nao-ram-android',
      campo: 'NAO PROVADO', temperatura: null, gpuHardwareUtilPct: null };
  } finally {
    await descarregarQwenGgufConfirmado().catch(() => {});
  }
}
export async function traduzirQwenGguf(texto, { modeloId = MODELO_PRINCIPAL_ID,
    origem = 'Japanese', destino = 'Brazilian Portuguese',
    glossario = '', promptPronto = '', ...opts } = {}) {
  let glossarioUtil = glossario, chaveCache = '';
  if (!promptPronto) {
    const { planoContextoQwen, filtrarGlossarioRelevante } =
      await import('./manga-page-pipeline.js?v=1.2.171');
    glossarioUtil = filtrarGlossarioRelevante([texto], glossario);
    const plano = planoContextoQwen([texto],
      { contextoTokens: 512, glossario: glossarioUtil });
    if (!plano.cabe) throw Object.assign(
      new Error('contexto-estourado-sem-corte: Qwen nao chamado, fonte preservada para fallback/needs_review'),
      { code: 'contexto-estourado-sem-corte' });
    chaveCache = chaveCacheQwenGguf({ modeloId, origem, destino,
      glossario: glossarioUtil, texto });
    if (cacheQwenGguf.has(chaveCache)) {
      opts.onMedicao?.({ cacheHit: true, motorMs: 0, totalMs: 0,
        tentativas: 0, retry: 0, tokensIn: null, tokensOut: null });
      return cacheQwenGguf.get(chaveCache);
    }
  }
  const enfileirou = performance.now(); let filaMs = null;
  const tarefa = qwenFila.then(async () => {
    filaMs = Math.round(performance.now() - enfileirou);
    const t0 = performance.now(); const cargasAntes = qwenCargas;
    if (qwenCarregado?.id !== modeloId)
      await carregarMotorQwenGguf(modeloId, opts);
    const prompt = promptPronto || promptQwenGguf(texto,
      { origem, destino, glossario: glossarioUtil, reforco: false });
    const pedir = reforco => qwenPedido({ tipo: 'traduzir',
      maxTokens: maxTokensQwenGguf(texto), mensagens: [
      { role: 'system', content: 'Translator. Only translation.' },
      { role: 'user', content: reforco ? promptQwenGguf(texto,
        { origem, destino, glossario: glossarioUtil, reforco: true }) : prompt }] },
      { ...opts, timeoutMs: opts.timeoutMs || 60000 });
    let tentativas = 1, motorMs = 0;
    let r = await pedir(false); motorMs += r.motorMs || 0;
    let out = limparSaidaQwenGguf(r.texto);
    // Prompt pronto (cascata) tem língua e validação próprias: o retry
    // genérico trocaria o destino pelo padrão.
    if (!promptPronto && !saidaQwenValida(out, texto, destino)) {
      tentativas = 2;
      opts.onEstado?.('Qwen devolveu eco/resíduo — nova tentativa reforçada, guardado intacto.');
      r = await pedir(true); motorMs += r.motorMs || 0;
      const out2 = limparSaidaQwenGguf(r.texto);
      if (saidaQwenValida(out2, texto, destino) || out2) out = out2;
    }
    if (chaveCache && saidaQwenValida(out, texto, destino))
      guardarCacheQwen(chaveCache, out);
    const medicao = { filaMs, promptChars: prompt.length, cacheHit: false,
      tokensIn: r.tokensIn ?? null, tokensOut: r.tokensOut ?? null,
      fonteChars: String(texto || '').length,
      maxTokens: maxTokensQwenGguf(texto), tentativas,
      retry: tentativas - 1, motorMs: Math.round(motorMs),
      reload: qwenCargas - cargasAntes, cargas: qwenCargas,
      totalMs: Math.round(performance.now() - t0),
      prefillMs: null, decodeMs: null, gpuUtil: null, gpuLayerOffload: r.gpuLayerOffload || null, gpuHardwareUtilPct: null, temperatura: null, motorUsaGpu: r.motorUsaGpu || 'nao-provado-motor-nao-carregado', camadasGpuPedidas: r.camadasGpuPedidas ?? null, camadasGpuEfetivas: r.camadasGpuEfetivas ?? null, fallbackMotivo: r.fallbackMotivo || 'nenhum' };
    opts.onMedicao?.(medicao);
    return out;
  });
  qwenFila = tarefa.catch(() => {});
  return tarefa;
}
export async function traduzirQwenGgufBatch(textos = [], { modeloId = MODELO_PRINCIPAL_ID, origem = 'Japanese', destino = 'Brazilian Portuguese', glossario = '', ...opts } = {}) {
  const { promptLotePagina, parseLoteNumerado, planoContextoQwen,
    planoDedupeLoteQwen } =
    await import('./manga-page-pipeline.js?v=1.2.171');
  const dedupe = planoDedupeLoteQwen(textos, opts.contextos || []);
  if (dedupe.evitadas > 0) {
    const r = await traduzirQwenGgufBatch(dedupe.unicos,
      { modeloId, origem, destino, glossario, ...opts,
        contextos: dedupe.contextosUnicos });
    return { textos: dedupe.mapa.map(i => r.textos[i] || ''),
      medicao: { ...r.medicao, regioes: textos.length,
        dedupeEvitadas: dedupe.evitadas } };
  }
  // Aulas professor: contexto 512 fechado. Lote que estoura
  // prompt+saida reparte em metades sequenciais (um residente),
  // em vez de pedir 512 tokens de saida sem espaco pro prompt.
  const orcamento = planoContextoQwen(textos,
    { contextoTokens: 512, glossario, contextos: opts.contextos || [] });
  if (orcamento.acao === 'needs_review-sem-corte') {
    const medicao = { regioes: textos.length, motorMs: 0, totalMs: 0,
      tokensIn: null, tokensOut: null, contexto: 512, concorrencia: 1,
      promptTokensEstimados: orcamento.promptTokensEstimados,
      contextoCabe: false, motivo: 'contexto-estourado-sem-corte' };
    opts.onMedicao?.(medicao);
    return { textos: textos.map(() => ''), medicao };
  }
  if (orcamento.acao === 'repartir') {
    const meio = Math.ceil(textos.length / 2);
    const contextos = opts.contextos || [];
    const a = await traduzirQwenGgufBatch(textos.slice(0, meio),
      { modeloId, origem, destino, glossario, ...opts, contextos: contextos.slice(0, meio) });
    const b = await traduzirQwenGgufBatch(textos.slice(meio),
      { modeloId, origem, destino, glossario, ...opts, contextos: contextos.slice(meio) });
    return { textos: [...a.textos, ...b.textos],
      medicao: { ...b.medicao, regioes: textos.length, sublotes: 2,
        promptTokensEstimados: orcamento.promptTokensEstimados,
        contextoEstouradoRepartido: true } };
  }
  const prompt = promptLotePagina(textos, { origem, destino, glossario, contextos: opts.contextos || [] });
  const enfileirou = performance.now(); let filaMs = null;
  const tarefa = qwenFila.then(async () => {
    filaMs = Math.round(performance.now() - enfileirou);
    const t0 = performance.now(); const cargasAntes = qwenCargas;
    if (qwenCarregado?.id !== modeloId) await carregarMotorQwenGguf(modeloId, opts);
    const maxTokens = orcamento.maxTokensSaida;
    const r = await qwenPedido({ tipo: 'traduzir', maxTokens, mensagens: [
      { role: 'system', content: 'Translator. Only numbered translations.' },
      { role: 'user', content: prompt }] }, { ...opts, timeoutMs: opts.timeoutMs || 75000 });
    const lista = parseLoteNumerado(limparSaidaQwenGguf(r.texto), textos.length);
    const medicao = { filaMs, promptChars: prompt.length, cacheHit: false,
      tokensIn: r.tokensIn ?? null, tokensOut: r.tokensOut ?? null, regioes: textos.length,
      maxTokens, tentativas: 1, retry: 0, motorMs: Math.round(r.motorMs || 0),
      reload: qwenCargas - cargasAntes, cargas: qwenCargas,
      totalMs: Math.round(performance.now() - t0), prefillMs: null, decodeMs: null,
      modelo: modeloId, quantizacao: 'Q4_K_M', contexto: 512, concorrencia: 1, sha256: QWEN_GGUF_PINOS[modeloId]?.sha256 || null,
      promptTokensEstimados: orcamento.promptTokensEstimados,
      contextoCabe: orcamento.cabe, loteLogicoBaloes: textos.length, msMedioPorBalaoLote: textos.length ? Math.round((r.motorMs || 0) / textos.length) : null, estadoTermico: 'nao-declarado', temperatura: null, gpuUtil: null, gpuLayerOffload: r.gpuLayerOffload || null, gpuHardwareUtilPct: null, motorUsaGpu: r.motorUsaGpu || 'nao-provado-motor-nao-carregado', camadasGpuPedidas: r.camadasGpuPedidas ?? null, camadasGpuEfetivas: r.camadasGpuEfetivas ?? null, fallbackMotivo: r.fallbackMotivo || 'nenhum' };
    opts.onMedicao?.(medicao);
    return { textos: lista, medicao };
  });
  qwenFila = tarefa.catch(() => {});
  // Lote cortado: reparte em metades. Uma fala só não tem como
  // repartir e o erro sobe, para o fallback manter a fonte.
  return tarefa.catch(async erro => {
    if (textos.length < 2 || !/saida-cortada/.test(erro?.message)) throw erro;
    const meio = Math.ceil(textos.length / 2);
    const contextos = opts.contextos || [];
    const parte = (de, ate) => traduzirQwenGgufBatch(textos.slice(de, ate),
      { modeloId, origem, destino, glossario, ...opts, contextos: contextos.slice(de, ate) });
    const a = await parte(0, meio), b = await parte(meio, textos.length);
    return { textos: [...a.textos, ...b.textos],
      medicao: { ...b.medicao, regioes: textos.length, sublotes: 2,
        saidaCortadaRepartida: true } };
  });
}
export async function baixarEProvarQwenGguf({ modeloId = MODELO_PRINCIPAL_ID,
    confirmFn = null, onProgress = null, onEstado = () => {} } = {}) {
  const t0 = Date.now();
  const m = modeloLocalPorId(modeloId);
  const pinos = QWEN_GGUF_PINOS[m.id];
  const confirma = confirmFn || (typeof confirm === 'function' ? confirm : () => false);
  if (!confirma(textoConfirmacaoDownload(m)))
    return { estado: 'cancelado', modeloId: m.id, quemTrabalhou: [] };
  try { clienteModeloLocalCompartilhado().terminar(); } catch {}
  try { clienteSmolWasmCompartilhado().terminar(); } catch {}
  if (motorHyMt3 || hyWorker) pararHyMt3('um motor por vez: descarregar Hy antes de ' + m.nome);
  onEstado(m.nome + ' baixando/carregando wllama (GPU parcial se adapter/device, senao CPU) — progresso bytes reais OPFS, Parar visivel.');
  try {
    const motor = await carregarMotorQwenGguf(m.id, { onEstado, onProgress });
    const provaTexto = await traduzirQwenGguf('こんにちは、元気ですか？',
      { modeloId: m.id, origem: 'Japanese', destino: 'Brazilian Portuguese', onEstado });
    const quemTrabalhou = [pinos.quemTrabalhou + '-' + (motor.runtime || 'wllama-cpu') + ' trabalhou na prova curta neste aparelho'];
    onEstado(m.nome + ' trabalhou aqui (' + (motor.runtime || 'wllama-cpu') + ' gpu=' + (motor.gpu || 'nao-tentado') + ' n_gpu_layers=' + (motor.config?.n_gpu_layers ?? 0) + ' motorUsaGpu=' + (motor.motorUsaGpu || 'nao-provado-motor-nao-carregado') + ' fallbackMotivo=' + (motor.fallbackMotivo || 'nenhum') + '): “' +
      provaTexto.slice(0, 120) + '” — quem trabalhou: ' + quemTrabalhou[0] + '.');
    return { estado: 'pronto', modeloId: m.id, backend: motor.runtime || 'wllama-cpu',
      provaTexto, quemTrabalhou,
      medicoes: { motorMs: Date.now() - t0, baixadosBytes: motor.bytes,
        etag: motor.etag || 'nao-informado', config: motor.config || pinos.config, gpu: motor.gpu || 'nao-tentado', motorUsaGpu: motor.motorUsaGpu || 'nao-provado-motor-nao-carregado', camadasGpuPedidas: motor.camadasGpuPedidas ?? null, camadasGpuEfetivas: motor.camadasGpuEfetivas ?? null, fallbackMotivo: motor.fallbackMotivo || 'nenhum',
        sha256: QWEN_GGUF_PINOS[m.id]?.sha256 || null } };
  } catch (err) {
    pararQwenGguf('Qwen GGUF nao rodou');
    const estado = 'qwen-gguf-erro-fallback-cpu-reserva';
    onEstado(m.nome + ' nao rodou (' + estado + ': ' +
      String(err?.message || err).slice(0, 180) +
      ') — guardado intacto, nada limpo. Fallback nomeado cpu-reserva-moto-g15: ' +
      'Smol CPU/WASM em Mais opcoes, ou visao com sua chave. Quem trabalhou: ninguem.');
    return { estado, modeloId: m.id, quemTrabalhou: [],
      fallback: 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes',
      medicoes: { estado, motorMs: Date.now() - t0,
        downloadMB: m.downloadMB, config: pinos.config } };
  }
}

export function notaModeloAvancado(id, principalId, deviceMemory = null) {
  if (!id || id === principalId) return '';
  return (gatesQwenLocal({ modeloId: id, deviceMemory }).aviso35
      ? 'Aviso 4GB: ' + modeloLocalPorId(id).nome + ' pode travar este aparelho. ' : '') +
    'A traducao continua usando ' + modeloLocalPorId(principalId).nome +
    '; este aqui so baixa e faz a prova curta.';
}
export async function travaSemGpu(modeloId, detectarGpu = detectarWebGPU) {
  const m = modeloLocalPorId(modeloId);
  if (QWEN_GGUF_PINOS[m.id] || m.id === 'smollm2-135m-instruct' || m.id === 'hy-mt3-1.8b-q4') return '';
  const gpu = await detectarGpu();
  return gpu.ok ? '' : m.nome + ' precisa de GPU e este aparelho nao ofereceu uma: nada foi baixado. Use o Qwen3 0.6B GGUF (principal, roda na CPU).';
}
export async function baixarEProvarModeloEscolhido({ modeloId = null,
    cliente = null, clienteWasm = null, clienteOutro = null,
    confirmFn = null, detectarGpu = detectarWebGPU,
    semProgressoMs = 90000, provaMs = 120000,
    onProgress = null, onEstado = () => {} } = {}) {
  const t0 = Date.now();
  const m = modeloLocalPorId(modeloId);
  if (m.id === 'smollm2-135m-instruct')
    return baixarEProvarSmolLeve({ cliente, clienteWasm, confirmFn,
      detectarGpu, onProgress, onEstado });
  if (QWEN_GGUF_PINOS[m.id])
    return baixarEProvarQwenGguf({ modeloId: m.id, confirmFn,
      onProgress, onEstado });
  const c = cliente || clienteModeloLocalCompartilhado();
  if (c.modeloCarregado?.id === m.id)
    return provarSmol(c, m, 'webgpu', onEstado);
  // Ticket #170/print 15:01: sem adaptador GPU, nao confirmar nem
  // baixar 1235 MB a toa. Fallback nomeado CPU/WASM (Smol reserva
  // em Mais opcoes), quem trabalhou ninguem, baixados 0.
  const gpu = await detectarGpu();
  if (!gpu.ok) {
    onEstado(m.nome + ' nao rodou: ' + (gpu.motivo || 'sem WebGPU') +
      ' — baixados 0, nada baixou. Fallback nomeado cpu-reserva-moto-g15: Smol CPU/WASM ' +
      'leve em Mais opcoes (sem GPU, mais lento), ou visao com sua ' +
      'chave. Quem trabalhou: ninguem ainda.');
    return { estado: 'sem-webgpu-fallback-cpu-wasm', modeloId: m.id,
      quemTrabalhou: [], fallback: 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes' };
  }
  const confirma = confirmFn || (typeof confirm === 'function' ? confirm : () => false);
  if (!confirma('Baixar ' + m.nome + ' neste aparelho e usar sem chave/fichinha?\n\n' +
      'Download: ~' + m.downloadMB + ' MB. Memoria estimada ao rodar: ~' +
      m.memoriaMB + ' MB. Um modelo por vez: o modelo atual e descarregado ' +
      'antes (um ou outro, nunca dois residentes). Pode esquentar ou fechar ' +
      'a aba em aparelho fraco (moto g15 sem prova). Se ja baixou, usa o ' +
      'guardado sem baixar de novo. Nada do guardado/chaves/cache e limpo.'))
    return { estado: 'cancelado', modeloId: m.id, quemTrabalhou: [] };
  // Um ou outro: descarregar o outro residente antes de subir.
  const outro = clienteOutro || clienteSmolWasmCompartilhado();
  try { if (outro && outro !== c) outro.terminar(); } catch {}
  if (motorHyMt3 || hyWorker) pararHyMt3('um modelo por vez: descarregar Hy antes de ' + m.nome);
  onEstado(m.nome + ' baixando/carregando via WebGPU neste aparelho (~' +
    m.downloadMB + ' MB) — progresso aqui, Parar continua valendo. ' +
    'Se travar sem progresso, watchdog nomeia e chama cpu-reserva-moto-g15.');
  const travou = (fase) => {
    try { c.terminar(); } catch {}
    const estado = fase === 'prova'
      ? 'qwen-travou-na-prova-fallback-cpu-reserva'
      : 'qwen-travou-sem-progresso-fallback-cpu-reserva';
    const motorMs = Date.now() - t0;
    onEstado(m.nome + ' travou (' + estado + ', motor ' + motorMs +
      ' ms medidos) — worker terminado, guardado intacto, nada limpo. ' +
      'Fallback nomeado cpu-reserva-moto-g15: Smol CPU/WASM leve em ' +
      'Mais opcoes, ou visao com sua chave. Quem trabalhou: ninguem. ' +
      'Nao funcionou? Clique aqui: ticket leva medicoes completas.');
    return { estado, modeloId: m.id, quemTrabalhou: [],
      fallback: 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes',
      medicoes: { estado, motorMs, semProgressoMs, provaMs,
        downloadMB: m.downloadMB, memoriaMB: m.memoriaMB } };
  };
  // Print 17:12: exit1, baixados 0, quem trabalhou nao foi Smol.
  const caiu = (err) => {
    try { c.terminar(); } catch {}
    const estado = 'qwen-exit1-fallback-cpu-reserva';
    const motorMs = Date.now() - t0;
    onEstado(m.nome + ' nao rodou (' + estado + ': ' +
      String(err?.message || err).slice(0, 160) + ', motor ' + motorMs +
      ' ms medidos) — baixados 0, worker terminado, guardado intacto. ' +
      'Fallback nomeado cpu-reserva-moto-g15: Smol CPU/WASM leve em ' +
      'Mais opcoes, ou visao com sua chave. Quem trabalhou nao foi o Smol. ' +
      'Nao funcionou? Clique aqui: ticket leva medicoes completas.');
    return { estado, modeloId: m.id, quemTrabalhou: [],
      fallback: 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes',
      medicoes: { estado, motorMs, baixadosMB: 0,
        downloadMB: m.downloadMB, memoriaMB: m.memoriaMB } };
  };
  const ehExit1 = err => /exit1|nenhum adaptador|no adapter|disposed|webgpu|mapAsync|GPUBuffer|external Instance|device.*lost/i
    .test(String(err?.message || err));
  let vigia = null;
  try {
    vigia = comWatchdog(c.carregar(m, { onProgress: p => {
      vigia?.renovar(); onProgress?.(p); } }),
      semProgressoMs, 'sem-progresso');
    await vigia.promessa;
  } catch (err) {
    if (err?.codigo === 'sem-progresso') return travou('carga');
    if (ehExit1(err)) return caiu(err);
    throw err;
  }
  try {
    return await comWatchdog(provarSmol(c, m, 'webgpu', onEstado),
      provaMs, 'prova').promessa;
  } catch (err) {
    if (err?.codigo === 'prova') return travou('prova');
    if (ehExit1(err)) return caiu(err);
    throw err;
  }
}

// Dois motores juntos em sequencia segura (Gustavo 22/12 21:41):
// Smol leve primeiro/reserva, Hy especialista quando confirmado
// e necessario; nunca dois residentes. Adaptadores reais dos
// runtimes que ja existiam: Smol WebLLM/WebGPU com reserva
// CPU/WASM nomeada, Hy GGUF via wllama. Sem download automatico:
// confirmado=false ou restrito sem cache = nao-executado nomeado.
export async function medirMemoriaBenchmark({ perf = globalThis.performance,
    crossOriginIsolated = globalThis.crossOriginIsolated } = {}) {
  // Medida precisa exige isolamento COOP/COEP, que o Pages nao
  // entrega; nao quebrar o site por isso. Heap JS nao e RAM total.
  if (crossOriginIsolated && typeof perf?.measureUserAgentSpecificMemory === 'function') {
    try {
      const m = await perf.measureUserAgentSpecificMemory();
      return { estado: 'memoria-pagina-medida',
        paginaMB: Math.round(m.bytes / 1048576),
        texto: 'Memoria da pagina medida: ' + Math.round(m.bytes / 1048576) + ' MB.' };
    } catch { return { estado: 'nao-medido',
      texto: 'Memoria nao-medido: navegador recusou a medida.' }; }
  }
  if (perf?.memory?.usedJSHeapSize) {
    const usado = Math.round(perf.memory.usedJSHeapSize / 1048576);
    return { estado: 'heap-js-medido', heapUsadoMB: usado,
      texto: 'Heap JS medido: ' + usado + ' MB — nao e RAM total do aparelho.' };
  }
  return { estado: 'nao-medido',
    texto: 'Memoria nao-medido neste navegador (sem heap nem isolamento COOP/COEP).' };
}
async function criarAdaptadoresDoisMotores({ language = 'português brasileiro',
    glossary = [], smolId = 'smollm2-135m-instruct', smolConfirmado = false,
    hyConfirmado = false, hySomenteCache = false, restrito = false,
    dedicado = false, onStage = () => {} } = {}) {
  const modeloSmol = modeloLocalPorId(smolId);
  const clienteGpu = dedicado ? criarClienteModeloLocal()
    : clienteModeloLocalCompartilhado();
  const clienteWasm = dedicado ? criarClienteSmolWasm()
    : clienteSmolWasmCompartilhado();
  let clienteAtual = null, backendAtual = null;
  const fallbacksSmol = [];
  const carregarWasm = async ({ signal = null, onProgress = null } = {}) => {
    onStage('Smol CPU/WASM leve carregando neste aparelho, um fio so.', 15, '');
    await clienteWasm.carregar(modeloSmol, { signal, onProgress });
    clienteAtual = clienteWasm; backendAtual = 'wasm-cpu';
  };
  let smolDisponivel = !!smolConfirmado;
  let smolMotivo = smolConfirmado ? null : 'smol-nao-confirmado';
  if (restrito && smolConfirmado &&
      clienteGpu.modeloCarregado?.id !== modeloSmol.id &&
      clienteWasm.modeloCarregado?.id !== modeloSmol.id) {
    const tem = await clienteGpu.temCache(modeloSmol).catch(() => false);
    if (!tem) { smolDisponivel = false; smolMotivo = 'restrito-sem-cache-smol'; }
  }
  const smol = {
    id: modeloSmol.id, nome: modeloSmol.nome,
    get runtime() { return backendAtual === 'wasm-cpu' ? 'wasm-cpu' : 'webllm-webgpu'; },
    confirmado: !!smolConfirmado, disponivel: smolDisponivel,
    motivoNaoExecutado: smolMotivo, fallbacks: fallbacksSmol,
    async carregar({ signal = null, onProgress = null } = {}) {
      if (clienteWasm.modeloCarregado?.id === modeloSmol.id) {
        clienteAtual = clienteWasm; backendAtual = 'wasm-cpu'; return;
      }
      if (clienteGpu.modeloCarregado?.id === modeloSmol.id) {
        clienteAtual = clienteGpu; backendAtual = 'webgpu'; return;
      }
      const gpu = await detectarWebGPU();
      if (!gpu.ok) {
        if (modeloSmol.id !== 'smollm2-135m-instruct') throw new Error(gpu.motivo);
        fallbacksSmol.push('sem-webgpu-reserva-wasm');
        onStage((gpu.motivo || 'sem WebGPU') + ' — reserva Smol CPU/WASM.', 15, '');
        await carregarWasm({ signal, onProgress }); return;
      }
      try {
        await clienteGpu.carregar(modeloSmol, { signal, onProgress });
        clienteAtual = clienteGpu; backendAtual = 'webgpu';
      } catch (e) {
        if (modeloSmol.id !== 'smollm2-135m-instruct' || !erroEhPerdaWebGPU(e)) throw e;
        fallbacksSmol.push('webgpu-perdeu-aparelho-reserva-wasm');
        try { clienteGpu.terminar(); } catch {}
        onStage('WebGPU perdeu o aparelho — trocando para Smol CPU/WASM leve, sem nuvem.', 15, '');
        await carregarWasm({ signal, onProgress });
      }
    },
    async traduzir(texto, { signal = null, onProgress = null } = {}) {
      try {
        return await traduzirComModeloLocal(clienteAtual, texto,
          { language, glossary, signal, onProgress });
      } catch (e) {
        if (backendAtual !== 'webgpu' || modeloSmol.id !== 'smollm2-135m-instruct' ||
            !erroEhPerdaWebGPU(e) || signal?.aborted) throw e;
        fallbacksSmol.push('disposed-webgpu-reserva-wasm');
        try { clienteGpu.terminar(); } catch {}
        clienteAtual = null; backendAtual = null;
        onStage('Smol WebGPU morreu (disposed) — reserva CPU/WASM entra uma vez, sem repetir motor morto.', 15, '');
        await carregarWasm({ signal, onProgress });
        return traduzirComModeloLocal(clienteAtual, texto,
          { language, glossary, signal, onProgress });
      }
    },
    cancelar() {
      try { clienteAtual?.interromper?.(); } catch {}
      try { clienteAtual?.terminar?.(); } catch {}
    },
    async descarregar() {
      try { await clienteAtual?.descarregar?.(); } catch {}
      try { clienteAtual?.terminar?.(); } catch {}
      try { clienteGpu.terminar(); } catch {}
      try { clienteWasm.terminar(); } catch {}
      clienteAtual = null; backendAtual = null;
      await new Promise(r => setTimeout(r, 0));
    },
  };
  const cacheHy = (hyConfirmado && (hySomenteCache || restrito))
    ? await estadoCacheHyMt3().catch(() => ({ baixado: false })) : null;
  let hyDisponivel = !!hyConfirmado;
  let hyMotivo = hyConfirmado ? null : 'hy-nao-confirmado';
  if (hyConfirmado && hySomenteCache && !cacheHy?.baixado && !motorHyMt3) {
    hyDisponivel = false; hyMotivo = 'hy-sem-cache-benchmark-nao-baixa';
  }
  if (hyConfirmado && restrito && !cacheHy?.baixado && !motorHyMt3) {
    hyDisponivel = false; hyMotivo = 'restrito-sem-cache-hy';
  }
  const hy = {
    id: 'hy-mt3-1.8b-q4', nome: 'Tencent Hy-MT3 1.8B Q4_K_M',
    runtime: 'wllama-gguf', confirmado: !!hyConfirmado,
    disponivel: hyDisponivel, motivoNaoExecutado: hyMotivo,
    async carregar({ onProgress = null } = {}) {
      const barreira = barreiraMemoriaHyMt3({
        deviceMemory: globalThis.navigator?.deviceMemory,
        caiuAntes: !!marcadorCargaHyMt3(globalThis.localStorage) });
      if (!barreira.ok) throw new Error(barreira.texto);
      await carregarMotorHyMt3Wllama({ perfil: barreira,
        pinta: (t, fase) => { onStage(t, 20, fase || ''); onProgress?.({ texto: t, fase }); } });
    },
    async traduzir(texto) {
      return traduzirHyMt3(texto, { lingua: language,
        glossario: (glossary || []).map(g => g.original + ' = ' + g.translation).join('; ') });
    },
    cancelar(motivo) { pararHyMt3('motor local cancelado (' + (motivo || 'parar') + ')'); },
    async descarregar() {
      pararHyMt3('sequencia segura: descarregar Hy antes do outro motor');
      await new Promise(r => setTimeout(r, 0));
    },
  };
  if (QWEN_GGUF_PINOS[modeloSmol.id]) {
    const pinos = QWEN_GGUF_PINOS[modeloSmol.id];
    const qwen = { id: modeloSmol.id, nome: modeloSmol.nome,
      runtime: 'wllama-gguf', confirmado: !!smolConfirmado,
      disponivel: !!smolConfirmado,
      motivoNaoExecutado: smolConfirmado ? null : 'qwen-gguf-nao-confirmado',
      fallbacks: ['cpu-reserva-moto-g15'],
      async carregar({ onProgress = null } = {}) {
        await carregarMotorQwenGguf(modeloSmol.id, {
          onEstado: t => onStage(t, 20, ''),
          onProgress: p => onProgress?.({ texto: 'bytes reais OPFS ' + (p.baixados || 0), fase: p.fase }) }); },
      async traduzir(texto) {
        const destino = /english|ingl/i.test(String(language || ''))
          ? 'English' : 'Brazilian Portuguese';
        let medicao=null; const out=await traduzirQwenGguf(texto, { modeloId: modeloSmol.id,
          origem: 'Japanese', destino, onMedicao:m=>{medicao=m;},
          glossario: (glossary || []).map(g => g.original + ' = ' + g.translation).join('; ') });
        return medicao ? { texto: out, medicao } : out; },
      async traduzirLote(textos, opts = {}) {
        const destino = /english|ingl/i.test(String(language || '')) ? 'English' : 'Brazilian Portuguese';
        return traduzirQwenGgufBatch(textos, { modeloId: modeloSmol.id, origem: 'Japanese', destino, contextos: opts.contextos || [],
          glossario: (glossary || []).map(g => g.original + ' = ' + g.translation).join('; ') }); },
      cancelar(motivo) { pararQwenGguf('motor local cancelado (' + (motivo || 'Parar') + ')'); },
      async descarregar() {
        const fora = await descarregarQwenGgufConfirmado();
        if (!fora.confirmado) throw new Error(
          'descarregar Qwen GGUF nao confirmado: ' +
          (fora.erro || fora.estado));
      } };
    return [qwen, hy];
  }
  return [smol, hy];
}
let sequenciaProduto = null, sequenciaProdutoChave = '';
// P0 desenhando: descarregar aguardado antes dos canvases (4GB).
export async function descarregarMotorLocalProduto() {
  if (!sequenciaProduto) return { confirmado: true, motorId: null,
    estado: 'nenhum-residente' };
  return sequenciaProduto.descarregar();
}
export async function prepararSequenciaDoisMotores(opts = {}) {
  const chave = JSON.stringify([opts.language || '', opts.glossary || [],
    opts.smolId || '', !!opts.smolConfirmado, !!opts.hyConfirmado, !!opts.restrito]);
  if (sequenciaProduto && sequenciaProdutoChave === chave) return sequenciaProduto;
  if (sequenciaProduto) await sequenciaProduto.descarregar();
  const motores = await criarAdaptadoresDoisMotores({ ...opts, dedicado: false });
  const sequencia = criarSequenciaMotores({ motores, descansoMs: 250,
    onEvento: (e) => { opts.onTransicaoMotor?.(e);
      opts.onStage?.('Motores em sequencia: ' + e.tipo +
      ' ' + (e.motorId || ''), 20, e.motivo || e.erro || ''); } });
  sequenciaProduto = {
    traduzir: (texto, o = {}) => sequencia.traduzir(texto,
      { timeoutMs: 45000, signal: opts.signal || null, ...o }),
    traduzirLote: (textos, o = {}) => sequencia.traduzirLote(textos,
      { timeoutMs: 75000, signal: opts.signal || null, ...o }),
    estado: () => sequencia.estado(),
    descarregar: () => sequencia.descarregarAtual('parar-ou-fechar'),
  };
  sequenciaProdutoChave = chave;
  return sequenciaProduto;
}
// Benchmark manual: clientes dedicados, motores atuais
// descarregados antes (confirmado na tela), Hy so se ja em cache
// (benchmark nao baixa 1,348 GB), Smol135 e o leve real do G15.
export async function rodarBenchmarkLocalManual({ confirmadoHy = false,
    signal = null, onProgress = () => {} } = {}) {
  try { clienteModeloLocalCompartilhado().terminar(); } catch {}
  try { clienteSmolWasmCompartilhado().terminar(); } catch {}
  if (motorHyMt3 || hyWorker) pararHyMt3('benchmark manual: um motor por vez');
  const motores = await criarAdaptadoresDoisMotores({
    smolId: 'smollm2-135m-instruct', smolConfirmado: true,
    hyConfirmado: !!confirmadoHy, hySomenteCache: true, dedicado: true,
    onStage: (t) => onProgress({ fase: 'estado', texto: t }) });
  const relatorio = await rodarBenchmarkMotores({ motores, signal,
    timeoutMs: 120000, descansoMs: 500, onProgress,
    medirMemoria: () => medirMemoriaBenchmark() });
  relatorio.capacidade = await detectarCapacidadeAtual().catch(() => null);
  relatorio.texto = textoResumoBenchmark(relatorio) +
    (relatorio.capacidade ? '\nCapacidade: ' + relatorio.capacidade.texto : '');
  return relatorio;
}

export function motoresTravadosUi(){
  try{return globalThis.document?.documentElement?.dataset?.motoresTravados==='1';}
  catch{return false;}}
export function montarUiModeloLocal(ui) {
  if (!ui || ui.dataset.montado) return;
  ui.dataset.montado = '1';
  // Tela simples v430: um modelo leve (SmolLM2 135M) e um botão
  // baixar com progresso/erro nomeado; o resto fica em detalhes.
  ui.innerHTML = '<button id="modelo-local-botao" type=button aria-pressed="false">🆓 Usar modelo local primeiro — sem fichinha (desligado)</button>' +
    '<label class=check><input id="modelo-local" type="checkbox"> Modelo local ligado</label>' +
    '<button id="modelo-local-prova" type=button>Prova local (sem baixar)</button>' +
    '<select id="modelo-local-escolhido" aria-label="Modelo local">' +
    MODELOS_LOCAIS.filter(m => m.id === MODELO_PRINCIPAL_ID)
      .map(m => `<option value="${m.id}" selected>${m.nome} — ~${m.downloadMB} MB</option>`).join('') +
    '</select><button id="modelo-local-baixar" type=button>🆓 Qwen3 0.6B GGUF leve — baixar e usar neste aparelho (~378 MB)</button>' +
    '<details><summary>Mais opções: Qwen 0.8B avançado, Smol e Qwen 2B avançado</summary>' +
    '<select id="modelo-local-avancado" aria-label="Modelo local avancado (Smol reserva)">' +
    MODELOS_LOCAIS.filter(m => m.id === 'qwen3.5-0.8b-gguf' || m.id === 'qwen2.5-0.5b-gguf' || m.id === 'qwen3.5-2b' || m.id === 'smollm2-135m-instruct' || m.id === 'smollm2-360m')
      .map(m => `<option value="${m.id}">${m.nome} leve — ~${m.downloadMB} MB</option>`).join('') +
    '</select><button id="modelo-local-baixar-avancado" type=button>🆓 Qwen3.5 0.8B GGUF avançado — baixar e usar neste aparelho (~533 MB)</button></details>' +
    '<progress id="modelo-local-progresso" max="100" value="0" hidden></progress>' +
    '<p class=nota id="modelo-local-estado" aria-live="polite"></p>' +
    '<details><summary>Modelos disponíveis (tamanho e estado)</summary><ul id="modelo-local-lista">' +
    listaModelosDisponiveis().map(l => '<li>' + l + '</li>').join('') + '</ul></details><p class=nota>Foco japonês-português e japonês-inglês; outras línguas continuam. Desligado por padrão: nada baixa sem confirmar tamanho, só carrega no toque. Depois traduz offline, sem chave/fichinha; qualidade abaixo de IA grande, confira nomes/números/glossário. Um modelo por vez; aparelho fraco pode esquentar ou fechar a aba (moto g15 sem prova).</p>' +
    '<button id="modelo-local-benchmark" type=button>Medir motor local (benchmark manual)</button>' +
    '<button id="modelo-local-benchmark-qwen" type=button>Medir Qwen CPU x GPU (modelo escolhido acima)</button>' +
    '<button id="modelo-local-benchmark-parar" class=mini type=button hidden>Parar benchmark</button>' +
    '<details id="modelo-local-benchmark-detalhes" hidden><summary>Resultado do benchmark (JSON)</summary><pre id="modelo-local-benchmark-json" style="white-space:pre-wrap"></pre></details>' +
    '<button id="modelo-local-apagar" class=mini type=button>Apagar cache do modelo local</button>';
  const box = ui.querySelector('#modelo-local');
  const btn = ui.querySelector('#modelo-local-botao');
  const paint = () => {
    btn.setAttribute('aria-pressed', box.checked ? 'true' : 'false');
    btn.textContent = box.checked
      ? '🆓 Modelo local primeiro — sem fichinha (ligado)'
      : '🆓 Usar modelo local primeiro — sem fichinha (desligado)';
  };
  btn.addEventListener('click', () => {
    box.checked = !box.checked;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    paint();
  });
  box.addEventListener('change', paint);
  const sel = ui.querySelector('#modelo-local-escolhido');
  const est = ui.querySelector('#modelo-local-estado');
  const btnBaixar = ui.querySelector('#modelo-local-baixar');
  const paintEstado = () => { const m = modeloLocalPorId(sel?.value);
    if (btnBaixar) btnBaixar.textContent = rotuloBotaoBaixarModelo(sel?.value);
    // Nao afirmar "0 bytes" sem medir cache (medir baixa o motor).
    if (est && m) est.textContent = m.nome + ' (~' + m.downloadMB +
      ' MB): toque o botao acima e confirme o tamanho — um modelo por vez (um ou outro); se ja baixou neste aparelho, usa o guardado sem baixar de novo; progresso/pronto/erro e quem trabalhou aparecem aqui.'; };
  sel?.addEventListener('change', paintEstado);
  paintEstado();
  paint();
  ui.querySelector('#modelo-local-prova')?.addEventListener('click', async e => {
    // #163: 4 toques sem resposta visivel. Feedback imediato,
    // botao travado durante a prova e teto nomeado de 5s.
    const btnP = e.currentTarget;
    if (btnP.disabled) return;
    btnP.disabled = true; const rotuloP = btnP.textContent;
    btnP.textContent = 'Provando neste aparelho…';
    if (est) est.textContent = 'Provando suporte local (sem baixar nada)…';
    try {
    const gpu = await Promise.race([
      detectarWebGPU().catch(() => ({ ok: false })),
      new Promise(r => setTimeout(() => r({ ok: false, motivo: 'prova-webgpu-timeout-5s' }), 5000)),
    ]);
    let livre = null;
    try { const e = await navigator.storage?.estimate?.();
      if (e?.quota) livre = Math.round((e.quota - (e.usage || 0)) / 1048576);
    } catch {}
    const plano = provaLocalPlan({ deviceMemoryGB: navigator.deviceMemory || null,
      webgpuOk: !!gpu.webgpu, shaderF16: !!gpu.shaderF16,
      workerOk: typeof Worker === 'function',
      opfsOk: !!navigator.storage?.getDirectory, espacoLivreMB: livre });
    if (est) est.textContent = plano.texto + ' Suporte: memoria ' +
      (plano.suporte.deviceMemoryGB || 'nao-medida') + 'GB, WebGPU ' +
      plano.suporte.webgpuOk + ', shader-f16 ' + plano.suporte.shaderF16 +
      ', Worker ' + plano.suporte.workerOk + ', OPFS ' + plano.suporte.opfsOk +
      ', livre ' + (livre ?? 'nao-medido') + 'MB. Nada baixou.' +
      (gpu.motivo ? ' WebGPU: ' + gpu.motivo + ' (reserva CPU/WASM continua valendo).' : '');
    } finally { btnP.disabled = motoresTravadosUi(); btnP.textContent = rotuloP; }
  });
  // Baixar e usar de verdade: progresso, prova curta e quem
  // trabalhou, ou erro nomeado — sem chave, sem silencio.
  const baixarEscolhido = async (btnB, selUsado) => {
    const m = modeloLocalPorId(selUsado?.value);
    if (motoresTravadosUi()) { btnB.disabled = true;
      if (est) est.textContent = m.nome + ': baixar Qwen durante a traducao nao comeca — um motor residente por vez, guardado intacto. Espere terminar ou aperte Parar; quem trabalhou: ninguem novo.';
      return; }
    const barra = ui.querySelector('#modelo-local-progresso');
    btnB.disabled = true; if (barra) { barra.hidden = false; barra.value = 0; }
    try {
      const r = await baixarEProvarModeloEscolhido({ modeloId: m.id,
        onEstado: t => { if (est) est.textContent = t; },
        onProgress: p => {
          const bruto = Number(p?.percentual ?? p?.pct ?? p?.progresso);
          const pct = Number.isFinite(bruto)
            ? (bruto <= 1 ? Math.round(bruto * 100) : bruto) : NaN;
          if (barra && Number.isFinite(pct)) barra.value = pct;
          if (est) est.textContent = estadoDownloadModelo(m.nome,
            { estado: 'baixando',
              baixados: Number(p?.baixados) || 0,
              total: Number(p?.total) || m.downloadMB * 1048576 }).texto +
            (p?.texto ? ' ' + p.texto : '');
        } });
      if (r.estado === 'cancelado') { paintEstado(); return; }
      // Travou/sem GPU nao e pronto: nao marca motor ligado nem
      // barra 100; fallback cpu-reserva fica visivel em Mais opcoes.
      if (r.estado !== 'pronto') {
        if (barra) barra.value = 0;
        box.checked = false; paint();
        const det = ui.querySelector('details');
        if (det) det.open = true;
        return;
      }
      if (barra) barra.value = 100;
      if (sel && [...sel.options].some(o => o.value === m.id)) { sel.value = m.id;
        sel.dispatchEvent(new Event('change', { bubbles: true })); }
      const nota = notaModeloAvancado(m.id, sel?.value || MODELO_PRINCIPAL_ID);
      if (nota && est) est.textContent += ' ' + nota;
      box.checked = true;
      box.dispatchEvent(new Event('change', { bubbles: true })); paint();
    } catch (err) {
      if (est) est.textContent = estadoDownloadModelo(m.nome,
        { estado: 'erro', erro: err?.message || err }).texto +
        ' Nao funcionou? Clique aqui no ticket — quem trabalhou nao foi o Smol.';
    } finally { btnB.disabled = motoresTravadosUi(); }
  };
  ui.querySelector('#modelo-local-baixar')?.addEventListener('click',
    e => baixarEscolhido(e.currentTarget, sel));
  const selAvancado = ui.querySelector('#modelo-local-avancado');
  const btnAvancado = ui.querySelector('#modelo-local-baixar-avancado');
  selAvancado?.addEventListener('change', async () => {
    const id = selAvancado.value; if (!btnAvancado) return;
    btnAvancado.textContent = rotuloBotaoBaixarModelo(id); btnAvancado.disabled = motoresTravadosUi();
    if (est) est.textContent = notaModeloAvancado(id, sel?.value || MODELO_PRINCIPAL_ID, globalThis.navigator?.deviceMemory);
    const trava = await travaSemGpu(id);
    if (!trava || selAvancado.value !== id) return;
    btnAvancado.disabled = true; if (est) est.textContent = trava;
  });
  if (selAvancado && btnAvancado) btnAvancado.textContent = rotuloBotaoBaixarModelo(selAvancado.value);
  btnAvancado?.addEventListener('click',
    e => baixarEscolhido(e.currentTarget, selAvancado));
  // Benchmark manual (v484): so no clique, confirmacao separada
  // por motor, Parar visivel. Nunca roda na abertura da pagina.
  let benchmarkCtrl = null;
  ui.querySelector('#modelo-local-benchmark-parar')?.addEventListener('click', () => {
    benchmarkCtrl?.abort();
    if (est) est.textContent = 'Parando benchmark — cancelando o motor e descarregando, guardado intacto.';
  });
  ui.querySelector('#modelo-local-benchmark-qwen')?.addEventListener('click', async e => {
    const btnQ = e.currentTarget;
    if (btnQ.disabled) return;
    const pinosQ = QWEN_GGUF_PINOS[sel?.value];
    const confirmadoQ = pinosQ ? confirm('Medir ' + pinosQ.nome + ' CPU x GPU neste aparelho?\n\n' +
      'Modelo escolhido na tela: ' + pinosQ.nome + ' (~' + pinosQ.downloadMB + ' MB se ainda nao baixou). ' +
      'Um motor residente por vez, mesmo prompt, descarrega entre CPU e GPU. Pode esquentar. ' +
      'Temperatura e utilizacao fisica da GPU saem null sem instrumento; decisao manter/trocar ' +
      'so com qualidade e bateria de 15 baloes medidas.') : false;
    const gateQ = gateBenchmarkQwenG15({ modeloId: sel?.value, confirmado: confirmadoQ });
    if (!gateQ.ok) {
      if (est) est.textContent = 'Benchmark Qwen nao rodou: ' + gateQ.motivo + ' — nada baixou, nenhum motor rodou.';
      return;
    }
    btnQ.disabled = true;
    try {
      const rQ = await medirGanhoGpuQwenGguf({ modeloId: gateQ.modeloId,
        onEstado: t => { if (est) est.textContent = t; } });
      if (est) est.textContent = 'Benchmark Qwen ' + gateQ.modeloId + ': status=' + rQ.status +
        ' ganhoPct=' + (rQ.ganhoPct ?? 'null') + ' decisaoMotor=' + rQ.decisaoMotor.decisao +
        ' motivo=' + rQ.decisaoMotor.motivo + ' temperatura=null gpuHardwareUtilPct=null';
    } catch (err) {
      if (est) est.textContent = 'Benchmark Qwen nao terminou: ' +
        String(err?.message || err).slice(0, 200) + ' — guardado intacto.';
    } finally { btnQ.disabled = false; }
  });
  ui.querySelector('#modelo-local-benchmark')?.addEventListener('click', async e => {
    const btnBench = e.currentTarget;
    const btnParar = ui.querySelector('#modelo-local-benchmark-parar');
    if (btnBench.disabled) return;
    const confirmaSmol = confirm('Medir o SmolLM2 135M neste aparelho com 24 frases japonesas sinteticas?\n\n' +
      'Download se ainda nao baixou: cerca de 198 MB via WebGPU, ou cerca de 137 MB na reserva CPU/WASM. ' +
      'Memoria estimada ao rodar: cerca de 360 MB. Um motor residente por vez: os motores atuais sao descarregados antes, ' +
      'e cada motor e descarregado antes do proximo subir. Pode esquentar; Parar continua valendo. Nada do guardado/chaves/cache e limpo.');
    if (!confirmaSmol) {
      if (est) est.textContent = 'Benchmark cancelado — nada baixou, nenhum motor rodou.';
      return;
    }
    const confirmadoHy = confirm('Incluir tambem o Tencent Hy-MT3 na medicao, depois do Smol?\n\n' +
      'Hy-MT3: download de 1348432160 bytes (1,348 GB), memoria estimada ao rodar de 2338 MB. ' +
      'O benchmark nao baixa o Hy: ele so roda se ja estiver em cache neste aparelho; sem cache, o resultado sai nomeado nao-executado. ' +
      'OK = incluir se ja estiver em cache. Cancelar = medir so o Smol.');
    benchmarkCtrl = new AbortController();
    btnBench.disabled = true;
    if (btnParar) btnParar.hidden = false;
    if (est) est.textContent = 'Benchmark manual comecando: Smol135 primeiro, um motor por vez, Parar visivel.';
    try {
      const relatorio = await rodarBenchmarkLocalManual({
        confirmadoHy, signal: benchmarkCtrl.signal,
        onProgress: (p) => { if (est && p.texto) est.textContent = p.texto;
          else if (est && p.fase === 'medir')
            est.textContent = 'Benchmark ' + p.motorId + ': frase ' + p.item + ' de ' + p.total + ' — Parar visivel.'; } });
      if (est) est.textContent = relatorio.texto;
      const det = ui.querySelector('#modelo-local-benchmark-detalhes');
      const pre = ui.querySelector('#modelo-local-benchmark-json');
      if (det && pre) { det.hidden = false;
        pre.textContent = JSON.stringify(relatorio, null, 2); }
    } catch (err) {
      if (est) est.textContent = 'Benchmark nao terminou: ' +
        String(err?.message || err).slice(0, 200) +
        ' — guardado/chaves/cache intactos, nada limpo.';
    } finally {
      benchmarkCtrl = null; btnBench.disabled = false;
      if (btnParar) btnParar.hidden = true;
    }
  });

}

// Um cliente só na página: traduzir e apagar cache falam com o
// MESMO worker/modelo carregado (auditoria: apagar criava cliente
// novo e baixava o motor de 6,8 MB só pra apagar).
let clienteCompartilhado = null;
export function clienteModeloLocalCompartilhado() {
  if (!clienteCompartilhado) clienteCompartilhado = criarClienteModeloLocal();
  return clienteCompartilhado;
}
// LIC-306 (Google 15, trilha D): Tradutor e Sala dividem a mesma
// origem e a mesma cota. Baixar modelo sem pre-voo pode despejar
// o guardado dos dois. Espaco medido insuficiente barra ANTES de
// baixar; sem medicao, nao inventa numero (ok=null) e avisa.
export async function espacoModeloLocal(modelo, nav = globalThis.navigator) {
  const neededBytes = Math.round((modelo?.downloadMB || 0) * 1024 * 1024);
  try {
    const est = await nav?.storage?.estimate?.();
    if (!est || typeof est.quota !== 'number')
      return { ok: null, freeBytes: null, neededBytes, persisted: null };
    const freeBytes = Math.max(0, est.quota - (est.usage || 0));
    const persisted = (await nav?.storage?.persisted?.()
      .catch(() => null)) ?? null;
    // LIC-307 (Google 16): cota >=95% barra download pesado
    // mesmo se o livre nominal couber: origem compartilhada
    // despeja Tradutor+Sala juntos sob pressao.
    const usageRatio = est.quota ? (est.usage || 0) / est.quota : null;
    if (usageRatio != null && usageRatio >= 0.95)
      return { ok: false, freeBytes, neededBytes, persisted,
        usageRatio, motivo: 'cota-quase-cheia' };
    return { ok: freeBytes >= neededBytes, freeBytes, neededBytes,
      persisted, usageRatio,
      motivo: freeBytes >= neededBytes ? 'folga' : 'sem-espaco' };
  } catch { return { ok: null, freeBytes: null, neededBytes,
    persisted: null }; }
}
// v426: modelos locais nao funcionavam no G15. Local leve
// primeiro: SmolLM2 135M (~198 MB) em aparelho <=4 GB; sem
// WebGPU/shader-f16 erro nomeado, nunca silencio nem crash.
export function planoLocalLeveG15({ deviceMemory = null, webgpuOk = null } = {}) {
  const mem = Number(deviceMemory) || null;
  const modelo = modeloLocalPorId('qwen3-0.6b-gguf');
  return { modeloId: modelo.id, nome: modelo.nome, downloadMB: modelo.downloadMB,
    estado: 'leve-primeiro-wllama-cpu',
    texto: modelo.nome + ' leve primeiro neste aparelho (~' + modelo.downloadMB +
      ' MB, wllama CPU sem WebGPU, heap JS baixo nao prova OOM JS: falha nativa WebGPU/WASM nomeada), 0.8B avancado so apos arch qwen35 provada no wllama; log nomeia quem trabalhou.' };
}
export function escolherRotaLocalHonesta({ webgpuOk = null, deviceMemory = null } = {}) {
  const plano = planoLocalLeveG15({ deviceMemory, webgpuOk });
  return { ...plano, rota: webgpuOk ? 'qwen3-0.6b-gguf-cpu-primeiro' : 'sem-gpu-qwen3-0.6b-gguf-cpu-direto',
    fallback: 'cpu-reserva-moto-g15' };
}
export async function prepararTradutorLocal({ localModelId, localRestricted=false, localConfirmed=false, localClient=null, localClientWasm=null, language, glossary, signal, onStage=()=>{}, nav=globalThis.navigator }={}) {
  const modelo = modeloLocalPorId(localModelId);
  if (QWEN_GGUF_PINOS[modelo.id]) {
    if (localRestricted && qwenCarregado?.id !== modelo.id)
      throw new Error('Modo restrito/Missão: ' + modelo.nome + ' só já carregado nesta sessão; download bloqueado.');
    if (!localRestricted && !localConfirmed && qwenCarregado?.id !== modelo.id)
      throw new Error(modelo.nome + ' desligado até confirmar download de ~' + modelo.downloadMB + ' MB — nada baixado.');
    if (qwenCarregado?.id !== modelo.id)
      await carregarMotorQwenGguf(modelo.id, {
        onEstado: t => onStage(modelo.nome + ' wllama', 20, t),
        onProgress: p => onStage(modelo.nome + ' baixando OPFS', 20,
          'bytes reais ' + (p.baixados || 0)) });
    const destino = /english|ingl/i.test(String(language || ''))
      ? 'English' : 'Brazilian Portuguese';
    return text => traduzirQwenGguf(text, { modeloId: modelo.id,
      origem: 'Japanese', destino,
      glossario: (glossary || []).map(g => g.original + ' = ' + g.translation).join('; ') });
  }
  if (modelo.id === 'hy-mt3-1.8b-q4') {
    if (localRestricted && !motorHyMt3)
      throw new Error('Modo restrito/Missão: Hy-MT3 só já carregado nesta sessão; download bloqueado.');
    if (!localRestricted && !localConfirmed && !motorHyMt3)
      throw new Error('Hy-MT3 desligado até confirmar download de 1348432160 bytes — nada baixado.');
    if (!motorHyMt3) await carregarMotorHyMt3Wllama({
      pinta: t => onStage('Tencent Hy-MT3 wllama', 20, t) });
    return text => traduzirHyMt3(text, { lingua: language, glossario: glossary });
  }
  const cliente = localClient || clienteModeloLocalCompartilhado();
  const clienteWasm = localClientWasm || clienteSmolWasmCompartilhado();
  const jaCarregado = cliente.modeloCarregado?.id === modelo.id ||
    (modelo.id === 'smollm2-135m-instruct' &&
     clienteWasm.modeloCarregado?.id === modelo.id);
  const traduzirCom = (c, backend) => text =>
    traduzirComModeloLocal(c, text, { language, glossary, signal,
      onProgress: p => onStage('Modelo local ' + backend + ': traduzindo neste aparelho', 20,
        'parte ' + (p.parte || 1) + ' de ' + (p.totalPartes || 1) + ' · ' +
        (p.fase === 'prefill' || p.fase === 'preparando' ? 'preparando (prefill)' : 'gerando') +
        (Number.isFinite(p.decorridoMs) ? ' · ' + Math.round(p.decorridoMs / 1000) + 's' : '')) });
  if (modelo.id === 'smollm2-135m-instruct' &&
      clienteWasm.modeloCarregado?.id === modelo.id)
    return traduzirCom(clienteWasm, 'CPU/WASM');
  if (localRestricted && !jaCarregado)
    throw new Error('Modo restrito/Missão: modelo local só já carregado nesta sessão; download bloqueado e nada saiu do aparelho.');
  if (!localRestricted && !localConfirmed && !jaCarregado)
    throw new Error('Modelo local desligado até confirmar o download de ~' + modelo.downloadMB + ' MB — nada baixado.');
  if (cliente.modeloCarregado?.id !== modelo.id) {
    const temCache = typeof cliente.temCache === 'function'
      ? await cliente.temCache(modelo).catch(() => false) : false;
    if (!temCache) {
      const espaco = await espacoModeloLocal(modelo, nav);
      if (espaco.ok === false)
        throw new Error('Espaço insuficiente para o modelo local (~'
          + modelo.downloadMB + ' MB) neste aparelho — nada foi '
          + 'baixado e o pronto segue guardado. Apague cache de '
          + 'modelo que não usa ou baixe a Cópia de progresso antes.');
      if (espaco.ok === null)
        onStage('Modelo local: espaço não medido', 10,
          'o navegador não informou a cota; download segue só com a sua confirmação');
      else if (espaco.persisted === false)
        onStage('Modelo local: armazenamento não persistente', 10,
          'o navegador pode despejar cache sob pressão; a Cópia de progresso protege o pronto');
    }
  }
  const gpu = await detectarWebGPU();
  if (!gpu.ok) {
    if (modelo.id !== 'smollm2-135m-instruct') throw new Error(gpu.motivo + ' — fallback nomeado: Smol CPU/WASM leve em Mais opcoes; baixados 0, nada baixou a toa');
    onStage('Modelo local: reserva CPU/WASM', 15,
      (gpu.motivo || 'sem WebGPU') + ' — Smol CPU/WASM leve entra, mais lento, sem nuvem.');
    await clienteWasm.carregar(modelo, { signal,
      onProgress: p => onStage('Modelo local CPU/WASM: baixando/carregando', 20,
        p.texto || 'carregando neste aparelho…') });
    return traduzirCom(clienteWasm, 'CPU/WASM');
  }
  // Q6: cache despejado não mente "pronto" — avisa baixando de novo.
  if (cliente.modeloCarregado?.id !== modelo.id && typeof cliente.temCache === 'function') {
    const temCache = await cliente.temCache(modelo).catch(() => false);
    if (!temCache) onStage('Modelo local: baixando de novo', 10,
      '~' + modelo.downloadMB + ' MB — não achei cache neste aparelho; se o navegador despejou, baixa de novo');
    else onStage('Modelo local: usando cache', 10, 'modelo já baixado neste aparelho');
  }
  try {
    await cliente.carregar(modelo, { signal, onProgress: p => onStage('Modelo local: baixando/carregando', 20, p.texto || 'carregando neste aparelho…') });
  } catch (err) {
    if (modelo.id !== 'smollm2-135m-instruct' || !erroEhPerdaWebGPU(err)) throw err;
    onStage('Modelo local: WebGPU perdeu o aparelho', 15,
      String(err?.message || err).slice(0, 180) +
      ' — trocando para Smol CPU/WASM leve, mais lento, sem nuvem.');
    await clienteWasm.carregar(modelo, { signal,
      onProgress: p => onStage('Modelo local CPU/WASM: baixando/carregando', 20,
        p.texto || 'carregando neste aparelho…') });
    return traduzirCom(clienteWasm, 'CPU/WASM');
  }
  return traduzirCom(cliente, 'WebGPU');
}
export function ligarApagarCacheLocal({ $, say, confirmFn = confirm, cliente = null } = {}) {
  const c = cliente || clienteModeloLocalCompartilhado();
  $('modelo-local-apagar')?.addEventListener('click', async () => {
    const id = $('modelo-local-escolhido')?.value || 'smollm2-360m';
    if (!confirmFn('Apagar o cache deste modelo local neste aparelho? Pra usar de novo, baixa outra vez.')) return;
    try { await c.apagarCache(id); say('Cache do modelo local apagado neste aparelho.'); }
    catch (e) { say('Não apaguei o cache: ' + (e?.message || e)); }
  });
}

// Parcial8: logs acusavam gemini, modelo local nao acusado.
// Auditoria nomeia quem trabalhou de verdade pelas partes.
export function registroQuemTrabalhouAudit({ provider = '', model = '',
  localOn = false, localModelId = '', parts = [], keyStats = [],
  localManga = null } = {}) {
  const locais = parts.filter(p => p?.origin === 'local-llm');
  // Campo v1.2.32: manga local nao vira part origin=local-llm;
  // aceitos do manga contam como trabalho local de verdade.
  const mangaAceitos = Math.max(0, Number(localManga?.aceitos) || 0);
  const mangaChamadas = Math.max(0, Number(localManga?.chamadas) || 0);
  const quem = [];
  if (provider) quem.push(provider + (model ? '/' + model : '') + ' trabalhou');
  for (const k of keyStats) if (k?.provider && !quem.some(q => q.startsWith(k.provider)))
    quem.push(k.provider + (k.model ? '/' + k.model : '') + ' trabalhou');
  if (locais.length || mangaAceitos) quem.push('local-llm/' +
    (locais[0]?.translationModel || localManga?.ultimoMotor || localModelId) +
    ' trabalhou em ' + (locais.length + mangaAceitos) + ' parte(s)/balao(oes)');
  else if (mangaChamadas) quem.push((localManga?.ultimoMotor || localModelId) +
    ' tentou ' + mangaChamadas + ' balao(oes), nenhum aceito (fallback visao)');
  // Parcial13: escolhido nao e usado. Sem parte local, o log nomeia
  // o escolhido como nao usado, sem fingir que ele trabalhou.
  else if (localOn && localModelId)
    quem.push(localModelId + ' escolhido, nao usado');
  return { quemTrabalhou: quem,
    modeloLocal: { ligado: !!localOn, escolhido: localModelId || null,
      usadoDeVerdade: locais.length + mangaAceitos > 0,
      partesLocais: locais.length + mangaAceitos,
      estado: locais.length + mangaAceitos ? 'usado'
        : (localOn && localModelId ? 'escolhido-nao-usado' : 'desligado') } };
}

// Pinos Madame v422 (LIDO API HF/npm): wllama MIT Xuan Son
// NGUYEN, Hy-MT3 revision/hash/bytes exatos, n_ctx 8192 (README
// oficial; GGUF declara 262144, maior nao se promete no G15),
// template hunyuan-dense via createChatCompletion do GGUF;
// suporte da arch no wllama 4.1.0 NAO PROVADO ate carregar.
export const HY_MT3_PINOS = Object.freeze({
  repo: 'tencent/Hy-MT3-1.8B-GGUF',
  arquivo: 'Hy-MT3-1.8B-Q4_K_M.gguf',
  revision: '02969629feae5b30a9c084179517a5de188f8862',
  q4Bytes: 1348432160,
  q4Sha256: 'bae6e591103654ff43ef0de7d1492f6e6df1f955505f6bb2cc52e86fc399a942',
  q8Bytes: 1908528448,
  q8Sha256: '03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8',
  wllamaVersao: '4.1.0', wllamaLicenca: 'MIT',
  wllamaIntegrity: 'sha512-xth8DsL5/pxqZXf48TiY7Y+kRz/mmpxe8DMwuxeid8Mbzj5NoymuLVk4NpAlHxg2R8eD3bcFJv/IIVqGlF8HxQ==',
  nCtx: 8192, template: 'prompt manual estilo Tencent via createCompletion (sem template chat embutido; model card NAO LIDO nesta rodada)',
  url: 'https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/' +
    '02969629feae5b30a9c084179517a5de188f8862/Hy-MT3-1.8B-Q4_K_M.gguf' });
export function planoHyMt3Wllama({ baixados = 0, total = HY_MT3_PINOS.q4Bytes,
  decorridoMs = 0, crossOriginIsolated = false } = {}) {
  const pct = total > 0 ? Math.min(100, Math.floor(baixados / total * 100)) : 0;
  const barra = '█'.repeat(Math.round(pct / 5)) + '░'.repeat(20 - Math.round(pct / 5));
  const seg = Math.floor(decorridoMs / 1000);
  const timer = Math.floor(seg / 60) + 'min' + String(seg % 60).padStart(2, '0') + 's';
  return { motor: 'wllama', licenca: 'MIT', modelo: 'Hy-MT3-1.8B-Q4',
    pinos: HY_MT3_PINOS, nCtx: HY_MT3_PINOS.nCtx, template: HY_MT3_PINOS.template,
    totalBytes: total, baixados, percentil: pct, barra, timer,
    cache: 'OPFS', conferir: 'bytes exatos + SHA-256 pinado antes de rodar',
    threads: crossOriginIsolated ? 'multi-thread COOP/COEP' : 'single-thread honesto (Pages sem COOP/COEP, passo 2)',
    estado: baixados >= total && total > 0 ? 'pronto-conferir-hash' : 'baixando-ou-nao-baixado',
    texto: 'Tencent Hy-MT3 via wllama ' + barra + ' ' + pct + '% · timer ' + timer +
      ' · ' + baixados + ' de ' + total + ' bytes' };
}
// Download REAL por escolha da pessoa: stream da revision pinada,
// timer/percentual/barra a cada pedaco, grava OPFS quando houver,
// bytes finais conferidos contra o pino. Sem livro/chave no pedido.
// Hash SHA-256 pinado acima; conferir antes de executar o motor.
export async function baixarHyMt3Real({ pinta = () => {}, fetchImpl = globalThis.fetch,
  totalEsperado = HY_MT3_PINOS.q4Bytes, shaEsperado = HY_MT3_PINOS.q4Sha256, agora = () => Date.now() } = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('navegador sem fetch para baixar Hy-MT3');
  const inicio = agora();
  const resp = await fetchImpl(HY_MT3_PINOS.url);
  if (!resp?.ok || !resp.body?.getReader)
    throw new Error('download Hy-MT3 falhou: HTTP ' + (resp?.status || 'sem-resposta'));
  let writable = null, fileHandle = null;
  try {
    const root = await globalThis.navigator?.storage?.getDirectory?.();
    fileHandle = await root?.getFileHandle?.('hy-mt3-1.8b-q4_k_m.gguf.part', { create: true });
    writable = await fileHandle?.createWritable?.();
  } catch { writable = null; }
  const reader = resp.body.getReader(); let baixados = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    baixados += value?.byteLength || 0;
    if (writable && value) await writable.write(value);
    pinta(planoHyMt3Wllama({ baixados, total: totalEsperado,
      decorridoMs: agora() - inicio }).texto, 'baixando');
  }
  if (writable) await writable.close();
  if (baixados !== totalEsperado)
    throw new Error('download Hy-MT3 bytes divergem: ' + baixados + ' de ' + totalEsperado);
  let hashVerificado = false;
  if (fileHandle?.getFile) {
    const arquivo = await fileHandle.getFile();
    // v453: passada unica — SHA pinado inteiro em fluxo (1,35 GB
    // inteiro na memoria derrubava a aba) + manifesto de pedacos
    // nativo, progresso visivel com freio. Manifesto gravado ao
    // lado: proxima vez confere todos os bytes com SHA nativo
    // rapido, sem pular cego (correcao do Gustavo 21/12 20:48).
    let ultimoPinta = 0; const inicioHash = agora();
    const { hash, manifesto } = await conferirPinadoEMontarManifesto(arquivo, {
      onProgresso: lidos => {
        const t = agora();
        if (t - ultimoPinta < 250 && lidos < arquivo.size) return;
        ultimoPinta = t;
        pinta(textoProgressoHash({ lidos, total: arquivo.size,
          decorridoMs: t - inicioHash, fase: 'conferindo-hash' }),
          'conferindo-hash');
      } });
    if (hash !== shaEsperado)
      throw new Error('SHA-256 Hy-MT3 divergiu do pino — arquivo OPFS não executa');
    hashVerificado = true;
    try {
      const root = await globalThis.navigator?.storage?.getDirectory?.();
      const mh = await root?.getFileHandle?.(
        'hy-mt3-1.8b-q4_k_m.gguf.conferido.json', { create: true });
      const w = await mh?.createWritable?.();
      if (w) {
        await w.write(JSON.stringify(marcadorHyConferido(arquivo,
          HY_MT3_PINOS, undefined, manifesto)));
        await w.close();
      }
    } catch {}
  }
  const fim = planoHyMt3Wllama({ baixados, total: totalEsperado, decorridoMs: agora() - inicio });
  pinta(fim.texto + (hashVerificado ? ' · SHA-256 conferido' : ' · pronto-conferir-hash'),
    hashVerificado ? 'pronto-hash-conferido' : 'pronto-conferir-hash');
  return { baixados, hashVerificado,
    estado: hashVerificado ? 'pronto-hash-conferido' : 'pronto-conferir-hash',
    pinos: HY_MT3_PINOS };
}

// Motor REAL wllama 4.1.0 (MIT): import pinado jsDelivr so no
// toque/confirmacao, download pinado bytes/SHA no Worker com
// progressCallback -> timer/percentual/barra no botao, OPFS do
// wllama retoma, n_ctx 8192, scheduler threads: multi so com
// crossOriginIsolated (COOP/COEP), senao 1 honesto no Pages.
// Total do progress conferido contra bytes pinados; SHA-256
// pinado registrado (hash do arquivo servido NAO MEDIDO aqui).
let motorHyMt3 = null, hyWorker = null, hySeq = 0;
const hyPendentes = new Map();
export const HY_TIMEOUT_SEM_PROGRESSO_MS = 120000;
export function pararHyMt3(motivo = 'parado pela pessoa (Parar Hy-MT3)') {
  const w = hyWorker; hyWorker = null; motorHyMt3 = null;
  try { w?.terminate?.(); } catch {}
  for (const [, pend] of hyPendentes) { clearTimeout(pend.timer); pend.reject(new Error(motivo + ' — pagina livre, guardado intacto, fallback Gemini/Smol/local-balao')); }
  hyPendentes.clear();
  return { estado: 'parado', texto: 'Tencent Hy-MT3 parado — pagina livre, guardado intacto.' };
}
function hyPedido(msg, { pinta = () => {}, timeoutMs = HY_TIMEOUT_SEM_PROGRESSO_MS, WorkerImpl = globalThis.Worker, workerUrl = null } = {}) {
  return new Promise((resolve, reject) => {
    if (!hyWorker) {
      if (typeof WorkerImpl !== 'function') { reject(new Error('navegador sem Web Worker — Hy-MT3 nao roda na pagina principal (travaria); fallback Gemini/Smol/local-balao')); return; }
      hyWorker = new WorkerImpl(workerUrl || new URL('./hy-mt3-worker.js?v=' + (new URL(import.meta.url).searchParams.get('v') || 'dev'), import.meta.url), { type: 'module' });
      hyWorker.onmessage = e => {
        const m = e.data || {}; const pend = hyPendentes.get(m.id); if (!pend) return;
        if (m.tipo === 'fase') { pend.renova(); pend.pinta(m.texto || ('Tencent Hy-MT3 ' + m.fase), m.fase); return; }
        if (m.tipo === 'progresso') { pend.renova(); pend.pinta((m.fase === 'conferindo-hash' || m.fase === 'conferindo-pedacos') ? textoProgressoHash({ lidos: m.loaded, total: HY_MT3_PINOS.q4Bytes, decorridoMs: m.decorridoMs || 0, fase: m.fase }) : planoHyMt3Wllama({ baixados: m.loaded, total: HY_MT3_PINOS.q4Bytes, decorridoMs: m.decorridoMs || 0 }).texto + ' · Worker separado, pagina livre · Parar visivel', m.fase || 'baixando'); return; }
        hyPendentes.delete(m.id); clearTimeout(pend.timer);
        if (m.tipo === 'erro') pend.reject(new Error(m.erro)); else pend.resolve(m);
      };
      hyWorker.onerror = e => pararHyMt3('Hy-MT3 worker quebrou: ' + (e?.message || 'erro sem detalhe'));
    }
    const id = ++hySeq;
    const pend = { resolve, reject, pinta, timer: null,
      renova() { clearTimeout(pend.timer); pend.timer = setTimeout(() => pararHyMt3('Hy-MT3 timeout nomeado: ' + Math.round(timeoutMs/1000) + 's sem progresso, sem retry infinito'), timeoutMs); } };
    hyPendentes.set(id, pend); pend.renova();
    hyWorker.postMessage({ ...msg, id });
  });
}
export async function carregarMotorHyMt3Wllama({ pinta = () => {}, perfil = null, agora = () => Date.now(),
  crossOriginIsolated = globalThis.crossOriginIsolated,
  hardwareConcurrency = globalThis.navigator?.hardwareConcurrency || 1, ...deps } = {}) {
  if (motorHyMt3) return motorHyMt3;
  const nThreads = crossOriginIsolated ? Math.max(1, Math.min(8, hardwareConcurrency - 1 || 1)) : 1;
  pinta('Tencent Hy-MT3 carregando em Worker separado — pagina livre, Parar visivel, timer/barra aqui.', 'carregando');
  const r = await hyPedido({ tipo: 'carregar', pinos: HY_MT3_PINOS, nThreads, perfil: perfil || barreiraMemoriaHyMt3({ deviceMemory: globalThis.navigator?.deviceMemory }) }, { pinta, ...deps });
  motorHyMt3 = { worker: true, nCtx: r.nCtx, nThreads: r.nThreads, estado: 'rodando', hashPinado: HY_MT3_PINOS.q4Sha256 };
  return motorHyMt3;
}
export async function traduzirHyMt3(texto, { lingua = 'português brasileiro', glossario = '', ...deps } = {}) {
  if (!motorHyMt3) throw new Error('Hy-MT3 ainda não carregado neste aparelho — fallback Gemini/Smol/local-balao');
  const r = await hyPedido({ tipo: 'traduzir', texto, lingua, glossario }, deps);
  return r.texto;
}
export async function traduzirParteLocalHyMt3(part, opts = {}) {
  part.translation = await traduzirHyMt3(part.source, opts);
  part.origin = 'local-llm'; part.translationEngine = 'local-llm';
  part.translationModel = 'hy-mt3-1.8b-q4';
  return part;
}

// v434 estacao: um modelo residente por vez, aba/pagina nao
// descarrega, SHA uma vez com marcador (assets/estacao.js).
export { decidirHashHy, decidirModeloResidente, orcamentoEstacaoMB, criarMutexModelo, escolherModeloEstacao, erroNomeadoUiViva } from './estacao.js';


// Inventario Qwen (roadmap licencas/hash): nome, repo, arquivo,
// bytes exatos, revisao, licenca e SHA-256 fixados (v1.2.170);
// worker confere bytes+SHA antes de executar, divergiu nao roda.
export const INVENTARIO_QWEN = Object.freeze(Object.values(QWEN_GGUF_PINOS)
  .map(m => Object.freeze({ id: m.id, nome: m.nome, repo: m.repo,
    arquivo: m.arquivo, url: m.url, licenca: m.licenca,
    bytes: m.bytes, bytesAprox: m.bytesAprox, revisao: m.revisao, sha256: m.sha256,
    shaEstado: !/^[0-9a-f]{64}$/i.test(m.sha256 || '')
      ? 'NAO_FIXADO_SEM_FONTE_OFICIAL_CONFERIDA' : 'fixado',
    runtime: 'wllama ' + m.wllamaVersao + ' ' + m.wllamaLicenca })));
export const inventarioModelosQwen = () => INVENTARIO_QWEN;
