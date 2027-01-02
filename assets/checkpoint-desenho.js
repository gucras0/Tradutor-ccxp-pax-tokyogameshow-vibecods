// SPDX-License-Identifier: AGPL-3.0-only
// Camada checkpoint de desenho extraida do manga.js (v486,
// proposta externa producao): identidade, validade e gravacao
// aguardada. Interface limpa, sem DOM, testavel com IDB fake.
// Identidade da página guardada (Sonnet SWARM-01): cache por número de
// página compartilhado entre capítulos pintava texto de outra imagem.
// A identidade mora DENTRO do valor; legado sem identidade continua
// valendo para Retomar não regastar o guardado antigo.
export const DESENHO_PIPELINE_VERSAO = 'desenho-v164-qc-fatiado-gate-checkpoint';
// engineRev por etapa: stale em qualquer etapa recalcula a pagina
// sem apagar guardado/dados; chave de reaproveitamento inclui tudo.
export const ENGINE_REV = Object.freeze({ visao: 160, releitura: 160,
  mascara: 160, desenho: 164, qc: 164, contador: 160 });
export const JP_RECOVERY_REV = 'jp-recovery-v2';
export function cacheLeituraValido(hit=null, identity=null) {
  if (!hit || !Array.isArray(hit.bubbles)) return false;
  const saved=hit.pageIdentity;
  if (!saved || saved.jpRecoveryRev !== JP_RECOVERY_REV) return false;
  if (identity && (saved.name!==identity.name || saved.size!==identity.size ||
      saved.scope!==identity.scope)) return false;
  return true;
}
export function mangaPageCacheIdentity(page = {}, scope = '') {
  return { name: String(page?.name || ''),
    size: Number(page?.blob?.size ?? page?.size ?? 0) || 0,
    scope: String(scope || ''), jpRecoveryRev: JP_RECOVERY_REV };
}
// Ticket 167 (22/12 noite, v484): morte subita desenhando a
// pagina 4 de 15, duas vezes, visao guardada rapida. Pagina ja
// desenhada ganha checkpoint proprio: Retomar reaproveita os
// bytes e os metadados de auditoria, sem refazer visao nem
// desenho pronto. Identidade inclui traducoes/caixas/versao/
// opcoes (versao do app fora do hash desde a externa v167:
// atualizar nao invalida desenho valido; legado migra 20 patches).
// Desenho de outra traducao nunca e reaproveitado.
// Identidade = FNV-1a 32-bit, nao e SHA nem criptografico:
// serve so para cache local nao reaproveitar desenho errado;
// colisao teorica nomeada, nao e prova de integridade.
export function mangaDrawnPageIdentity(page = {}, bubbles = [], options = {}) {
  // Externa v167: appVersion no hash fazia toda atualizacao
  // invalidar desenho guardado valido (Retomar refazia tudo).
  // Quem manda e pipeline+engineRev+conteudo/opcoes; versao do
  // app e so metadado. Legado (hash com versao) migra numa
  // janela de 20 patches: verificacao exata de conteudo, sem
  // aceitar desenho de outra traducao. Fora da janela redesenha.
  const base = versao => JSON.stringify({
    page: mangaPageCacheIdentity(page, options.cacheScope),
    ...(versao === null ? {} : { versao }),
    pipeline: DESENHO_PIPELINE_VERSAO, engineRev: ENGINE_REV,
    destino: String(options.targetLanguage || ''),
    origem: String(options.sourceLanguage || ''),
    fonte: String(options.font || ''),
    colorido: !!options.colorido, diplomatico: !!options.diplomatico,
    upscale: !!options.upscale,
    bubbles: (bubbles || []).map(b => [b?.text || '', b?.translation || '',
      b?.type || '', b?.bbox || null, b?.lineBoxes || [],
      !!b?.invariant, !!b?.untranslated, b?.statusRevisao || '',
      b?.notaRevisao || '', b?.caixaAjustada || null]),
  });
  const fnv = texto => { let h = 2166136261;
    for (let i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16).padStart(8, '0'); };
  const versaoApp = String(options.appVersion || '');
  const hash = fnv(base(null));
  const candidatas = [''];
  const m = versaoApp.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (m) for (let d = 0; d <= 20 && Number(m[3]) - d >= 0; d++)
    candidatas.push(`${m[1]}.${m[2]}.${Number(m[3]) - d}`);
  else if (versaoApp) candidatas.push(versaoApp);
  const hashesLegados = [...new Set(candidatas.map(v => fnv(base(v))))]
    .filter(h => h !== hash);
  return { hash, hashComVersao: fnv(base(versaoApp)), hashesLegados,
    versaoApp, pipelineVersion: DESENHO_PIPELINE_VERSAO,
    engineRev: ENGINE_REV,
    page: mangaPageCacheIdentity(page, options.cacheScope) };
}

