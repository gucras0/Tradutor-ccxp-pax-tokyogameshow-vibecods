// Exportação Obsidian: biblioteca local + grafo de aprendizado viram
// um cofre (vault) Markdown com links [[wikilink]] entre as notas e
// um mapa em Canvas (.canvas, JSON do Obsidian). Tudo gerado no
// aparelho, sem servidor: o ZIP baixa e a pessoa abre a pasta no
// Obsidian. Glossário e livro oficial continuam mandando — aqui só
// se organiza o que já estava guardado localmente.
const safeName = (name, fallback) => {
  const clean = String(name || fallback || 'nota')
    .replace(/\.(pdf|md|txt|csv)$/i, '')
    .replace(/[\\/:*?"<>|#^[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return clean || fallback || 'nota';
};
const yaml = value => JSON.stringify(String(value ?? ''));
const wiki = name => `[[${String(name).replace(/[[\]|]/g, ' ')}]]`;

function uniqueNames(items, getName, fallback) {
  const seen = new Map();
  return items.map(item => {
    let base = safeName(getName(item), fallback);
    const count = (seen.get(base.toLowerCase()) || 0) + 1;
    seen.set(base.toLowerCase(), count);
    if (count > 1) base = `${base} (${count})`;
    return base;
  });
}

export function buildObsidianVault({ library = [], graph = null, exportedAt = new Date() } = {}) {
  const items = (library || []).filter(i => i && i.name);
  const nodes = (graph?.nodes || []).filter(n => n && n.title);
  const edges = (graph?.edges || []).filter(e => e && e.from && e.to);
  const libNames = uniqueNames(items, i => i.name, 'referencia');
  const nodeNames = uniqueNames(nodes, n => n.title, 'conceito');
  const nodeNameById = new Map(nodes.map((n, i) => [n.id, nodeNames[i]]));
  const files = [];

  const index = [
    '# Tradutor de Livros RPG — cofre Obsidian',
    '',
    `Exportado em ${exportedAt.toISOString()} do aparelho da pessoa. Nada saiu para servidor nenhum.`,
    '',
    '## Biblioteca',
    '',
    ...(items.length ? items.map((item, i) => `- ${wiki(`Biblioteca/${libNames[i]}`)}`) : ['- (biblioteca vazia)']),
    '',
    '## Conceitos aprendidos',
    '',
    ...(nodes.length ? nodes.map((n, i) => `- ${wiki(`Conceitos/${nodeNames[i]}`)} — ${n.status || 'aprendendo'}`) : ['- (grafo vazio)']),
    '',
    '## Mapa',
    '',
    `- ${wiki('Mapa.canvas')}`,
    '',
  ].join('\n');
  files.push({ name: 'README.md', data: index });

  items.forEach((item, i) => {
    const added = item.addedAt ? new Date(item.addedAt).toISOString() : '';
    files.push({
      name: `Biblioteca/${libNames[i]}.md`,
      data: [
        '---',
        `title: ${yaml(item.name)}`,
        'tags: [tradutor, biblioteca]',
        `source: ${yaml(item.name)}`,
        added ? `added: ${yaml(added)}` : '',
        '---',
        '',
        `# ${libNames[i]}`,
        '',
        `Voltar: ${wiki('README')}`,
        '',
        String(item.text || ''),
        '',
      ].filter(line => line !== '').join('\n'),
    });
  });

  const related = new Map(nodes.map(n => [n.id, new Set()]));
  for (const e of edges) {
    if (related.has(e.from) && nodeNameById.has(e.to)) related.get(e.from).add(e.to);
    if (related.has(e.to) && nodeNameById.has(e.from)) related.get(e.to).add(e.from);
  }
  nodes.forEach((node, i) => {
    const links = [...(related.get(node.id) || [])].map(id => `- ${wiki(`Conceitos/${nodeNameById.get(id)}`)}`);
    files.push({
      name: `Conceitos/${nodeNames[i]}.md`,
      data: [
        '---',
        `title: ${yaml(node.title)}`,
        `status: ${yaml(node.status || 'aprendendo')}`,
        node.topic ? `topic: ${yaml(node.topic)}` : '',
        node.dueAt ? `due: ${yaml(new Date(node.dueAt).toISOString())}` : '',
        'tags: [tradutor, aprender]',
        '---',
        '',
        `# ${nodeNames[i]}`,
        '',
        `Status: **${node.status || 'aprendendo'}**${node.topic ? ` · Tema: ${node.topic}` : ''}`,
        '',
        '## Ligações',
        '',
        ...(links.length ? links : ['- (sem ligações ainda)']),
        '',
        `Voltar: ${wiki('README')} · Mapa: ${wiki('Mapa.canvas')}`,
        '',
      ].filter(line => line !== '').join('\n'),
    });
  });

  // Canvas do Obsidian: nós de arquivo em grade + arestas do grafo.
  const canvasNodes = [];
  const pos = i => ({ x: (i % 4) * 360, y: Math.floor(i / 4) * 260 });
  nodes.forEach((node, i) => canvasNodes.push({
    id: `conceito-${i}`, type: 'file', file: `Conceitos/${nodeNames[i]}.md`,
    ...pos(i), width: 320, height: 220,
  }));
  const libOffset = Math.ceil(Math.max(nodes.length, 1) / 4) * 260 + 80;
  items.forEach((item, i) => {
    const p = pos(i);
    canvasNodes.push({
      id: `biblioteca-${i}`, type: 'file', file: `Biblioteca/${libNames[i]}.md`,
      x: p.x, y: libOffset + p.y, width: 320, height: 220,
    });
  });
  const canvasEdges = edges
    .map((e, i) => {
      const from = nodes.findIndex(n => n.id === e.from);
      const to = nodes.findIndex(n => n.id === e.to);
      if (from < 0 || to < 0) return null;
      return { id: `ligacao-${i}`, fromNode: `conceito-${from}`, fromSide: 'right', toNode: `conceito-${to}`, toSide: 'left' };
    })
    .filter(Boolean);
  files.push({ name: 'Mapa.canvas', data: JSON.stringify({ nodes: canvasNodes, edges: canvasEdges }, null, 2) });
  files.push({ name: '.obsidian/app.json', data: JSON.stringify({ alwaysUpdateLinks: true }, null, 2) });
  files.push({ name: '.obsidian/core-plugins.json', data: JSON.stringify({ canvas: true, graph: true, backlink: true }, null, 2) });
  return files;
}
