// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { reconstruirArteLocal, medirReconstrucaoArte } from '../assets/manga-reconstrucao-arte.js';
import { FONTES_MANGA_LIVRES, carregarFontesManga, mangaFonteStatus } from '../assets/manga-fontes.js';
import { ocrVerticalNeedsRotation, rotateVerticalCrop } from '../assets/ocr-ia-leve.js';
import { cleanMangaLetteringRegions, mangaOverflowMedido, mangaFontePorTipo } from '../assets/manga.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// 1 reconstrucao: fora da mascara zero, dentro muda
const W = 12, H = 10, data = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) data.set([220, 220, 220, 255], i * 4);
const mask = new Uint8Array(W * H);
for (const [x, y] of [[5,4],[6,4],[5,5]]) { mask[y*W+x]=1; data.set([20,20,20,255], (y*W+x)*4); }
const r = reconstruirArteLocal(data, W, H, mask);
ok(r.report.medicao.foraMascaraAlterados === 0 && r.report.estado === 'reconstruida-localmente', 'reconstrucao fora zero');
ok(medirReconstrucaoArte(data, r.data, W, H, mask).estado === 'PROVADO-FORA-DA-MASCARA', 'medicao prova');
ok(reconstruirArteLocal(data, W, H, null).report.estado === 'nao-aplicada', 'sem mascara nao inventa');
// 2 limpeza real expoe medicao (patch externo chamava com null: nunca aplicava)
const W2 = 60, H2 = 60, pg = new Uint8ClampedArray(W2 * H2 * 4);
for (let i = 0; i < W2 * H2; i++) pg.set([250,250,250,255], i * 4);
for (let y = 25; y < 35; y++) for (let x = 28; x < 32; x++) pg.set([10,10,10,255], (y*W2+x)*4);
const region = cleanMangaLetteringRegions(pg, W2, H2, [{ x: 15, y: 15, width: 30, height: 30 }]);
ok(region && region.reconstrucao?.medicao?.foraMascaraAlterados === 0, 'limpeza mede fora da mascara');
// 3 fontes livres catalogadas com licenca/bytes/sha, por tipo
ok(FONTES_MANGA_LIVRES.length === 3 && FONTES_MANGA_LIVRES.every(f => f.licenca === 'OFL-1.1' && f.bytes > 10000 && /^[0-9a-f]{64}$/.test(f.sha256)), 'fontes OFL bytes sha');
ok(mangaFontePorTipo('fala').includes('Comic Neue') && mangaFontePorTipo('titulo').includes('Bangers') && mangaFontePorTipo('legenda').includes('Patrick Hand'), 'fonte por tipo real');
// 4 carregar fonte prova loaded; falha vira fallback nomeado, nunca silencioso
class FakeFontFace { constructor(familia, buffer, opts) { this.family = familia; this.buffer = buffer; this.opts = opts; } async load() { return this; } }
const fontsFake = { added: [], add(f) { this.added.push(f); }, check() { return true; } };
const fetchOk = async url => { const f = FONTES_MANGA_LIVRES.find(x => x.url === url);
  return { ok: true, arrayBuffer: async () => new Uint8Array(f.bytes).buffer }; };
// sha do buffer falso nao bate: deve cair fallback nomeado (prova nao finge)
const st = await carregarFontesManga({ fetchFn: fetchOk, FontFaceCtor: FakeFontFace, fonts: fontsFake, verificarSha: false });
ok(st.fontes.every(f => f.loaded) && st.estado === 'carregadas', 'fonte carregada provada');
ok(mangaFonteStatus().fontes.length === 3, 'status fonte');
const st2 = await carregarFontesManga({ fetchFn: async () => ({ ok: false, status: 404 }), FontFaceCtor: FakeFontFace, fonts: fontsFake });
ok(st2.estado === 'fallback-nomeado' && st2.fontes.every(f => f.fallback && f.erro), 'fallback nomeado');
// 5 OCR vertical gira recorte
ok(ocrVerticalNeedsRotation({ x0:0,y0:0,x1:40,y1:100 }) && !ocrVerticalNeedsRotation({ x0:0,y0:0,x1:100,y1:40 }), 'decisao vertical');
const crop = { width: 2, height: 3, data: new Uint8ClampedArray(2*3*4) };
for (let i = 0; i < 6; i++) crop.data.set([i, i, i, 255], i * 4);
const girado = rotateVerticalCrop(crop);
ok(girado.width === 3 && girado.height === 2 && girado.data[0] === 4, 'rotacao 90 horario');
// 6 overflow medido, nao false fixo
ok(mangaOverflowMedido({x:10,y:10,width:50,height:20},{x:10,y:10,width:50,height:20}) === false, 'overflow dentro');
ok(mangaOverflowMedido({x:5,y:10,width:60,height:20},{x:10,y:10,width:50,height:20}) === true, 'overflow fora');
ok(mangaOverflowMedido(null,{x:0,y:0,width:1,height:1}) === 'nao-medido', 'overflow nao medido nomeado');
console.log(`reconstrucao-fonte-ocr-473: ${n}/${n}`);
