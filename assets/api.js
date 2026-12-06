// Tradutor de Livros RPG — API pública v1
// Uso em qualquer software web:
// import { createProject, buildPrompt } from 'https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/api.js';

export const API_VERSION = '1.0.0';
export const API_NAME = 'tradutor-livros-rpg';

export function parseGlossary(text = '') {
  return String(text)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .filter(line => !/^termo original/i.test(line))
    .map(line => {
      const cols = line.replace(/^\||\|$/g, '').split(/[,|]/).map(col => col.trim());
      return {
        original: cols[0] || '',
        translation: cols[1] || '',
        forbidden: (cols[2] || '').split(';').map(term => term.trim()).filter(Boolean),
        source: cols[3] || ''
      };
    })
    .filter(term => term.original && term.translation);
}

export function normalizeGlossary(glossary = []) {
  if (typeof glossary === 'string') return parseGlossary(glossary);
  if (!Array.isArray(glossary)) throw new TypeError('glossary deve ser texto CSV/Markdown ou uma lista de termos.');
  return glossary.map(term => ({
    original: String(term.original || ''),
    translation: String(term.translation || ''),
    forbidden: Array.isArray(term.forbidden) ? term.forbidden.map(String) : [],
    source: String(term.source || '')
  })).filter(term => term.original && term.translation);
}

export function makeParts(pages = [], pagesPerPart = 5) {
  if (!Array.isArray(pages)) throw new TypeError('pages deve ser uma lista de textos, um por página.');
  const per = Math.max(1, Number(pagesPerPart) || 5);
  const parts = [];
  for (let i = 0; i < pages.length; i += per) {
    const slice = pages.slice(i, i + per);
    parts.push({
      index: parts.length,
      start: i + 1,
      end: i + slice.length,
      source: slice.map((text, j) => `<!-- página ${i + j + 1} -->\n${text}`).join('\n\n'),
      translation: '',
      status: 'pendente',
      report: ''
    });
  }
  return parts;
}

export function buildPrompt(part, glossary = [], options = {}) {
  const terms = normalizeGlossary(glossary);
  const targetLanguage = options.targetLanguage || 'português brasileiro';
  const glossaryText = terms.map(term =>
    `- ${term.original} = ${term.translation}` +
    (term.forbidden.length ? ` (proibido: ${term.forbidden.join(', ')})` : '') +
    (term.source ? ` [fonte: ${term.source}]` : '')
  ).join('\n') || '- Nenhum glossário carregado.';
  return `Traduza o trecho abaixo para ${targetLanguage}, sem resumir e sem inventar termos.\n\nRegras:\n- Fontes oficiais e glossário mandam na terminologia.\n- Mantenha os marcadores <!-- página N --> exatamente onde estão.\n- Preserve títulos, listas, tabelas e dados como d4 e 2d6+2.\n- Responda só com a tradução em Markdown.\n\nGlossário:\n${glossaryText}\n\nTrecho:\n${part.source}`;
}

export function qaTranslation(part, glossary = []) {
  const terms = normalizeGlossary(glossary);
  const translation = String(part.translation || '');
  const issues = [];
  for (let page = part.start; page <= part.end; page++) {
    if (!translation.includes(`<!-- página ${page} -->`)) issues.push(`Falta marcador da página ${page}.`);
  }
  const lower = translation.toLowerCase();
  const source = String(part.source || '').toLowerCase();
  for (const term of terms) {
    for (const forbidden of term.forbidden) {
      if (lower.includes(forbidden.toLowerCase())) issues.push(`Termo proibido encontrado: ${forbidden} (use ${term.translation}).`);
    }
    if (source.includes(term.original.toLowerCase()) && !lower.includes(term.translation.toLowerCase())) {
      issues.push(`Termo obrigatório não usado: ${term.original} = ${term.translation}.`);
    }
  }
  if (translation.trim().length < Math.max(80, String(part.source || '').length * 0.25)) {
    issues.push('Tradução vazia ou curta demais para o trecho.');
  }
  return {
    ok: issues.length === 0,
    issues,
    report: issues.length ? issues.join('\n') : 'Conferência básica aprovada: marcadores e termos verificados.'
  };
}

export function createProject({ pages = [], glossary = [], pagesPerPart = 5, pdfName = '' } = {}) {
  const normalizedGlossary = normalizeGlossary(glossary);
  return {
    api: API_NAME,
    apiVersion: API_VERSION,
    pdfName,
    pages: [...pages],
    glossary: normalizedGlossary,
    parts: makeParts(pages, pagesPerPart),
    activePart: 0
  };
}

export function setTranslation(project, partIndex, translation) {
  const part = project.parts[partIndex];
  if (!part) throw new RangeError(`Parte inexistente: ${partIndex}`);
  part.translation = String(translation || '');
  const qa = qaTranslation(part, project.glossary);
  part.report = qa.report;
  part.status = qa.ok ? 'conferida' : 'com problema';
  return { part, qa };
}

export function exportMarkdown(project) {
  return project.parts.map(part => part.translation || '').join('\n\n');
}

export function exportReport(project) {
  return `# Relatório de tradução\n\nPDF: ${project.pdfName || ''}\nPáginas: ${project.pages.length}\nTermos no glossário: ${project.glossary.length}\n\n` +
    project.parts.map((part, i) =>
      `## Parte ${i + 1} · páginas ${part.start}–${part.end}\nStatus: ${part.status}\n\n${part.report || 'Sem conferência.'}`
    ).join('\n\n');
}

export async function extractPdfPages(input) {
  const pdfjsLib = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs';
  const data = input instanceof ArrayBuffer ? input : await input.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const textContent = await page.getTextContent();
    pages.push(textContent.items.map(item => item.str).join(' ').replace(/\s+/g, ' ').trim());
  }
  return pages;
}

const methods = {
  info: () => ({ api: API_NAME, version: API_VERSION, methods: Object.keys(methods) }),
  parseGlossary: ({ text }) => parseGlossary(text),
  createProject: params => createProject(params),
  buildPrompt: ({ part, glossary, options }) => buildPrompt(part, glossary, options),
  qaTranslation: ({ part, glossary }) => qaTranslation(part, glossary),
  exportMarkdown: ({ project }) => exportMarkdown(project),
  exportReport: ({ project }) => exportReport(project)
};

export async function handleApiMessage(message) {
  const { id = null, method, params = {} } = message || {};
  try {
    if (!methods[method]) throw new Error(`Método desconhecido: ${method}`);
    return { api: API_NAME, version: API_VERSION, id, ok: true, result: await methods[method](params) };
  } catch (error) {
    return { api: API_NAME, version: API_VERSION, id, ok: false, error: { message: error.message } };
  }
}

export function installPostMessageApi({ targetOrigin = '*' } = {}) {
  if (typeof window === 'undefined') return;
  window.addEventListener('message', async event => {
    if (!event.data || event.data.api !== API_NAME) return;
    const response = await handleApiMessage(event.data);
    event.source?.postMessage(response, { targetOrigin: targetOrigin === '*' ? event.origin : targetOrigin });
  });
}

if (typeof window !== 'undefined') {
  window.TradutorLivrosRPG = {
    API_NAME, API_VERSION, parseGlossary, normalizeGlossary, makeParts,
    buildPrompt, qaTranslation, createProject, setTranslation,
    exportMarkdown, exportReport, extractPdfPages, handleApiMessage
  };
}
