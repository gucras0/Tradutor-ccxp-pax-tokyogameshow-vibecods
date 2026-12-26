# Upscale na chegada — seis páginas e tile lento

## Como funciona

1. O arquivo chega e a primeira etapa é o upscale com IA
   (Real-ESRGAN animevideov3 ONNX, ~2,5 MB, BSD-3-Clause), antes de
   visão, OCR, tradução e desenho. Nunca no desenho, nunca a 89%.
2. A visão lê seis páginas ao mesmo tempo num pedido. Antes desse
   pedido, o bloco de até seis páginas é ampliado na chegada
   (`upscale-seis-paginas` no log), um motor residente, preparo
   sequencial no Moto G15, respiro entre páginas. Cada página fica
   guardada individual (`page._upscaleBlob`); a saída final é normal,
   página a página — o cliente não vê grade.
3. Backend nomeado no log: `backend=webgpu` ou `backend=wasm`, com
   threads e ms por tile. O bundle certo do WebGPU é
   `ort.webgpu.min.mjs`; `ort.min.mjs` não traz o provedor WebGPU e
   caía em WASM lento sem nomear (log de campo 25/12/2026 23:39,
   tile de 9–13 s, ETA ~3 min/página).
4. Tile 384 no WebGPU (página 626×900: 6 tiles em vez de 15),
   tile 256 no WASM. Saída degenerada do WebGPU (zeros/NaN/média
   divergente) cai nomeada para WASM.
5. Anti-trava: projeção acima de 120 s/página após o segundo tile
   aborta nomeado (`upscale-lento-backend`); a leitura segue no
   original e o Pronto fica barrado. Nada de cozinhar o aparelho.

## O que não está provado

Velocidade em segundos no Moto G15 frio, página limpa e campo novo
seguem NÃO PROVADOS até o teste dele com o celular frio. Teste local:
`tests/upscale-tile-lento-1323.test.mjs` e
`tests/upscale-seis-paginas-1324.test.mjs`.
