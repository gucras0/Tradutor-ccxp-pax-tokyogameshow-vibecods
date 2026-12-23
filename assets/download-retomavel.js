// SPDX-License-Identifier: AGPL-3.0-only
// Plano puro de retomada de download grande (Hy OPFS): parcial
// valido pede Range; so retoma se servidor responde 206, senao
// recomeca nomeado. Bytes/SHA pinados conferem depois, sempre.
export function planoDownloadRetomavel({ parcialBytes = 0, totalBytes = 0, status = null } = {}) {
  const parcial = Math.max(0, Math.floor(Number(parcialBytes) || 0));
  const total = Math.max(0, Math.floor(Number(totalBytes) || 0));
  if (total > 0 && parcial > total)
    return { acao: 'recomecar', inicio: 0, manterExistente: false, cabecalhoRange: null };
  if (total > 0 && parcial === total)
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

// 206 so vale se Content-Range comeca exatamente no parcial e
// termina no total pinado; 206 mentiroso nao anexa byte errado.
// SHA-256 do arquivo montado confere depois, sempre, no worker.
export function validarRespostaRange({ status = null, contentRange = null,
    inicio = 0, total = 0 } = {}) {
  if (status !== 206)
    return { ok: false, motivo: 'status-nao-206' };
  const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(String(contentRange || '').trim());
  if (!m) return { ok: false, motivo: 'content-range-ausente-ou-invalido' };
  if (Number(m[1]) !== Number(inicio))
    return { ok: false, motivo: 'content-range-inicio-diverge' };
  if (total > 0 && Number(m[3]) !== Number(total))
    return { ok: false, motivo: 'content-range-total-diverge' };
  if (Number(m[2]) < Number(m[1]))
    return { ok: false, motivo: 'content-range-fim-diverge' };
  return { ok: true, motivo: 'range-conferido' };
}

// Executor testavel com servidor mock: 206 conferido retoma,
// 200/range invalido trunca e recomeca, bytes finais conferem.
// SHA-256 do montado e do chamador (worker), antes de executar.
export async function executarDownloadRetomavel({ fetchImpl, url,
    parcialBytes = 0, totalBytes = 0, etag = null, abrirEscrita, onProgresso = () => {},
    onFase = () => {} } = {}) {
  const pedido = planoDownloadRetomavel({ parcialBytes, totalBytes });
  let resp = await fetchImpl(url, pedido.cabecalhoRange
    ? { headers: { Range: pedido.cabecalhoRange,
        ...(etag ? { 'If-Range': etag } : {}) } } : undefined);
  let plano = planoDownloadRetomavel({ parcialBytes, totalBytes,
    status: resp.status });
  if (plano.acao === 'retomar') {
    const faixa = validarRespostaRange({ status: resp.status,
      contentRange: resp.headers?.get?.('content-range'),
      inicio: plano.inicio, total: totalBytes });
    if (!faixa.ok) {
      onFase({ fase: 'download-range-invalido', motivo: faixa.motivo });
      plano = { acao: 'recomecar', inicio: 0, manterExistente: false,
        cabecalhoRange: null };
    }
  }
  if (plano.acao === 'recomecar' || plano.acao === 'ja-completo') {
    onFase({ fase: 'download-recomecar', motivo: plano.acao });
    resp = await fetchImpl(url);
    plano = { acao: 'comecar', inicio: 0, manterExistente: false,
      cabecalhoRange: null };
  }
  if (!resp.ok || !resp.body?.getReader)
    throw new Error('download falhou: HTTP ' + (resp.status || 'sem-resposta'));
  if (plano.acao === 'retomar')
    onFase({ fase: 'download-retomado', inicio: plano.inicio });
  const escrita = await abrirEscrita(plano);
  const reader = resp.body.getReader();
  let baixados = plano.inicio;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    baixados += value.byteLength;
    await escrita.write(value);
    onProgresso(baixados);
  }
  await escrita.close();
  if (totalBytes > 0 && baixados !== totalBytes)
    throw new Error('download bytes divergem: ' + baixados +
      ' de ' + totalBytes + ' — nao executa');
  return { baixados, plano, etag: resp.headers?.get?.('etag') || etag || null };
}
