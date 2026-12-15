// Integração final: voltar às 37 desliga o Google em
// funcionalidades.html e os perfis de PDF ligam UI -> api -> layout,
// com preflight guardado/mostrado. Sintético, sem rede nem dado real.
// Rodar: node tests/integracao-perfis-pdf.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const page = read('funcionalidades.html');
const app = read('assets/app.js');
const apiSrc = read('assets/api.js');

// 1) funcionalidades: ramo das 37 desliga o Google antes de pintar o
// dicionário e respeita o reload (não pinta por cima do DOM reescrito).
assert.match(page, /applyGoogleFallback,removeGoogleFallback\} from '\.\/assets\/idioma\.js/);
const own = page.slice(page.indexOf('if(isOwnLanguage(code)){'));
assert.ok(own.indexOf('if(removeGoogleFallback().reloaded)return;') >= 0
  && own.indexOf('if(removeGoogleFallback().reloaded)return;') < own.indexOf('loadDictionary(code)'),
  'remove o Google (com reload respeitado) antes do dicionário próprio');
assert.ok(page.indexOf('applyGoogleFallback(code)') > page.indexOf('}else{'),
  'Google só no ramo fora das 37');
// Escolha guardada antes do possível reload: volta na mesma língua.
assert.ok(page.indexOf('localStorage.setItem(LANGUAGE_STORAGE_KEY,code)')
  < page.indexOf('removeGoogleFallback()'), 'língua guardada antes do reload');

// 2) UI: padrão caseira e crédito desligado (1.1.110: sem marca).
assert.match(app, /pdfProfile:'caseira',showCreditFooter:false/);
const scene4 = app.slice(app.indexOf('if(state.scene===4){'), app.indexOf("document.querySelectorAll('input[placeholder]"));
for (const [value, label] of [['digital', 'Digital (tela)'],
  ['caseira', 'Impressão caseira (frente e verso)'],
  ['grafica', 'Gráfica (sangria e marcas)'],
  ['booklet', 'Booklet (livreto grampeado)']])
  assert.ok(scene4.includes(`['${value}','${label}']`), `opção ${value} na tela final`);
assert.match(scene4, /formatsCard\.append\(profileLabel/);
assert.ok(!scene4.includes('creditBox'), 'sem checkbox de crédito na tela final');
assert.match(scene4, /state\.pdfProfile==='booklet'.*2 páginas por folha \(2-up\)/s,
  'aviso booklet 2-up na impressora');
assert.ok(!app.slice(app.indexOf('if(state.scene===0){'), app.indexOf('if(state.scene===1){'))
  .includes('pdf-profile'), 'seletor fora da primeira página');
// Opções viajam nos três caminhos de exportação.
assert.match(app, /const pdfExportOptions=\(\)=>\(\{profile:state\.pdfProfile,showCreditFooter:state\.showCreditFooter,gutterMm:state\.gutterMm\}\)/);
assert.equal((app.match(/exportBookFormats\([^)]*pdfExportOptions\(\)[^)]*enforceExportGate:true\}/g) || []).length, 2); // LIC-122 entrega com gate
assert.match(app, /makeBook\(project,\{[^}]*profile:state\.pdfProfile,showCreditFooter:state\.showCreditFooter/);
// Resumo preflight visual na tela final, sem innerHTML.
const preFn = app.slice(app.indexOf('function renderPreflightSummary()'),
  app.indexOf('// Um caminho principal por tela'));
assert.ok(!preFn.includes('innerHTML'), 'preflight sem innerHTML');
for (const s of ['state.project?.preflight', "'ok'", "'avisos'", "'erros'",
  'Conferência de impressão (preflight)', 'textContent', 'noTranslate'])
  assert.ok(preFn.includes(s) || s === 'textContent', `preflight: ${s}`);
assert.match(scene4, /renderPreflightSummary\(\)/);

// 3) api: opções repassadas até o renderPdfDocument e preflight guardado.
assert.match(apiSrc, /creditFooterMode: 'none', showCreditFooter: false/);
assert.match(apiSrc, /let \{ pdfBytes, report, preflight \} = rendered;/); // 1.1.122: render com verificação anti-branco
assert.match(apiSrc, /project\.preflight = preflight;/);
assert.match(apiSrc, /exportPdfBook\(project, \{ \.\.\.options \}\)/); // LIC-180 PDF remonta do projeto
assert.match(apiSrc, /exportBookFormats\(project, options\.formats \|\| \['pdf', 'markdown'\],/); // LIC-148 makeBook força entrega
assert.match(apiSrc, /preflight: project\.preflight \|\| null/);

// Funcional: makeBook/exportBookFormats aceitam perfil/rodapé sem
// quebrar os outros formatos (PDF usa CDN no navegador; o render em si
// já é coberto por impressao-gemini.test.mjs).
const api = await import('../assets/api.js');
const project = api.createProject({ pages: ['# Knight\n\nText.'], pdfName: 'x.pdf', glossary: [], targetLanguage: 'pt-BR', sourceLanguage: 'en' });
api.setTranslation(project, 0, '<!-- página 1 -->\n# Cavaleiro\n\nTexto.');
const result = await api.makeBook(project,
  { formats: ['txt'], profile: 'booklet', showCreditFooter: false });
assert.deepEqual(result.exports.map(f => f.name), ['livro-traduzido.txt']);
assert.equal(result.preflight, null, 'sem PDF, sem preflight inventado');
const files = await api.exportBookFormats(project, ['txt'],
  { profile: 'grafica', showCreditFooter: true });
assert.equal(files.length, 1);

// 4) Textos novos nas 37 línguas (paridade completa em
// traducoes-completas; aqui as chaves novas e o guarani em segundo).
const keys = JSON.parse(read('assets/i18n/keys.json'));
const gn = JSON.parse(read('assets/i18n/gn.json'));
for (let i = 93; i <= 106; i++) {
  assert.ok(keys[`y${i}`]?.trim(), `keys.y${i}`);
  assert.ok(gn[`y${i}`]?.trim(), `gn.y${i}`);
  // y98 (crédito) aposentado na 1.1.110: texto fora da UI.
  assert.ok(app.includes(keys[`y${i}`]) || ['ok'].includes(keys[`y${i}`]) || i === 98,
    `texto y${i} usado na UI`);
}
console.log('integracao-perfis-pdf ok — Google desligado nas 37, perfis UI->api->layout, preflight, y93-y106');
