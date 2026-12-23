// Candidato Qwen maior (1.2.1): Hy nao funcionou na mao de Gustavo,
// Smol nao parece bom. Qwen3.5-2B GGUF Q4_K_M ~1,40 GB, Apache-2.0
// (busca 2026-12-23). Teste autorizado por Gustavo, sem baixar no
// celular dele sozinho: so com confirmacao explicita do tamanho,
// um motor residente por vez, SHA conferido antes de executar
// (pin/SHA exatos NAO MEDIDOS ate escolher o arquivo). Gemma4 E2B
// Apache mas ~3,1-4,1 GB pesado G15; TranslateGemma4B ~2,49 GB
// Termos Gemma, nao Apache. Nada baixa sem decisao.
export const CANDIDATO_QWEN = Object.freeze({
  id: 'qwen3-0.6b-gguf', nome: 'Qwen3 0.6B GGUF Q4_K_M', licenca: 'Apache-2.0',
  downloadMB: 378, sha256: null, estado: 'principal-leve-confirmacao-tamanho',
});
export const CANDIDATO_QWEN_PESADO_AVANCADO = Object.freeze({
  id: 'qwen3.5-2b-q4-k-m', nome: 'Qwen3.5 2B Q4_K_M', licenca: 'Apache-2.0',
  downloadMB: 1400, sha256: null, estado: 'avancado-pesado-nao-padrao',
});
export function podeTestarQwen({ confirmadoTamanho = false } = {}) {
  return confirmadoTamanho === true;
}
// Um ou outro: nunca dois residentes. Qwen confirmado vence Smol
// fraco; sem confirmacao, Smol leve continua e nada baixa.
export function escolherMotorLocal({ qwenConfirmado = false } = {}) {
  return qwenConfirmado ? 'qwen3-0.6b-gguf' : 'smollm2-135m-instruct';
}
