// Mapa de todas as saídas (auditoria ChatGPT 17/12/2026): toda
// rota que entrega arquivo ao usuário está classificada — entrega
// atrás do gate, diagnóstico rotulado, parcial dito ou dado do
// usuário. Saída nova sem classificação quebra este teste.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const [app, basico, api, multi] = await Promise.all([
  read('assets/app.js'), read('assets/basico.js'),
  read('assets/api.js'), read('assets/multilingue.js')]);

// 1) Entrega de livro: gate antes do download em cada rota.
for (const [nome, src, padrao] of [
  ['Reexportar', app, /assertDeliveredExportFiles\(await api\.exportBookFormats\(project/],
  ['Projeto retomado', app, /assertDeliveredExportFiles\(await api\.exportBookFormats\(state\.project/],
  ['makeBook lote', app, /assertDeliveredExportFiles\(result\.exports/],
  ['exportBookFormats interno', api, /assertProjectExportAllowed\(project,\s*\n?\s*\{ diagnostic: !!options\.diagnostic, enforceExportGate: true \}\)/],
  ['exportPdfBook interno', api, /hydratePersistedTranslations\(project, options\)/],
  ['lazy PDF', basico, /assertExportedPdfGate\(project, bytes, \{ enforceExportGate: true \}\)/],
  ['lazy ebook', basico, /exportEbookFormat\(project, format,\s*\n?\s*\{ baseName: base \+ '-traduzido', language, enforceExportGate: true, preTranslations: jobKey \? savedParts\.get\(jobKey\) \|\| \[\] : \[\] \}\)/],
  ['arquivo único HTML', api, /exportSingleFileHtml[\s\S]{0,200}assertProjectExportAllowed\(project\)/],
  ['TMX', api, /exportTmxBook[\s\S]{0,200}assertProjectExportAllowed\(project, \{ diagnostic \}\)/],
  ['multilíngue ZIP/único', multi, /assertMultiDelivery\(done\)/],
  ['downloadOnDemand', basico, /assertDeliveredExportFiles\(\[\{ name: out\.name, data \}\], 1\)/],
]) assert.match(src, padrao, `rota de entrega sem gate: ${nome}`);

// 2) HTML de impressão é livro traduzido baixável: mesmo gate.
assert.match(app, /renderPrintCard[\s\S]{0,900}assertProjectExportAllowed\(project/,
  'HTML de impressão precisa passar pelo gate antes de baixar/abrir');

// 3) Texto .txt/.md principal do basico é entrega: mesmo gate.
assert.match(basico, /lazyText\(base \+ '-traduzido' \+ ext[\s\S]{0,300}assertProjectExportAllowed/,
  'texto traduzido principal precisa passar pelo gate');

// 4) Diagnóstico rotulado, nunca Pronto: prévia e só-diagramar
// usam texto original e dizem isso na tela.
assert.match(app, /previa-diagramacao\.pdf[\s\S]{0,200}texto original, sem traduzir/);
assert.match(app, /livro-so-diagramado\.pdf[\s\S]{0,200}texto original, sem traduzir/);
assert.match(api, /layoutOnlyBook[\s\S]{0,600}diagnostic: true/);

// 5) Parcial dito, não Pronto: mangá/legenda decidem pela decisão
// final; Roseta carimba parcial no próprio arquivo.
assert.match(app, /finalReadyDecision\(\{outs:subtitleOuts/);
assert.match(app, /mangaAudit:result\.audit/);
assert.match(api, /PARCIAL \/ SUSPEITA/);

// 6) Inventário: todo download()/createObjectURL de app+basico
// está numa categoria conhecida. Linha nova sem categoria = furo.
const categorias = [
  /function download\(/,                       // a porta única do app
  /downloadOnDemand|triggerDownload/,          // porta única do basico
  /exportBookFormats|result\.exports/,         // entrega gateada
  /previa-diagramacao|livro-so-diagramado/,    // diagnóstico rotulado
  /quadrinhos-traduzidos|traduzido\.cbz|relatorio-(manga|quadrinhos)|posicoes-sem-texto|cbzOut|pdfOut|baixarLotePronto491/, // mangá + relatório + posicoes sanitizadas sem texto (capítulo-lote carimbado/conferido antes de baixar)
  /legenda|roteiro-narracao|audiolivro/,       // legenda/áudio derivado
  /todas-as-linguas|varias-linguas/,           // multilíngue gateado
  /dicionario|flashcards|mapa-grafo|diagrama|grafo-aprendizado|resumo-1-pagina/, // estudo
  /biblioteca|meus-dados|projeto-tradutor|anotacoes|memoria|glossario\.tbx|pack-comunitario|cofre-obsidian|relatorio-visual/, // dado do usuário
  /livro-a4-frente-verso/,                     // impressão gateada (item 2)
  /tradutor-progresso-copia|livro leve|leve\./, // cópia/original do usuário
  /minuta-tpic|folha-de-conformidade/,         // documento juramentado em branco
  /createObjectURL\(file\)|createObjectURL\(new Blob\(\[html\]/, // abrir no navegador
  /diagramFileName/,                           // diagrama de estudo
  /for\(const f of files\)|deliveredExports/,  // entrega gateada acima
  /download\(pdfName|download\(zipName|baixarCarimbado|download\(name,bytes,type\)/, // multilíngue gateado (helper carimba/confere)
  /result\.files/,                             // legenda + relatório
  /createUrl =|file instanceof Blob/,          // porta/prévia interna
  /JSON\.stringify\(backup/,                   // cópia de progresso
  /a\.download = (n|name);/,                   // trigger do basico
  /link-manga|out\.bytes/,
  /\$\('livro'\)\?\.click\(\)/, // #192 abre seletor de arquivo, nao e saida
  /baixarTicketCompleto|ticketCompletoMarkdown|download-indisponivel|text\/markdown|-completo\.md/, // diagnostico ticket completo local, sem texto de livro
  /onmessage=e=>postMessage/,                 // prova threads: blob ping worker, nao e saida                    // CBZ original de link autorizado, verificado, não é entrega traduzida
];
for (const [nome, src] of [['app.js', app], ['basico.js', basico]]) {
  for (const linha of src.split('\n')) {
    if (!/download\(|createObjectURL|a\.download|\.click\(\)/.test(linha)) continue;
    if (/^\s*\/\//.test(linha)) continue;
    assert.ok(categorias.some(c => c.test(linha)),
      `saída sem classificação em ${nome}: ${linha.trim().slice(0, 140)}`);
  }
}

console.log('mapa-todas-saidas-357 OK');
