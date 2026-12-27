// Integridade do arquivo local x bibliografia honesta (v493).
// Hash SHA-256 local (assets/hash.js) prova presenca/integridade
// do arquivo no cliente, sem rede. Nunca prova leitura humana:
// link externo ou sem declaracao vale NAO_LIDO; hash divergente,
// arquivo ausente ou sem manifesto vale NAO_PROVADA; LIDO so com
// declaracao LIDO e hash igual ao manifesto local. Saida enum,
// sem porcentagem nem numero inventado.
import { sha256Hex } from './hash.js?v=1.2.131';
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

// Preservacao documentos sensiveis/guerra (25/12/2026): original
// identificado por hash e nunca misturado ao derivado; traducao
// IA, OCR, redacao e revisao apontam baseSha256. Manifesto nao
// guarda nome de arquivo nem pessoa; acesso local-restrito nao e
// criptografia e nao se finge cofre.
export function manifestoPreservacao({ original = {}, derivados = [],
    redacao = 'nao-declarada', acesso = 'local-restrito', custodia = [] } = {}) {
  return Object.freeze({
    tipo: 'manifesto-preservacao', versao: 1,
    original: Object.freeze({ bytes: Number(original.bytes) || null,
      sha256: String(original.sha256 || '').toLowerCase(),
      capturadoEm: original.capturadoEm || null,
      fonte: original.fonte || null, versaoApp: original.versaoApp || null }),
    derivados: Object.freeze(derivados.map(d => Object.freeze({
      tipo: d.tipo || null, sha256: String(d.sha256 || '').toLowerCase(),
      baseSha256: String(d.baseSha256 || '').toLowerCase(),
      motor: d.motor || null, modelo: d.modelo || null,
      versao: d.versao || null, criadoEm: d.criadoEm || null }))),
    redacao, acesso, custodia: Object.freeze([...custodia]),
    relogio: 'local-nao-confiavel-declarado',
  });
}
export function validarManifestoPreservacao(m = {}) {
  const motivos = [];
  if (!hashValido(m.original?.sha256)) motivos.push('original-sem-sha256');
  if (!(Number(m.original?.bytes) > 0)) motivos.push('original-sem-bytes');
  for (const d of m.derivados || []) {
    if (!hashValido(d.sha256)) motivos.push('derivado-sem-sha256');
    if (d.baseSha256 !== m.original?.sha256) motivos.push('derivado-base-divergente');
  }
  if (m.acesso !== 'local-restrito') motivos.push('acesso-nao-restrito');
  return Object.freeze({ ok: motivos.length === 0, motivos: Object.freeze(motivos) });
}
export async function proximoEventoCustodia(prev, evento = {}) {
  const base = { acao: evento.acao || null, ator: evento.ator || null,
    em: evento.em || null, sha256: String(evento.sha256 || '').toLowerCase(),
    prevHash: prev?.hash || null };
  const hash = await sha256Hex(JSON.stringify(base));
  return Object.freeze({ ...base, hash });
}
