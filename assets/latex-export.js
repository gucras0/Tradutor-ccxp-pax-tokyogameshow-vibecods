import { renderizarConteudoLatex, conteudoDaRegiaoLatex } from './latex-ir.js?v=1.2.168';
// LaTeX no projeto (analise Google/JBC auditada): .tex real, nao
// promessa. Balao cobre com fill branco; onomatopeia JBC mantem arte
// intacta, marcador/glosa com halo sem caixa e legenda numerada.
export const escapeLatex = text => String(text ?? '').normalize('NFC')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/\\/g, '\\textbackslash{}')
  .replace(/([{}#$%&_])/g, '\\$1')
  .replace(/~/g, '\\textasciitilde{}')
  .replace(/\^/g, '\\textasciicircum{}');
// Patch externo auditado 26/12: negrito/italico markdown so com
// borda sem espaco; asterisco de multiplicacao (2 * 3) nao some.
const inline = text => renderizarConteudoLatex(String(text || '')
  .replace(/\*\*(?=\S)([^*]+?)(?<=\S)\*\*/g, '$1')
  .replace(/(?<![\w*])\*(?=[^\s*])([^*]+?)(?<=[^\s*])\*(?![\w*])/g, '$1')
  .replace(/`([^`]+)`/g, '$1'));
const clamp01 = n => Math.max(0, Math.min(1, Number(n) || 0));
export function normalizarRegiaoLatex(b = {}, i = 0) {
  const raw = b.box_2d || b.box2d;
  const bbox = b.bbox || (Array.isArray(raw) ? {
    x0: clamp01(raw[1] / 1000), y0: clamp01(raw[0] / 1000),
    x1: clamp01(raw[3] / 1000), y1: clamp01(raw[2] / 1000) } : null);
  const tipo = /onomat|sfx/i.test(b.type || b.tipo || '') ? 'onomatopeia'
    : /legenda|caption/i.test(b.type || b.tipo || '') ? 'legenda'
    : /titulo|title/i.test(b.type || b.tipo || '') ? 'titulo' : 'fala';
  return { id: b.id ?? i + 1, tipo, original: b.text || b.original || '',
    traducao: b.translation || b.traducao || '', romaji: b.romaji || '',
    categoriaSfx: /gitaigo|gijogo|gijōgo/i.test(b.categoriaSfx || b.sfxCategory || '')
      ? 'gitaigo' : tipo === 'onomatopeia' ? 'giongo' : '',
    bbox, rotacao: Number(b.rotation ?? b.rotacao ?? b.angle ?? 0) || 0,
    latexIR: b.latexIR || null,
    politica: b.politica || (tipo === 'onomatopeia' ? 'legenda-rodape' : 'substituir') };
}
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
export function posicionarGlosaSfx(regiao, ocupadas = [], { largura = .22, altura = .045 } = {}) {
  const b = regiao.bbox; if (!b) return null;
  const cand = [
    { x0: b.x1 + .008, y0: b.y0 }, { x0: b.x0 - largura - .008, y0: b.y0 },
    { x0: b.x0, y0: b.y1 + .008 }, { x0: b.x0, y0: b.y0 - altura - .008 },
  ].map(r => ({ ...r, x1: r.x0 + largura, y1: r.y0 + altura }));
  return cand.find(r => r.x0 >= 0 && r.y0 >= 0 && r.x1 <= 1 && r.y1 <= .94 &&
    !ocupadas.some(o => o && overlap(r, o))) || null;
}
export function gerarLatexDocumento(doc = {}, { language = 'pt-BR' } = {}) {
  const babel = /^pt/i.test(language) ? 'brazilian' : /^es/i.test(language) ? 'spanish'
    : /^fr/i.test(language) ? 'french' : /^de/i.test(language) ? 'ngerman' : 'english';
  const out = ['\\documentclass[11pt]{article}',
    '\\usepackage{fontspec}', `\\usepackage[${babel}]{babel}`,
    '\\usepackage{amsmath,amssymb,graphicx,tikz,geometry,longtable,booktabs}',
    '\\geometry{margin=18mm}', '\\setmainfont{DejaVu Serif}',
    `\\title{${escapeLatex(doc.title || 'Livro traduzido')}}`,
    '\\author{Rubik\\textquotesingle s Cube Human Rights}',
    '\\begin{document}', '\\maketitle'];
  (doc.pages || []).forEach((page, pi) => {
    out.push(`% pagina ${page.number ?? pi + 1}`);
    for (const block of page.blocks || []) {
      if (block.type === 'heading') out.push(`\\section{${inline(block.text)}}`);
      else if (block.type === 'list') out.push('\\begin{itemize}',
        ...String(block.text || '').split('\n').filter(Boolean)
          .map(x => `\\item ${inline(x.replace(/^•\s*/, ''))}`), '\\end{itemize}');
      else if (block.type === 'table') {
        const rows = block.rows?.length ? block.rows : String(block.text || '')
          .split('\n').filter(Boolean).map(l => l.split(/\s{2,}|\s\|\s/));
        if (rows.length) out.push(`\\begin{longtable}{${'l'.repeat(rows[0].length)}}`,
          ...rows.map(r => `${r.map(inline).join(' & ')} \\\\`), '\\end{longtable}');
      } else if (block.text) out.push(inline(block.text), '');
    }
    // Imagens ja iam no ZIP (exportar.js) sem referencia no .tex:
    // mesmo filtro/nome, senao somem do PDF compilado.
    (page.images || []).filter(img => img.bytes).forEach((img, ii) => out.push(
      `\\begin{center}\\includegraphics[width=\\linewidth,height=.9\\textheight,keepaspectratio]{imagens/pagina-${pi + 1}-${ii + 1}.${img.format === 'png' ? 'png' : 'jpg'}}\\end{center}`));
    for (const note of page.footerNotes || []) out.push(`\\footnote{${inline(note)}}`);
    out.push('\\clearpage');
  });
  out.push('\\end{document}', '');
  return out.join('\n');
}
export function gerarLatexManga(paginas = [], { politicaSfx = 'legenda-rodape' } = {}) {
  const out = ['\\documentclass{article}', '\\usepackage{fontspec}',
    '\\usepackage[brazilian]{babel}', '\\usepackage{amsmath,amssymb,graphicx,tikz}',
    '\\usepackage[paperwidth=170mm,paperheight=240mm,margin=0mm]{geometry}',
    '\\setmainfont{DejaVu Sans}', '\\pagestyle{empty}',
    // Sem topskip e com baseline no topo, a pagina 170x240 cabe na
    // folha; antes transbordava e gerava pagina em branco (G32).
    '\\setlength{\\topskip}{0pt}\\setlength{\\parskip}{0pt}\\setlength{\\parindent}{0pt}',
    '\\begin{document}'];
  paginas.forEach((pagina, pi) => {
    const regioes = (pagina.regioes || pagina.bubbles || []).map(normalizarRegiaoLatex);
    const ocupadas = regioes.map(r => r.bbox).filter(Boolean);
    const sfx = regioes.filter(r => r.tipo === 'onomatopeia');
    const unicas = [...new Map(sfx.map(r => [r.traducao.toLowerCase(), r])).values()];
    // Bounding box/clip exatos da pagina: no na borda nao estoura
    // a caixa do TikZ nem gera pagina extra; corte segue barrado
    // pelo QC, nao escondido como pronto.
    out.push('\\noindent\\begin{tikzpicture}[x=170mm,y=-240mm,baseline=(current bounding box.north)]\\useasboundingbox (0,0) rectangle (1,1);\\clip (0,0) rectangle (1,1);',
      `\\node[anchor=north west,inner sep=0] at (0,0) {\\includegraphics[width=170mm,height=240mm]{${escapeLatex(pagina.imagem || `pagina-${pi + 1}.png`)}}};`);
    for (const r of regioes) {
      if (!r.bbox || !r.traducao) continue;
      const { x0, y0, x1, y1 } = r.bbox, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (r.tipo === 'onomatopeia') {
        const n = unicas.findIndex(u => u.traducao.toLowerCase() === r.traducao.toLowerCase()) + 1;
        const marker = unicas.length > 1 ? `*${n}` : '*';
        if (politicaSfx === 'glosa-marginal') {
          const g = posicionarGlosaSfx(r, ocupadas);
          if (g) { ocupadas.push(g); out.push(`\\node[rotate=${-r.rotacao},font=\\itshape\\small,fill=white,fill opacity=.72,text opacity=1,inner sep=1pt] at (${((g.x0+g.x1)/2).toFixed(4)},${((g.y0+g.y1)/2).toFixed(4)}) {${conteudoDaRegiaoLatex(r)}};`); continue; }
        }
        out.push(`\\node[font=\\bfseries,fill=white,fill opacity=.72,text opacity=1,inner sep=1pt] at (${Math.min(.98,x1+.012).toFixed(4)},${y0.toFixed(4)}) {${marker}};`);
      } else {
        out.push(`\\node[fill=white,align=center,text width=${Math.max(.04,x1-x0).toFixed(4)}\\paperwidth,inner sep=2pt,rotate=${-r.rotacao}] at (${cx.toFixed(4)},${cy.toFixed(4)}) {${conteudoDaRegiaoLatex(r)}};`);
      }
    }
    if (politicaSfx !== 'glosa-marginal' && unicas.length) out.push(
      `\\node[anchor=south west,align=left,font=\\itshape\\small,fill=white,fill opacity=.82,text opacity=1] at (.018,.985) {${unicas.map((r,i)=>`${unicas.length>1?`*${i+1}`:'*'} ${conteudoDaRegiaoLatex(r)}`).join(' \\quad ')}};`);
    out.push('\\end{tikzpicture}', '\\clearpage');
  });
  out.push('\\end{document}', '');
  return out.join('\n');
}
// Gustavo 25-26/12: upscale -> LaTeX/vetorizacao -> caracteres ->
// markdown -> mesmas marcas/baloes/onomatopeias. Markdown com as
// mesmas marcas do .tex: id/tipo/bbox por regiao, onomatopeia com
// legenda numerada *n igual ao gerarLatexManga, nada some.
export function gerarMarkdownMarcas(paginas = []) {
  const esc = t => String(t ?? '').replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ').trim();
  const out = ['# Marcas (mesmas do LaTeX)', ''];
  paginas.forEach((pagina, pi) => {
    const regioes = (pagina.regioes || pagina.bubbles || [])
      .map(normalizarRegiaoLatex);
    const sfx = regioes.filter(r => r.tipo === 'onomatopeia');
    const unicas = [...new Map(sfx.map(r =>
      [r.traducao.toLowerCase(), r])).values()];
    out.push(`## Página ${pagina.numero ?? pagina.number ?? pi + 1}`, '');
    for (const r of regioes) {
      const b = r.bbox;
      const marca = b ? [b.x0, b.y0, b.x1, b.y1]
        .map(n => Number(n).toFixed(4)).join(',') : 'sem-bbox';
      const n = r.tipo === 'onomatopeia'
        ? unicas.findIndex(u =>
            u.traducao.toLowerCase() === r.traducao.toLowerCase()) + 1 : 0;
      const rotulo = r.tipo === 'onomatopeia'
        ? (unicas.length > 1 ? `*${n}` : '*') : `#${r.id}`;
      out.push(`- [${rotulo} ${r.tipo} ${marca}] ${esc(r.original)}` +
        ` -> ${esc(r.traducao)}` +
        (r.romaji ? ` (${esc(r.romaji)})` : ''));
    }
    if (unicas.length) out.push('', 'Legenda onomatopeia: ' +
      unicas.map((r, i) =>
        `${unicas.length > 1 ? `*${i + 1}` : '*'} ${esc(r.traducao)}`)
        .join(' · '));
    out.push('');
  });
  return out.join('\n');
}
export { detectarLatex, validarLatexSeguro, renderizarConteudoLatex, normalizarPropostaLatexIA } from './latex-ir.js?v=1.2.168';
export { avaliarG31, avaliarG32, avaliarG33, avaliarG34, avaliarG35, avaliarPortaoProducao, criarLedgerGates } from './gates-g31-g33.js?v=1.2.168';
export { decisoes, limiares } from './config-decisoes.js?v=1.2.168';
export { gerarTexDeterministico, validarOrdemCamadasTex, criarMapaCoordenadas, validarPlanoLatexPagina, mascaraLetraRGBA, registroEscalaPagina, FONTES_LATEX_CONTRATO } from './latex-pr1-pr2.js?v=1.2.168';

export { criarAdaptadorTexlyre } from './latex-texlyre.js?v=1.2.168'; // tela: adaptador disponivel, motor real nao baixado nem provado
