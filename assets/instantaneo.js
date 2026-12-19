// Ticket #146 (19/12/2026): cliente nunca espera no escuro.
// OCR de documento escaneado grande (287 páginas no relato) ficou
// 35s na etapa sem página pronta; a pessoa clicou "Não funcionou?".
// Aqui: texto vivo puro e testável — relógio da etapa, página X de
// N, ritmo só com amostra medida, estimativa rotulada, espera
// nomeada com Parar/Retomar/ticket. Sem número inventado, sem "?".
export function instantAckText() {
  return 'Recebi — preparando agora, neste aparelho. O pronto fica guardado; Parar responde na hora.';
}
export function ocrLiveText({ phase = '', page = 0, done = 0, total = 0,
  elapsedMs = 0, sinceProgressMs = 0 } = {}) {
  const seg = Math.max(0, Math.round(elapsedMs / 1000));
  const what = phase === 'carregando-motor' ? 'carregando o motor OCR neste aparelho'
    : phase === 'abrindo-pdf' ? 'abrindo o PDF escaneado'
    : page ? `lendo a página ${page}` : 'lendo página escaneada';
  const prog = total ? `${done} de ${total} páginas prontas` : 'páginas prontas sem-total-medido';
  let ritmo;
  if (done > 0 && elapsedMs > 0) {
    const porMin = done / (elapsedMs / 60000);
    const ritmoTxt = porMin >= 1 ? `${Math.round(porMin)} páginas/min`
      : `${porMin.toFixed(1).replace('.', ',')} páginas/min`;
    ritmo = `ritmo medido ${ritmoTxt}`;
    if (total > done) {
      const faltaMin = Math.max(1, Math.round((total - done) / porMin));
      ritmo += ` · estimativa pelo ritmo medido: faltam ~${faltaMin} min de leitura`;
    }
  } else {
    ritmo = 'ritmo sem-amostra (nenhuma página pronta ainda; estimativa não-gerada)';
  }
  const espera = sinceProgressMs >= 30000
    ? ' · espera nomeada: nenhuma página nova há ' + Math.round(sinceProgressMs / 1000) +
      's — continuo lendo; você pode tocar Parar (o pronto fica guardado), depois Retomar continua do guardado, ou abrir ticket agora em “Não funcionou? Clique aqui”'
    : '';
  return `${what} · ${prog} · ${seg}s nesta etapa · ${ritmo}${espera} — página pronta fica guardada`;
}
// Ticket instantâneo: registro local sanitizado na hora do toque.
// Só versão/etapa/contagens — nunca chave, livro ou nome. Estado
// honesto: preparado neste aparelho; envio só com confirmação da
// pessoa no GitHub. Nada de esperar horário fixo para ser ouvido.
export function ticketInstantRecord({ version = '', stage = '', done = 0,
  total = 0, at = '' } = {}) {
  const limpa = t => String(t || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 120);
  return {
    estado: 'preparado-neste-aparelho',
    version: limpa(version), stage: limpa(stage),
    done: Math.max(0, Math.round(Number(done) || 0)),
    total: Math.max(0, Math.round(Number(total) || 0)),
    at: limpa(at),
    texto: 'Relato guardado neste aparelho agora, com versão, etapa e contagens, sem chave e sem texto do livro. ' +
      'Ele só sai quando você confirmar o envio no GitHub; nada foi enviado sozinho.',
  };
}
