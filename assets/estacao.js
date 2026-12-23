// Modo Estacao Espacial v434 (Gustavo 20/12 17:01): trocar de
// pagina ou de aba nao pode recarregar a LLM ("a gente vai a
// falencia"). Um modelo residente por vez, atravessando
// paginas/aba; descarregar so no Parar, ao trocar de modelo ou
// encerrar. Nunca no fim de cada pagina (o codigo de estacao
// colado fazia isso: ideia entra adaptada, nao como esta; ID Hy
// inventado e import nu do WebLLM nao entram).
// v453 (Gustavo 21/12 20:48): hash demorando, mas correcao dele:
// rapido SEM negligenciar seguranca, nada de reutilizar cego.
// Marcador nome/bytes/data sozinho NAO pula conferencia: com
// manifesto de pedacos valido (nascido de conferencia inteira
// contra o pino), confere TODOS os pedacos com SHA nativo
// (assets/hash-rapido-seguro.js); sem manifesto, confere o
// pinado inteiro uma vez e grava marcador+manifesto.
import { manifestoValido } from './hash-rapido-seguro.js';
export function decidirHashHy({ arquivo, marcador, pinos } = {}) {
  // Eviction OPFS: marcador sobrou, arquivo sumiu = miss nomeado,
  // baixar de novo uma vez, nunca fingir cache.
  if (!arquivo && marcador) return 'eviction-miss-baixar-de-novo';
  // Arquivo alterado: marcador com SHA/revisao fora do pino
  // recusa execucao, nao reusa nem confia.
  if (marcador && (marcador.sha256 !== pinos?.q4Sha256 ||
      marcador.revision !== pinos?.revision))
    return 'recusar-arquivo-alterado';
  if (!arquivo || arquivo.size !== pinos?.q4Bytes)
    return 'baixar-ou-conferir';
  if (!marcador) return 'conferir-hash-e-gravar-marcador';
  const igual = marcador.nome === arquivo.name &&
    marcador.bytes === arquivo.size &&
    marcador.sha256 === pinos.q4Sha256 &&
    marcador.revision === pinos.revision;
  // Nome/bytes/pino iguais nao provam conteudo: so o manifesto
  // de pedacos (conferido inteiro contra o pino ao nascer)
  // autoriza a conferencia rapida — e ela le TODOS os bytes.
  // Data (lastModified) nao entra: OPFS pode mudar data sem
  // mudar conteudo, e conteudo e o que os pedacos conferem.
  if (igual && manifestoValido(marcador.manifesto, pinos))
    return 'conferir-pedacos-nativo';
  return 'conferir-hash-e-gravar-marcador';
}
export function marcadorHyConferido(arquivo, pinos,
  agora = () => new Date().toISOString(), manifesto = null) {
  const m = { nome: arquivo.name, bytes: arquivo.size,
    lastModified: arquivo.lastModified,
    sha256: pinos.q4Sha256, revision: pinos.revision,
    origem: 'opfs-marcador-conferido', gravadoEm: agora() };
  if (manifesto) m.manifesto = manifesto;
  return m;
}
export function logOrigemTempoMarcador(marcador) {
  if (!marcador) return 'origem sem-marcador tempo nao-gravado';
  return 'origem ' + (marcador.origem || 'opfs-marcador') +
    ' tempo ' + (marcador.gravadoEm || 'nao-gravado');
}
export function decidirModeloResidente({ evento, modeloAtual,
  modeloPedido } = {}) {
  if (evento === 'trocar-aba' || evento === 'trocar-pagina' ||
      evento === 'fim-de-pagina') return 'manter-residente';
  if (evento === 'parar' || evento === 'encerrar')
    return 'descarregar';
  if (evento === 'pedir-modelo' && modeloAtual &&
      modeloAtual !== modeloPedido)
    return 'descarregar-anterior-e-carregar-pedido';
  return 'manter-residente';
}
// Orcamento estacao: teto conservador 45% da RAM reportada,
// nunca mais de 1800 MB residente local (4 GB -> ~1843 -> 1800).
export function orcamentoEstacaoMB(memoriaGB = null) {
  const ram = Number(memoriaGB) > 0 ? Number(memoriaGB) : 4;
  return Math.min(1800, Math.round(ram * 1024 * 0.45));
}

// Mutex estacao: um modelo por vez, fila sequencial, erro
// nomeado nao derruba UI (pagina viva, Parar visivel).
export function criarMutexModelo() {
  let fila = Promise.resolve(); let residente = null;
  return {
    get residente() { return residente; },
    executar(modelo, fn) {
      const tarefa = fila.then(async () => {
        const anterior = residente; residente = modelo;
        try { return await fn({ anterior, modelo }); }
        finally { if (residente === modelo) residente = anterior; }
      });
      fila = tarefa.catch(() => {});
      return tarefa;
    },
  };
}
// Smol primeiro (leve), Hy so tarefa dificil + confirmacao da
// pessoa; sem confirmacao erro nomeado UI viva.
export function escolherModeloEstacao({ complexidade = 'leve',
  confirmacaoHy = false, confirmacaoQwen = false, memoriaGB = null } = {}) {
  const teto = orcamentoEstacaoMB(memoriaGB);
  if (complexidade === 'dificil') {
    if (!confirmacaoHy) return { ok: false, modelo: null,
      erro: 'hy-requer-confirmacao',
      texto: 'Hy-MT3 pesado: confirmar antes de carregar — pagina viva, nada baixado.' };
    if (1200 > teto) return { ok: false, modelo: null,
      erro: 'hy-fora-orcamento-estacao',
      texto: 'Hy-MT3 fora do orcamento da estacao — Smol primeiro, pagina viva.' };
    return { ok: true, modelo: 'hy-mt3', papel: 'dificil-confirmado' };
  }
  if (confirmacaoQwen) return { ok: true, modelo: 'qwen3-0.6b-gguf',
    papel: 'leve-primeiro-wllama-cpu', runtime: 'wllama-gguf' };
  return { ok: true,
    modelo: teto <= 900 ? 'smollm2-135m' : 'smollm2-360m',
    papel: 'leve-primeiro' };
}
export function erroNomeadoUiViva(erro) {
  return { estado: 'erro-nomeado-ui-viva',
    texto: String(erro?.message || erro || 'erro sem detalhe') +
      ' — pagina viva, guardado intacto, Parar visivel.' };
}