// Gate do checkpoint derivado do QC final medido. Sem traducao
// faltando nao basta: residuo, detector, fora-mascara ou QC nao
// executado/nao medido barram PASS e Retomar refaz a pagina.
export function avaliarGateCheckpointDesenho({ qcExecutado = false,
    untranslated = null, residuoJapones = null, qcFinalResiduo = null,
    detectorPosRemocao = null, foraMascaraAlterados = null,
    coberturaMascara = null } = {}) {
  const motivos = [];
  if (qcExecutado !== true) motivos.push('qc-nao-executado');
  if (untranslated !== 0) motivos.push('sem-traducao');
  if (residuoJapones !== 0) motivos.push('residuo-japones');
  if (qcFinalResiduo !== 0) motivos.push('qc-final-residuo');
  if (detectorPosRemocao !== 0) motivos.push('detector-pos-remocao');
  if (foraMascaraAlterados !== 0) motivos.push('fora-mascara');
  if (coberturaMascara === false) motivos.push('cobertura-mascara');
  return { gate: motivos.length ? 'FAIL' : 'PASS', motivos,
    qcExecutado: qcExecutado === true, untranslated, residuoJapones,
    qcFinalResiduo, detectorPosRemocao, foraMascaraAlterados,
    coberturaMascara };
}

export function mangaDrawnCheckpointValido(hit = null, identity = null,
    bubblesTotal = null) {
  if (!hit || hit.schema !== 2 || !identity?.hash) return false;
  if (hit.identity?.pipelineVersion !== DESENHO_PIPELINE_VERSAO) return false;
  if (hit.qc?.residuoJapones !== 0) return false;
  if (hit.qc?.redeBalaoReleitura !== 'ligada') return false;
  if (hit.qc?.japonesAvaliado !== true) return false;
  if (hit.qc?.gate !== 'PASS') return false;
  if (avaliarGateCheckpointDesenho(hit.qc).gate !== 'PASS') return false;
  for (const k of Object.keys(ENGINE_REV))
    if (hit.identity?.engineRev?.[k] !== ENGINE_REV[k]) return false;
  if (hit.identity?.hash !== identity.hash &&
      !(identity.hashesLegados || []).includes(hit.identity?.hash))
    return false; // legado fora da janela/contento diverso: redesenha
  const bytes = hit.data?.byteLength ?? hit.data?.length ?? 0;
  if (!bytes || !(hit.width > 0) || !(hit.height > 0)) return false;
  if (!Array.isArray(hit.bubbles) || !Array.isArray(hit.reportPage))
    return false;
  if (bubblesTotal != null && hit.bubbles.length !== bubblesTotal)
    return false;
  return true;
}
// Grava checkpoint e so devolve depois que o cache confirmar
// (no IDB real, idbOp resolve no tx.oncomplete, nao no put).
// Timestamp entra no valor e na auditoria; pagina 4 nomeada.
export async function mangaGravarCheckpointDesenho(cache, pagina, valor,
    { agora = () => new Date().toISOString(), timeoutMs = 15000, prazoMs = null } = {}) { if(prazoMs!=null)timeoutMs=prazoMs;
  const paginaQuatro = Number(pagina) === 4;
  if (!cache?.set) return { gravado: false, motivo: 'sem-cache',
    checkpointEm: null, paginaQuatro };
  const checkpointEm = agora();
  let t; const corrida=Promise.race([cache.set(pagina, { ...valor, gravadoEm: checkpointEm }),
    new Promise((_,rej)=>{t=setTimeout(()=>rej(new Error('prazo-esgotado: gravar checkpoint pagina '+pagina)),Math.max(1,timeoutMs)); if(timeoutMs>=1000)t?.unref?.();})]); // guarda longa: unref nao segura processo/teste; prazo curto obrigatorio fica sem unref nos outros
  corrida.catch(()=>{}); // quem nao aguarda nao gera unhandled; quem aguarda ve o erro
  try{ await corrida; }
  finally{ clearTimeout(t); }
  return { gravado: true, checkpointEm, paginaQuatro };
}
