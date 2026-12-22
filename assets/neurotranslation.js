// neurotranslation.js — adaptador de tradução neural (14/12/2026,
// LIC-140). Experimental e reversível: nada aqui baixa modelo,
// chama rede, gasta fichinha ou troca o caminho atual. O motor de
// verdade (ex.: NLLB local já existente em local-ia.js, opt-in
// pesado e licença CC-BY-NC declarada na tela) entra injetado por
// quem chama, atrás desta interface; sem motor injetado, erro
// nomeado. O padrão do Tradutor continua 'llm' até a pessoa
// escolher outro motor e o campo provar qualidade — suporte a uma
// língua no catálogo do modelo não prova tradução boa nela, e
// guarani segue experimental até revisão de falante.
//
// Contrato (LIC-139): unidade carrega texto + origem + destino +
// identidade da etapa. Origem e destino são explícitos nesta
// primeira versão: sem "detectar automaticamente" e sem cair calado
// para português brasileiro. QA, gate e DocumentIR continuam
// camadas separadas: este adaptador devolve rascunho com
// proveniência, nunca declara pronto, e confiança ausente é null
// (NÃO MEDIDA), nunca número inventado.

import { sha256Hex } from './hash.js?v=1.1.463';
import { loadNllb, nllbCode, NLLB_MODEL } from './local-ia.js?v=1.1.463';

export const TRANSLATION_ENGINES = ['llm', 'neural', 'hybrid'];

// LIC-141: a rota neural que já existia (NLLB local opt-in em
// local-ia.js) vira camada explícita. Este adaptador não baixa
// outro modelo: só executa o motor já escolhido pela pessoa e
// devolve proveniência. Origem é explícita — guarani em script
// latino nunca cai calado para eng_Latn, e língua desconhecida é
// erro nomeado antes de carregar o modelo (zero download).
export const NEURAL_ENGINE = 'nllb-200';
export const NEURAL_MODEL = NLLB_MODEL;

export function neuralLanguageCode(language) {
  return nllbCode(cleanField(language)) || null;
}
export function neuralLanguageSupported(language) {
  return !!neuralLanguageCode(language);
}

export async function createNeuralTranslator({
  sourceLanguage = '', targetLanguage = '', onProgress, signal,
  // LIC-265: pré-voo repassado — sem confirmação explícita e
  // checagem de disco, o motor real não baixa ~600 MB no susto.
  confirmDownload = false, checkStorage = true, nav,
  load = loadNllb,
} = {}) {
  const srcName = cleanField(sourceLanguage);
  const tgtName = cleanField(targetLanguage);
  const src = neuralLanguageCode(srcName);
  const tgt = neuralLanguageCode(tgtName);
  if (!srcName || /detectar|automát/i.test(srcName))
    throw new Error('Neurotradução: escolha a língua de origem explicitamente ' +
      '(sem detectar automaticamente nesta rota); nenhum modelo foi carregado.');
  if (!src)
    throw new Error(`Neurotradução: NLLB não conhece a língua de origem “${srcName}”; ` +
      'nada inventado, nenhum modelo foi carregado.');
  if (!tgt)
    throw new Error(`Neurotradução: NLLB não conhece a língua de destino “${tgtName}”; ` +
      'nada inventado, nenhum modelo foi carregado.');
  if (signal?.aborted) throw new Error('Neurotradução cancelada.');
  const pipe = await load({ onProgress, signal, confirmDownload, checkStorage, nav });
  return {
    engine: NEURAL_ENGINE,
    model: NEURAL_MODEL,
    sourceLanguage: srcName,
    targetLanguage: tgtName,
    async translate(text, { sourceLanguage: partSourceLanguage } = {}) {
      const partName = cleanField(partSourceLanguage);
      const partSrc = partName ? neuralLanguageCode(partName) : src;
      if (!partSrc)
        throw new Error(`Neurotradução: NLLB não conhece a língua de origem “${partName}”.`);
      if (signal?.aborted) throw new Error('Neurotradução cancelada.');
      const clean = String(text || '');
      const raw = clean.trim() ? await pipe(clean, { src: partSrc, tgt }) : '';
      const translated = typeof raw === 'string' ? raw
        : String(raw?.translation_text || raw?.text || '');
      if (clean.trim() && !cleanText(translated))
        throw new Error('Neurotradução: motor devolveu tradução vazia; ' +
          'parte não vira pronta e o guardado não se perde.');
      return {
        text: translated,
        engine: NEURAL_ENGINE,
        model: NEURAL_MODEL,
        sourceLanguage: partName || srcName,
        targetLanguage: tgtName,
        qa: null,
        confidence: null,
      };
    },
  };
}

