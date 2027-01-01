// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
const mg = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(mg, /aplicarUpscaleSeisPaginas/, 'bloco seis paginas existe');
assert.match(mg, /upscale-seis-paginas bloco paginas/, 'log nomeia bloco');
assert.match(mg, /indices\.slice\(0, 6\)/, 'teto seis paginas');
const iBloco = mg.indexOf('await aplicarUpscaleSeisPaginas(pages, indices');
const iImagens = mg.indexOf('const janelaReducao = await executarJanelaPaginas', iBloco);
assert.ok(iBloco > 0 && iImagens > iBloco, 'upscale seis antes de montar pedido visao');
assert.match(mg, /backend=\$\{r\.backend/, 'backend no registro da chegada');
// Documentacao funcionando: arquivo existe e link no indice docs
assert.ok(existsSync(new URL('../docs/upscale-seis-paginas.md', import.meta.url)), 'doc existe');
const indice = readFileSync(new URL('../docs/README.md', import.meta.url), 'utf8');
assert.match(indice, /upscale-seis-paginas\.md/, 'doc linkada no indice');
console.log('upscale-seis-paginas-1324 ok');
