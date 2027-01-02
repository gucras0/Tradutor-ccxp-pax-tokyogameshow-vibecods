// SPDX-License-Identifier: AGPL-3.0-only
// Botao unico KISS (Gustavo, 01/01/2027): inserir, traduzir e
// conversar com o prompt no mesmo toque. O milagre e so NLLB
// neurotraducao local; Qwen/Hy/chave continuam opcoes avancadas,
// nunca o padrao escondido. Sem rede, sem chave e sem geometria
// vinda de IA neste modulo puro.
import { detectarLatex, validarLatexSeguro } from './latex-ir.js?v=1.2.175';

const conta = (texto, re) => (String(texto || '').match(re) || []).length;
const palavras = texto => String(texto || '').toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .match(/[a-z']+/g) || [];
const STOP = {
  'inglês': ['the','and','of','to','in','is','you','that','it','with','for','on','are'],
  'espanhol': ['el','la','los','las','de','y','en','que','una','con','por','para','estan'],
  'português brasileiro': ['o','a','de','e','que','em','para','com','uma','nao','os','as'],
  'francês': ['le','la','les','de','et','en','que','une','dans','pour','avec','est'],
  'alemão': ['der','die','das','und','in','ist','von','mit','den','ein','eine','nicht'],
  'italiano': ['il','la','le','di','e','che','in','una','con','per','sono','del'],
};
export function detectarLinguaOrigem(texto = '') {
  const t = String(texto || '');
  const scripts = [
    ['japonês', conta(t, /[\u3040-\u30ff]/g), 'kana'],
    ['coreano', conta(t, /[\uac00-\ud7af]/g), 'hangul'],
    ['árabe', conta(t, /[\u0600-\u06ff]/g), 'arabico'],
    ['hebraico', conta(t, /[\u0590-\u05ff]/g), 'hebraico'],
    ['russo', conta(t, /[\u0400-\u04ff]/g), 'cirilico'],
    ['chinês', conta(t, /[\u3400-\u9fff]/g), 'han-sem-kana'],
  ].sort((a, b) => b[1] - a[1]);
  if (scripts[0][1] > 0) return Object.freeze({ lingua: scripts[0][0],
    metodo: 'escrita-' + scripts[0][2], confianca: scripts[0][0] === 'chinês' ? 0.72 : 0.98,
    evidencias: scripts[0][1] });
  const ws = palavras(t);
  const pontos = Object.entries(STOP).map(([lingua, lista]) =>
    [lingua, ws.filter(w => lista.includes(w)).length])
    .sort((a, b) => b[1] - a[1]);
  if (pontos[0]?.[1] > 0) return Object.freeze({ lingua: pontos[0][0],
    metodo: 'palavras-frequentes', confianca: Math.min(0.95,
      0.55 + pontos[0][1] / Math.max(8, ws.length)), evidencias: pontos[0][1] });
  return Object.freeze({ lingua: 'japonês', metodo: 'padrao-manga-sem-evidencia',
    confianca: 0, evidencias: 0 });
}
export function planoBotaoUnico({ arquivos = 0, prompt = '', destino = '' } = {}) {
  return Object.freeze({ botaoUnico: true, acao: 'inserir-traduzir-conversar-prompt',
    motor: 'nllb-200-local', neurotraducao: true, qwenNoMilagre: false,
    origem: 'detectar', destino: destino || 'português brasileiro',
    arquivos: Math.max(0, Number(arquivos) || 0),
    promptComoContexto: !!String(prompt || '').trim(),
    chaveOpcional: true, limparDados: false, campo: 'NAO_PROVADO' });
}
const semSegredo = texto => String(texto || '')
  .replace(/\b(?:sk|gsk|AIza|hf|ghp|xai)[-_A-Za-z0-9]{8,}\b/g, '[removido]')
  .replace(/\b(chave|token|senha|api[-_ ]?key)\s*[:=]\s*\S+/gi, '$1: [removido]')
  .slice(0, 4000);
export function contextoPromptConversa({ prompt = '', documentos = [] } = {}) {
  const fontes = (documentos || []).slice(0, 20).map((d, i) => Object.freeze({
    id: d.id || `documento-${i + 1}`, hash: d.hash || null,
    autorizado: d.autorizado !== false,
    paginas: (d.paginas || []).slice(0, 600).map((p, j) => Object.freeze({
      numero: p.numero ?? j + 1, texto: semSegredo(p.texto || p.text || '').slice(0, 2000) })),
  })).filter(d => d.autorizado);
  return Object.freeze({ autorizado: true, prompt: semSegredo(prompt), fontes,
    regra: 'contexto interpreta; geometria e pixel sao deterministicos' });
}
export function selecionarContextoDocumento(fontes = [], consulta = '', limite = 6) {
  const termos = [...new Set(palavras(consulta).filter(w => w.length > 2))];
  const achados = [];
  for (const fonte of fontes || []) for (const pagina of fonte.paginas || []) {
    const texto = String(pagina.texto || '');
    const pontos = termos.reduce((n, termo) =>
      n + (texto.toLowerCase().includes(termo) ? 1 : 0), 0);
    if (pontos) achados.push({ documentoId: fonte.id, hash: fonte.hash || null,
      pagina: pagina.numero, texto, pontos });
  }
  return achados.sort((a, b) => b.pontos - a.pontos).slice(0, limite);
}
export function planoCamadaLatex({ regionId = null, texto = '', regionBox = null } = {}) {
  const detectado = detectarLatex(texto);
  const conteudo = String(texto).replace(/^\$\$?|\$\$?$/g, '').trim();
  const valido = detectado.isLatex && validarLatexSeguro(conteudo).ok;
  return Object.freeze({ regionId, kind: valido ? 'math' : 'text',
    latex: valido ? conteudo : null, regionBox,
    geometriaDaIa: false, compositor: 'deterministico-pagePlan',
    renderer: valido ? 'latex-camada-medida' : 'texto-normal',
    metricasObrigatorias: ['width','height','baseline','ascent','descent','boundingBox'],
    gates: { compilacao: 'LATEX_COMPILE_FAILED_SE_FALHAR',
      composicao: 'LATEX_LAYOUT_FAILED_SE_FALHAR' },
    semCaber: 'needs_review', campo: 'NAO_PROVADO' });
}