// Escolha de motor explícita e reversível: sem escolha, o caminho
// atual ('llm'); nome desconhecido é erro, não troca silenciosa.
export function chooseTranslationEngine(engine) {
  const name = String(engine || 'llm').trim().toLowerCase();
  if (!TRANSLATION_ENGINES.includes(name))
    throw new Error(`motor de tradução desconhecido: “${engine}”. ` +
      `Motores: ${TRANSLATION_ENGINES.join(', ')}; nada foi traduzido.`);
  return name;
}

const cleanField = v => String(v || '').replace(/\s+/g, ' ').trim();
const cleanText = t => String(t || '')
  .replace(/<!--[^>]*-->/g, ' ').replace(/\s+/g, ' ').trim();

// Termo de glossário/memória presente na fonte conta como hit
// (contagem honesta para a tela mostrar "memória: N termos").
// Hit não promove termo nem pula o motor: quem promove é fonte
// revisada/falante, nas camadas que já existem.
function countHits(text, entries) {
  const hay = cleanText(text).toLowerCase();
  let hits = 0;
  for (const entry of Array.isArray(entries) ? entries : []) {
    const term = cleanField(entry?.source ?? entry?.term ?? entry);
    if (term && hay.includes(term.toLowerCase())) hits++;
  }
  return hits;
}

// neuralTranslate({ text, sourceLanguage, targetLanguage,
//   glossary, memory, model, signal, translateImpl })
// translateImpl(text, { sourceLanguage, targetLanguage, glossary,
//   memory, signal }) => string | { text, confidence? }
// Devolve rascunho + proveniência por hash (sem carregar o livro).
export async function neuralTranslate({
  text, sourceLanguage, targetLanguage, glossary = [], memory = [],
  model = null, signal, translateImpl,
} = {}) {
  const source = String(text || '');
  const srcLang = cleanField(sourceLanguage);
  const tgtLang = cleanField(targetLanguage);
  if (!srcLang) throw new Error(
    'sourceLanguage ausente na tradução neural: origem explícita ' +
    'nesta primeira versão, sem detectar automaticamente; nada foi chamado.');
  if (!tgtLang) throw new Error(
    'targetLanguage ausente na tradução neural: parei antes de ' +
    'chamar o motor, sem cair calado para português brasileiro.');
  if (typeof translateImpl !== 'function') throw new Error(
    'motor neural não ligado: nenhum modelo foi baixado nem chamado. ' +
    'Ligue um motor local já escolhido pela pessoa (opt-in) atrás desta interface.');
  if (signal?.aborted) throw new Error('Tradução neural cancelada.');

  const raw = await translateImpl(source, {
    sourceLanguage: srcLang, targetLanguage: tgtLang,
    glossary, memory, signal });
  if (signal?.aborted) throw new Error('Tradução neural cancelada.');
  const translated = typeof raw === 'string' ? raw : String(raw?.text || '');
  if (!cleanText(translated)) throw new Error(
    'motor neural devolveu tradução vazia: parte não vira pronta; ' +
    'o guardado não se perde.');
  const confidence = Number.isFinite(raw?.confidence) ? raw.confidence : null;
  const modelName = cleanField(model) || null;
  const [sourceHash, translationHash] = await Promise.all([
    sha256Hex(source), sha256Hex(translated)]);

  return {
    text: translated,
    sourceLanguage: srcLang,
    targetLanguage: tgtLang,
    engine: 'neural',
    model: modelName,
    glossaryHits: countHits(source, glossary),
    memoryHits: countHits(source, memory),
    qa: null,
    confidence,
    provenance: {
      sourceHash,
      translationHash,
      engine: 'neural',
      model: modelName,
      modelPath: `${srcLang}->${tgtLang}`,
      // Cópia do original volta sinalizada para QA/gate barrarem;
      // o adaptador sozinho não aprova nem reprova idioma alvo.
      translationEqualsSource:
        cleanText(source).toLowerCase() === cleanText(translated).toLowerCase(),
    },
  };
}

// Ensemble sem votação: candidatos e divergência preservados para
// revisor/QA decidirem com evidência. Maioria de modelos que
// partem do mesmo texto não é prova (eco não é evidência).
export function compareNeuralCandidates(candidates = []) {
  const list = (Array.isArray(candidates) ? candidates : [])
    .map(c => ({ engine: cleanField(c?.engine) || null,
      model: cleanField(c?.model) || null, text: String(c?.text || '') }));
  const distinctTexts = new Set(list.map(c => cleanText(c.text))).size;
  return { candidates: list, distinctTexts, divergent: distinctTexts > 1 };
}
