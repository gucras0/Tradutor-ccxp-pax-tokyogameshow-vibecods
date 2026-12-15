import assert from 'node:assert';
import fs from 'node:fs';
import { qrMatrix, qrSvg } from '../assets/qrcode.js';
import { encodeSignal, decodeSignal, chunkMessage, joinChunks } from '../assets/p2p.js';
import { cjkScript, scriptNeeds } from '../assets/cdn.js';
import { detectWebGpu, opfsStatus, nllbCode, LOCAL_AI_OPTIONS } from '../assets/local-ia.js';
import { createProject, setTranslation, exportSingleFileHtml, forensicQrPayload } from '../assets/api.js?v=1.1.195';

// QR próprio: matriz idêntica à referência qrcodegen (conferido fora,
// jsQR decodificou v1/v8/v10); aqui trava estrutura e formato.
const q = qrMatrix('HELLO WORLD');
assert.equal(q.version, 1); assert.equal(q.size, 21);
assert.ok(q.modules.flat().every(v => typeof v === 'boolean'));
assert.equal(q.modules[0][0] && q.modules[0][6] && q.modules[6][0], true);
assert.ok(qrSvg('{"v":1}').startsWith('<svg'));
assert.equal(qrMatrix('x'.repeat(210)).version, 10);
assert.ok(qrMatrix('x'.repeat(300)).version > 10);
assert.throws(() => qrMatrix('x'.repeat(3000)), /grande demais/);
const payload = forensicQrPayload({ entradas: [{ nome: 'a.pdf', sha256: 'ab'.repeat(32) }], saidas: [] });
assert.ok(qrMatrix(payload).version <= 40, 'payload forense cabe no QR');

// P2P sinalização manual + pedaços
const sig = encodeSignal({ type: 'offer', sdp: 'v=0\r\n...' });
assert.equal(decodeSignal(sig).type, 'offer');
assert.throws(() => decodeSignal(encodeSignal({ type: 'x' })), /não é oferta/);
assert.equal(joinChunks(chunkMessage('glossário '.repeat(5000))), 'glossário '.repeat(5000));
assert.throws(() => joinChunks(chunkMessage('abc').slice(1)), /incompletos/);

// CJK preguiçoso por bloco
assert.equal(cjkScript('ひらがな'), 'cjk-jp');
assert.equal(cjkScript('한국어'), 'cjk-kr');
assert.equal(cjkScript('中文'), 'cjk-sc');
assert.equal(cjkScript('português'), null);
assert.equal(scriptNeeds('中文'), 'cjk');

// NLLB/OPFS/WebGPU honestos
assert.equal(nllbCode('ucraniano'), 'ukr_Cyrl');
assert.equal(nllbCode('klingon'), null);
assert.ok(LOCAL_AI_OPTIONS.some(o => o.id === 'nllb'));
assert.equal((await detectWebGpu({})).available, false);
assert.equal((await opfsStatus({})).available, false);
assert.equal((await detectWebGpu({ gpu: { requestAdapter: async () => ({}) } })).available, true);

// Arquivo único completo
const project = createProject({ pages: ['Original page.'], glossary: [{ original: 'fumble', translation: 'falha crítica' }], pdfName: 'x.pdf' });
setTranslation(project, 0, '<!-- página 1 --> Página traduzida.');
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const single = new TextDecoder().decode(exportSingleFileHtml(project,
  { language: 'português brasileiro', audit: { sha256: 'abc' }, qrSvgText: qrSvg('abc') }).data);
assert.ok(single.includes('Pedra Roseta') && single.includes('falha crítica')
  && single.includes('Auditoria') && single.includes('<svg') && single.includes('Página traduzida'));

// Tela: foco de página + P2P preguiçoso + QR na saída juramentada
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const basico = fs.readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(index.includes('pagina-foco') && index.includes('p2p-bloco'));
assert.ok(basico.includes('focusPart') && basico.includes('qr-forense.svg') && basico.includes("import('./p2p.js"));
console.log('sobrevivencia-tudo ok');
