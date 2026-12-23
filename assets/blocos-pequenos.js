// Blocos pequenos (v495): pagina sem travar com muita informacao.
// Lista grande (baloes, revista, logs) nao renderiza de uma vez:
// planeja blocos pequenos na ordem original, sem perder item e sem
// fragmentar grupo de ritmo (mesmo grupo fica no mesmo bloco, para
// nao quebrar impressao e sensacao). Renderizacao bloco a bloco com
// respiro entre blocos; idioma escolhido preservado em todo bloco,
// nunca troca sozinho. Fora do boot: so pre-cache offline.
export const LIMITE_BLOCO_PADRAO = 200;

export function planejarBlocos(itens, { limite = LIMITE_BLOCO_PADRAO, grupoDe = null } = {}) {
  if (!Number.isInteger(limite) || limite < 1)
    throw new Error('TRAVA_EXCESSO_INFORMACAO_UMA_VEZ: limite de bloco invalido');
  const lista = Array.from(itens || []);
  const blocos = [];
  let atual = [];
  for (const item of lista) {
    const grupo = grupoDe ? grupoDe(item) : null;
    const grupoAnterior = atual.length && grupoDe ? grupoDe(atual[atual.length - 1]) : null;
    const quebraGrupo = grupoDe && atual.length && grupo !== grupoAnterior;
    if (atual.length >= limite || (quebraGrupo && atual.length > limite / 2)) {
      blocos.push(atual); atual = [];
    }
    atual.push(item);
  }
  if (atual.length) blocos.push(atual);
  return blocos;
}

export async function renderizarEmBlocos(itens, { limite, grupoDe, idioma = 'pt', renderizar, respirar } = {}) {
  const blocos = planejarBlocos(itens, { limite, grupoDe });
  let total = 0;
  for (let i = 0; i < blocos.length; i++) {
    if (i > 0 && respirar) await respirar();
    await renderizar(blocos[i], { idioma, bloco: i + 1, de: blocos.length });
    total += blocos[i].length;
  }
  return { blocos: blocos.length, itens: total, idioma };
}
