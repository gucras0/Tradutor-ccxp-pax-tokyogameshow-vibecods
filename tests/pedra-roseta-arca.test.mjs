import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, setTranslation, rosettaMarkdown, languageArk, exportSingleFileHtml, exportTmxBook } from '../assets/api.js?v=1.1.302';
const project = createProject({ pages: ['Київ.\n\nДругий абзац.'], pdfName: 'certidao.pdf',
  glossary: [{ original: 'профспілка', translation: 'sindicato', source: 'carga', sourceType: 'glossario-usuario' }] });
setTranslation(project, 0, '<!-- página 1 --> Quieve.');
const rosetta = rosettaMarkdown(project, { targetLanguage: 'português brasileiro' });
assert.ok(rosetta.includes('Pedra Roseta') && rosetta.includes('| Київ. | Quieve. |'));
assert.ok(rosetta.includes('Другий абзац.'), 'sobra do original visível');
const ark = languageArk(project, { targetLanguage: 'português brasileiro' });
assert.equal(ark.tipo, 'arca-de-linguas');
assert.equal(ark.glossario[0].source, 'carga');
assert.ok(ark.tmxCommons.includes('proveniência'));
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const single = exportSingleFileHtml(project, { language: 'português brasileiro' });
assert.ok(single.name.endsWith('-arquivo-unico.html'));
assert.ok(new TextDecoder().decode(single.data).toLowerCase().includes('<html'));
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const tmx = new TextDecoder().decode(exportTmxBook(project, {}).data);
assert.ok(tmx.includes('tmx-commons'));
const basico = readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('caixaPreta') && basico.includes('pedra-roseta') && basico.includes('arca-linguas'));
console.log('pedra-roseta-arca ok');
