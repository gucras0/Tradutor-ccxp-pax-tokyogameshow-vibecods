# Diagramação profissional gráfica e upscale de baixa definição

Opção da pessoa no cartão de revisão: **Diagramação profissional gráfica**.
Página final com largura abaixo de 2000px ganha retratamento clássico
Lanczos (fator até 2,5×) já existente no código, sem baixar modelo IA,
sem inventar detalhe e sem esquentar com rede neural no Moto G15.
Página já grande não muda. Ganho visual no campo: NÃO PROVADO.

## Auditoria de licenças do upscale IA (candidato, não embutido)
- Real-ESRGAN (xinntao/Real-ESRGAN): código e pesos BSD-3-Clause,
  Copyright (c) 2021 Xintao Wang. Pesos x4plus ~67 MB; variante
  general-x4v3 ONNX ~4,9 MB existe em conversões de terceiros, que
  exigem conferir origem, hash e licença da conversão antes de usar.
  Nada foi baixado, copiado ou embutido nesta versão.
- BSRGAN (cszn/BSRGAN): Apache-2.0, candidato alternativo, também
  não baixado nem embutido.
- Antes de qualquer modelo entrar: licença lida inteira, origem e
  SHA-256 fixados, tamanho confirmado pela pessoa, um motor por vez,
  medição no Moto G15 bem e celular frio, decisão de Gustavo.

## Financiamento coletivo
A opção é livre no produto AGPL, sem venda, sem tier e sem preço.
Financiamento coletivo é decisão de Gustavo; nenhum canal, valor ou
campanha foi criado ou inventado aqui.

## Atualização: upscale com IA, não interpolação
Modelo leve funcional: `realesr-animevideov3.onnx`, 2.491.196 bytes,
SHA-256 `f43fbc900e8900300e1a6948a402c04d318b24a5a1de476d6dc84ab77aa7e25e`
conferido por download e hash nesta rodada. Pesos oficiais Real-ESRGAN
BSD-3-Clause; conversão ONNX Tbs4y/Real-ESRGAN para ONNX Runtime Web.
Download só com confirmação de tamanho, cache guardado, hash recusado
se divergir, um fio WASM, tiles 256 com respiro entre tiles.
Relatório mede antes/depois: dimensões, bytes JPEG, nitidez
(laplaciano), tiles e ms. Erro vira falha nomeada e barra Pronto,
sem fingir IA. Seis páginas de análise voltam a páginas normais;
upscale roda na página final remontada, não na grade. Demora de
16 min do campo veio de OCR/releitura e OCR leve baixando no fim,
corrigido para o começo; upscale IA acrescenta tempo por página
baixa e será medido no campo, não prometido.
