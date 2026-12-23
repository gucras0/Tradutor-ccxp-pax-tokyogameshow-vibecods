// Completando linguica (v494): camada de exemplos e ritmo so com
// midia que passou na televisao brasileira com licenciamento no
// Brasil. Referencia cultural reconhecivel em palavras proprias,
// sem texto copiado de site nenhum e sem obra real. A sugestao
// nunca altera a traducao: completa ritmo, impressao e sensacao
// da cena e diz o que ensaiar. Sem padrao reconhecido, nenhuma
// sugestao — sem enchimento arrastado.
export const CATALOGO_MIDIA_TV_BR = Object.freeze([
  { obra: 'Chaves', exibicaoBrasil: 'SBT, TV aberta brasileira por decadas', licenciamentoBrasil: true,
    padrao: 'vizinhanca pobre, confusao de palavras e mal-entendido em cadeia',
    ritmo: 'fala curta, pausa para a risada, repeticao com variacao pequena',
    impressao: 'humor de quintal, todo mundo se conhece e se perdoa',
    sensacao: 'ternura com fome e esperteza de crianca',
    ensaio: 'ensaiar o tempo da pausa antes da resposta e a repeticao sem cansar',
    sinais: ['vizinhanca', 'vila', 'mal-entendido', 'confusao de palavras', 'neighborhood', 'misunderstanding'] },
  { obra: 'Chiquititas', exibicaoBrasil: 'SBT, versao brasileira licenciada', licenciamentoBrasil: true,
    padrao: 'criancas em grupo, amizade, musica e adulto que aprende com elas',
    ritmo: 'cena leve, cancao curta, emocao declarada sem rodeio',
    impressao: 'orfanato como familia escolhida',
    sensacao: 'esperanca infantil e choro facil',
    ensaio: 'ensaiar a fala cantada cabendo no balao sem perder a rima simples',
    sinais: ['orfanato', 'criancas cantando', 'amizade infantil', 'orphanage', 'children singing'] },
  { obra: 'Carrossel', exibicaoBrasil: 'SBT, versao brasileira licenciada', licenciamentoBrasil: true,
    padrao: 'turma de escola, professora acolhedora, conflito pequeno resolvido junto',
    ritmo: 'aula, recreio, licao de moral curta no fim',
    impressao: 'escola como lugar seguro',
    sensacao: 'carinho e pertencimento',
    ensaio: 'ensaiar nomes da turma consistentes e a licao final sem sermao longo',
    sinais: ['turma da escola', 'professora', 'recreio', 'school class', 'teacher'] },
  { obra: 'Tom & Jerry', exibicaoBrasil: 'TV aberta e paga brasileira por decadas', licenciamentoBrasil: true,
    padrao: 'perseguicao comica sem dialogo, armadilha que volta contra quem armou',
    ritmo: 'aceleracao, silencio, estrondo, pausa seca',
    impressao: 'violencia de desenho sem consequencia real',
    sensacao: 'gargalhada fisica e alivio',
    ensaio: 'ensaiar onomatopeia curta no lugar certo e silencio sem nota sobrando',
    sinais: ['perseguicao', 'armadilha', 'gato e rato', 'chase', 'trap', 'cat and mouse'] },
  { obra: 'Scooby-Doo', exibicaoBrasil: 'TV aberta e paga brasileira por decadas', licenciamentoBrasil: true,
    padrao: 'turma jovem, misterio com mascara, vilao desmascarado no fim',
    ritmo: 'susto, correria em portas, revelacao com explicacao rapida',
    impressao: 'medo de mentira que vira piada',
    sensacao: 'suspense leve e vitoria da turma',
    ensaio: 'ensaiar a revelacao cabendo numa fala so, sem entregar antes da hora',
    sinais: ['misterio', 'mascara', 'vilao desmascarado', 'mystery', 'mask', 'unmasked'] },
].map(Object.freeze));

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const NOTA = {
  pt: (e) => `Referencia TV brasileira: ${e.obra} (${e.exibicaoBrasil}). Padrao: ${e.padrao}. Ritmo: ${e.ritmo}. Impressao: ${e.impressao}. Sensacao: ${e.sensacao}. Para ensaiar: ${e.ensaio}.`,
  en: (e) => `Brazilian TV reference: ${e.obra} (${e.exibicaoBrasil}). Pattern: ${e.padrao}. Rhythm: ${e.ritmo}. Impression: ${e.impressao}. Feeling: ${e.sensacao}. To rehearse: ${e.ensaio}.`,
};

// idioma: continua no idioma escolhido. pt/en tem nota pronta;
// outro idioma recebe os campos estruturados e a nota em pt
// declarada, para a interface localizar — sem fingir traducao.
export function sugerirMidiaTvBr(texto, { idioma = 'pt' } = {}) {
  const t = norm(texto);
  if (!t.trim()) return null;
  let melhor = null, pontos = 0;
  for (const e of CATALOGO_MIDIA_TV_BR) {
    const p = e.sinais.reduce((n, s) => n + (t.includes(norm(s)) ? 1 : 0), 0);
    if (p > pontos) { pontos = p; melhor = e; }
  }
  if (!melhor) return null;
  const lang = String(idioma || 'pt').slice(0, 2).toLowerCase();
  const notaFn = NOTA[lang];
  return { ...melhor, idiomaNota: notaFn ? lang : 'pt-declarado',
    nota: (notaFn || NOTA.pt)(melhor) };
}
