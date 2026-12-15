import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, setTranslation, exportTmxBook, routeCostPenalty, forensicQrPayload } from '../assets/api.js?v=1.1.303';
import { cleanForm } from '../assets/basico.js?v=1.1.303';
// Fase 1 TMX: memória da rodada sai, par página a página, und honesto.
const project = createProject({ pages: ['Київ трудовий договір.'], pdfName: 'x.pdf' });
setTranslation(project, 0, '<!-- página 1 --> Quieve contrato de trabalho.');
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const tmx = exportTmxBook(project, { targetLanguage: 'português brasileiro' });
const xml = new TextDecoder().decode(tmx.data);
assert.ok(tmx.name.endsWith('-memoria.tmx') && xml.includes('<tmx version="1.4">'));
assert.ok(xml.includes('xml:lang="und"') && xml.includes('xml:lang="pt-BR"'));
assert.ok(xml.includes('Київ') && xml.includes('Quieve') && !xml.includes('página 1 -->'));
// Fase 2 roteador custo: narrativa prefere barato, difícil ignora, sem preço não inventa.
const prices = { caro: { inputPer1M: 10, outputPer1M: 30 }, barato: { inputPer1M: 0.1, outputPer1M: 0.3 } };
assert.ok(routeCostPenalty({ provider: 'caro' }, false, prices) > routeCostPenalty({ provider: 'barato' }, false, prices));
assert.equal(routeCostPenalty({ provider: 'caro' }, true, prices), 0);
assert.equal(routeCostPenalty({ provider: 'sem-preco' }, false, prices), 0);
// Fase 4 QR forense: payload compacto, hash sim, texto/chave não.
const payload = forensicQrPayload({ geradoEm: '2026-12-09', juramentado: true, diplomatico: true,
  linguas: ['português brasileiro'], entradas: [{ nome: 'certidao.pdf', sha256: 'a'.repeat(64) }],
  saidas: [{ nome: 'traduzido.pdf', sha256: 'b'.repeat(64) }] });
const parsed = JSON.parse(payload);
assert.equal(parsed.tipo, 'tradutor-auditoria');
assert.equal(parsed.entradas[0].sha256.length, 64);
assert.ok(payload.length < 600 && !payload.includes('Київ'));
// Fases 3/5: P2P segue roadmap; OCR local opt-in na tela básica.
const index = readFileSync('index.html', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
const roadmap = readFileSync('docs/ROADMAP.md', 'utf8');
assert.ok(index.includes('id="ocr-local"'));
assert.equal(cleanForm({ ocrLocal: true }).ocrLocal, true);
assert.equal(cleanForm({}).ocrLocal, false);
assert.ok(basico.includes('ocrScannedPdfPages') && basico.includes('mergeOcrPages'));
assert.ok(basico.includes('exportTmxBook') && basico.includes('qrForense'));
assert.ok(roadmap.includes('WebRTC P2P'));
console.log('eficiencia-5-fases ok');
