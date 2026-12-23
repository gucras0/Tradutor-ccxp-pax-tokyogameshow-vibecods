// Integridade do arquivo local x bibliografia honesta (v493).
// Hash SHA-256 local (assets/hash.js) prova presenca/integridade
// do arquivo no cliente, sem rede. Nunca prova leitura humana:
// link externo ou sem declaracao vale NAO_LIDO; hash divergente,
// arquivo ausente ou sem manifesto vale NAO_PROVADA; LIDO so com
// declaracao LIDO e hash igual ao manifesto local. Saida enum,
// sem porcentagem nem numero inventado.
export const NIVEL = Object.freeze({
  LIDO: 'LIDO',
  NAO_LIDO: 'NAO_LIDO',
  NAO_PROVADA: 'NAO_PROVADA',
});

const hashValido = (h) => typeof h === 'string' && /^[0-9a-f]{64}$/i.test(h);

export function classificarIntegridadeBibliografia({ declaracao = null, externo = false, hashLocal = null, hashManifesto = null } = {}) {
  if (externo || declaracao !== NIVEL.LIDO) return NIVEL.NAO_LIDO;
  if (!hashValido(hashLocal) || !hashValido(hashManifesto)) return NIVEL.NAO_PROVADA;
  return hashLocal.toLowerCase() === hashManifesto.toLowerCase()
    ? NIVEL.LIDO
    : NIVEL.NAO_PROVADA;
}
