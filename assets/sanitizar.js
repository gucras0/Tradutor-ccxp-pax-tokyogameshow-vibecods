// Sanitizador único de segredo p/ log, ticket e relay (403).
// 64 hex só fica com rótulo público antes (commit/sha/hash): chave
// Together é 64 hex e vazava como "SHA público". Prefixos espelham
// providers.js; ABSK (Bedrock) e ya29. (Vertex) incluídos.
const PREFIXOS = 'gateway|nec|azure|vertex|watson|watsonx|cloudflare|qwen|bailian|dashscope|alibaba|kimi|moonshot|tencent|hunyuan|huawei|modelarts|oracle|oci|bedrock|docai|cotomi|gemini|claude|chatgpt|openai|openrouter|deepseek|mistral|groq|xai|nvidia|cerebras|sambanova|github|huggingface|together|custom';
export function stripSecrets(text = '', marca = '[chave removida]') {
  const hashes = [];
  return String(text || '')
    .replace(/\b(commit|sha(?:-?256|-?1)?|hash(?:\s+sha-?256)?|fingerprint)(\s*[:=]?\s*)([a-f0-9]{40,64})\b/gi,
      (m, rot, sep, h) => { hashes.push(h.toLowerCase());
        return rot + sep + '\u0001' + (hashes.length - 1) + '\u0002'; })
    .replace(new RegExp('\\b(?:' + PREFIXOS + '):[^\\s]+', 'gi'), marca)
    .replace(/\b(?:sk(?:-proj)?|AIza|AQ\.|nvapi-|gsk_|hf_|xai-|cskb-|csk-|github_pat_|ghp_|gho_|ghu_|ghs_|ghr_|ABSK|ya29\.)[\w.+/=-]{4,}/g, marca)
    .replace(/\bBearer\s+[\w.+/=-]+/gi, marca)
    .replace(/\b(?:api[_-]?key|chave|token|senha|password)\s*[:=]\s*[^\s,;]+/gi, marca)
    .replace(/\b[a-f0-9]{64}\b/gi, marca)
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, marca)
    .replace(/\u0001(\d+)\u0002/g, (_, i) => hashes[+i] || '');
}
