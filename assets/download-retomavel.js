// SPDX-License-Identifier: AGPL-3.0-only
// Plano puro de retomada de download grande (Hy OPFS): parcial
// valido pede Range; so retoma se servidor responde 206, senao
// recomeca nomeado. Bytes/SHA pinados conferem depois, sempre.
export function planoDownloadRetomavel({ parcialBytes = 0, totalBytes = 0, status = null } = {}) {
  const parcial = Math.max(0, Math.floor(Number(parcialBytes) || 0));
  const total = Math.max(0, Math.floor(Number(totalBytes) || 0));
  if (total > 0 && parcial >= total)
    return { acao: 'ja-completo', inicio: total, manterExistente: true, cabecalhoRange: null };
  if (parcial <= 0)
    return { acao: 'comecar', inicio: 0, manterExistente: false, cabecalhoRange: null };
  if (status == null)
    return { acao: 'pedir-range', inicio: parcial, manterExistente: true,
      cabecalhoRange: 'bytes=' + parcial + '-' };
  if (status === 206)
    return { acao: 'retomar', inicio: parcial, manterExistente: true,
      cabecalhoRange: 'bytes=' + parcial + '-' };
  return { acao: 'recomecar', inicio: 0, manterExistente: false, cabecalhoRange: null };
}
