// Botão “Estou com sorte”: exemplo pronto sem chave exporta no botão
// principal (não pede livro/chave de novo) e o status aparece no topo
// da tela final, rolando até ele — antes ficava escondido no fim.
import assert from 'node:assert';import fs from 'node:fs';
const app=fs.readFileSync('assets/app.js','utf8');
assert.ok(app.includes("parts.every(x=>x.translation)"),'projeto completo detectado');
assert.ok(app.includes('exportBookFormats(state.project'),'exporta sem chave no botão');
assert.ok(!app.includes('state.scene!==4'),'status também na tela final');
assert.ok(app.includes('function showStatus'),'status visível com rolagem');
assert.ok(app.includes("scrollIntoView({block:'nearest'"),'rola até o status');
assert.ok(app.includes('Este projeto ainda tem parte sem tradução'),'retomado incompleto explicado');
// Exportação real do exemplo, sem chave (formatos locais; PDF usa CDN no navegador)
const api=await import('../assets/api.js');
const project=api.createProject({pages:['# The Seasoned Knight\n\nText.','## Village\n\nBell.'],pdfName:'exemplo.pdf',glossary:[{original:'Seasoned',translation:'Experiente',forbidden:['Calejado'],source:'exemplo',sourceType:'livro-oficial'}]});
api.setTranslation(project,0,'<!-- página 1 -->\n# O Cavaleiro Experiente\n\nTexto.\n\n<!-- página 2 -->\n## Vila\n\nSino.');
assert.ok(project.parts.every(x=>x.translation),'exemplo completo');
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const files=await api.exportBookFormats(project,['markdown','txt']);
assert.deepEqual(files.map(f=>f.name),['livro-inteiro-markdown.zip','livro-traduzido.txt']);
assert.ok(files.every(f=>f.data.length>0),'arquivos com conteúdo');
console.log('estou-com-sorte ok — exemplo exporta sem chave, status visível');
