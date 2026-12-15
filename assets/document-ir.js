// document-ir.js — DocumentIR + Book Validator (14/12/2026, plano
// fechado, camada 3). Representação limpa e determinística do livro
// entre project.parts e o layout: se o livro saiu torto, pergunta-se
// "o IR está correto?" antes de investigar o diagramador. Puro: sem
// rede, sem chave, sem estado global, sem modificar o projeto.
// IDs estáveis por posição (chapter-001-block-001) nomeiam onde um
// pedaço sumiu. Não substitui buildBookDocument/layout: é a fronteira
// de depuração e o contrato que o canário e o manifest conferem.

const clean = t => String(t || '')
  .replace(/<!--[^>]*-->/g, ' ')
  .replace(/<<<[^>]*>>>/g, ' ')
  .replace(/\r\n?/g, '\n').trim();
const pad = n => String(n).padStart(3, '0');

// FNV-1a 32 bits sobre o conteúdo canônico: identifica a versão do
// documento no manifest. Não é prova criptográfica nem de qualidade.
function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function blocksOf(text, chapterId) {
  const blocks = [];
  for (const raw of clean(text).split(/\n{2,}/)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
    const heading = chunk.match(/^(#{1,6})\s+(.+)$/s);
    let type = 'paragraph', body = chunk;
    if (heading && lines.length === 1) { type = 'heading'; body = heading[2].trim(); }
    else if (lines.length && lines.every(l => /^([-*+]|\d+[.)])\s+/.test(l))) type = 'list';
    else if (/^!\[[^\]]*\]\([^)]*\)$/.test(chunk)) type = 'image';
    blocks.push({ id: `${chapterId}-block-${pad(blocks.length + 1)}`,
      type, text: body });
  }
  return blocks;
}

// project.parts manda (tradução por parte, ordem das partes). Sem
// partes com tradução, cai para project.pages (projeto antigo/só
// texto). Parte com fonte e tradução vazia vira capítulo vazio de
// propósito: o validator barra nomeando, nunca some em silêncio.
export function normalizeBook(project = {}) {
  const parts = Array.isArray(project.parts) ? project.parts : [];
  const units = parts.length
    ? parts.map(p => ({ text: p?.translation || '', source: p?.source || '' }))
    : (project.pages || []).map(t => ({ text: t || '', source: '' }));
  const chapters = units.map((unit, i) => {
    const id = `chapter-${pad(i + 1)}`;
    const blocks = blocksOf(unit.text, id);
    const titleBlock = blocks.find(b => b.type === 'heading');
    return { id, title: titleBlock ? titleBlock.text : '',
      sourceCharacters: clean(unit.source).length, blocks };
  });
  return { type: 'book', version: 1,
    metadata: { title: project.pdfName || 'Livro traduzido',
      language: project.targetLanguage || '' },
    chapters };
}

const FORBIDDEN = ['undefined', 'null', '[object Object]', 'NaN'];

export function validateDocument(ir = {}) {
  const errors = [];
  if (ir.type !== 'book') errors.push('type != book');
  const chapters = Array.isArray(ir.chapters) ? ir.chapters : [];
  if (!chapters.length) errors.push('sem capítulos');
  const seen = new Set();
  for (const chapter of chapters) {
    if (!chapter?.id) { errors.push('capítulo sem ID'); continue; }
    if (seen.has(chapter.id)) errors.push(`ID duplicado: ${chapter.id}`);
    seen.add(chapter.id);
    const blocks = Array.isArray(chapter.blocks) ? chapter.blocks : [];
    if (!blocks.length)
      errors.push(`${chapter.id}: capítulo vazio (tradução ausente ou perdida)`);
    for (const block of blocks) {
      if (!block?.id) { errors.push(`${chapter.id}: bloco sem ID`); continue; }
      if (seen.has(block.id)) errors.push(`ID duplicado: ${block.id}`);
      seen.add(block.id);
      const text = String(block.text || '').trim();
      if (!text) errors.push(`${block.id}: bloco vazio`);
      else if (FORBIDDEN.includes(text))
        errors.push(`${block.id}: lixo no livro (${text})`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function assertDocumentValid(ir = {}) {
  const verdict = validateDocument(ir);
  if (!verdict.ok)
    throw new Error('DocumentIR inválido: ' + verdict.errors.join('; ') +
      '. Nada foi entregue como livro pronto; o guardado não se perde.');
  return verdict;
}

// Manifest origem→saída: contagens + hash do conteúdo canônico, para
// comparar antes/depois e registrar qual versão do livro saiu.
export function documentManifest(ir = {}) {
  const chapters = Array.isArray(ir.chapters) ? ir.chapters : [];
  const blocks = chapters.flatMap(c => c.blocks || []);
  const canonical = chapters.map(c =>
    c.id + '\n' + (c.blocks || []).map(b => b.id + ':' + b.type + ':' + b.text).join('\n')
  ).join('\n--\n');
  // LIC-210: origem/tipo aditivos, fora do canônico (hash não muda).
  return { chapters: chapters.length, blocks: blocks.length,
    images: blocks.filter(b => b.type === 'image').length,
    characters: blocks.reduce((n, b) => n + String(b.text || '').length, 0),
    sourceCharacters: chapters.reduce((n, c) =>
      n + (Number(c.sourceCharacters) || 0), 0),
    language: ir.metadata?.language || ir.language || '',
    hashKind: 'fnv1a-32 (existência, não conteúdo)', schemaVersion: 1,
    documentHash: fnv1a(canonical) };
}
