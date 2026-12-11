# Análise institucional — velocidade, travamento e o que “mais rápido” quer dizer

Data: 10/12/2026, noite. Estado: bleeding edge 1.1.158, Android não validado, tickets #50–#53 abertos. Origem: conversa com a DeepSeek registrada no diário (ela declarou não ler pacote nem código nas rodadas finais; fato × relato × hipótese marcados lá). Este documento é análise e registro para perguntar melhor — não é promessa, não liga novidade, não substitui o campo D6.

## 1. A pergunta estava mal posta — e isso é achado, não vergonha

“Como fica mais rápido?” mistura três problemas com donos, métricas e soluções diferentes. Enquanto misturados, toda otimização vira chute: acelera-se o OCR quando o gargalo é escopo, ou corta-se escopo quando o defeito é um worker morto. Separar é a primeira entrega institucional: uma instituição que não sabe qual problema tem não compra solução, compra teatro.

| Problema | Pergunta certa | Métrica que decide | Solução típica |
|---|---|---|---|
| Site rápido | A página responde enquanto trabalha? | tempo até primeira página legível; aba viva (toque ≤5 s) | cache por página, modelo sob demanda, imagem menor, fundo, PDF incremental |
| Projeto rápido | Chega a algo que funciona p/ uma pessoa ler? | tempo-até-terminar-o-livro (não tempo/página) | cortar escopo: 1 par de línguas, 1 livro, 1 caminho, campo antes da próxima linha |
| OCR rápido | A página escaneada vira texto certo? | tempo/página limpa × torta, chars, glossarioMatches, aba viva | imagem menor → Worker → resolução do detector → pré-processo condicional |

## 2. Travando ≠ lento — a distinção que muda o orçamento

Tempo/página num travamento dá “infinito”, não “30 s”. Medir velocidade de um hang é medir a coisa errada e gastar o recurso mais escasso do projeto (a atenção de uma pessoa sozinha, no celular) no instrumento errado.

Três causas prováveis nos tickets #50–#52, cada uma com conserto diferente:

1. **Detecção não converge** (imagem ruim/ruído/branco virando milhares de caixas) → conserto é imagem/método, não modelo.
2. **Caixas demais** (reconhecimento uma a uma, página 1 nunca acaba) → conserto é heurística/teto de caixas, código nosso.
3. **Worker morre em silêncio** (OOM WASM, inicialização falha, erro engolido, `await` pendurado) → conserto é erro visível/timeout/heartbeat, não velocidade.

Diagnóstico sem adb, com o que a 1.1.158 já tem: heartbeat `ocr-etapa` diz onde parou; “aba viva ≤5 s” (limiar fechado antes de medir) separa travado de lento; print do DIAG com etapa final no ticket transforma “travando” em diagnóstico auditável. Sem isso, “mais rápido” é opinião.

## 3. Onde o tempo provavelmente mora (hipóteses a provar, não fatos)

Conferido no código 1.1.158 (3 arquivos, 23:07): reconhecimento Tesseract em Worker (`assets/manga.js:401,405`, Android ≤4 GB = 1 worker, render 1600px), mas **render + pré-processamento na thread principal**; pré-processo parcial sempre ligado (`enhancePixels`+sharpen, sem deskew/dewarp/Otsu/Sauvola, sem gatilho condicional — página limpa paga o custo); escala nunca reduz, A4 a 1600px ≈3,6 MP (acima do relato ≤2 MP); fuzzy existe só como QA da tradução, não corrige OCR; `glossarioMatches` é contador exato.

Leitura institucional disso: os ganhos baratos prováveis são **parar de fazer trabalho repetido e trabalho desnecessário**, não “IA de ponta”: cache por página (não re-OCRar/retraduzir o pronto — Retomar já promete isso, falta provar), não carregar modelo na abertura, reduzir imagem antes do OCR, processar em segundo plano enquanto a pessoa lê a página 1, PDF incremental (não redesenhar página que não mudou) e medir antes de otimizar — download, OCR, tradução e PDF são quatro lugares com quatro soluções. Cada item só entra com defeito provado ou número de campo; nenhum vira novidade ligada por esta análise.

## 4. O projeto é a instituição — e ela tem uma pessoa só

A omissão de fundo registrada na conversa: o grupo de discussão virou o projeto por várias rodadas (spike, P1–P4, checklist, palavra final) enquanto o campo D6 não rodava. Instrumentação não é produto; desenho não é leitura. Ao mesmo tempo, ler hoje com ferramenta pronta (se Gustavo escolher) e construir o Tradutor AGPL/offline/glossário são trilhas separadas: uma não valida a outra, e usar a pronta não é traição nem prova.

Sustentabilidade humana é requisito técnico aqui: um testador, um aparelho (moto g15), sem adb, sem device farm. Prova de campo honesta (3+ aparelhos, 2+ livros, 4G+offline, 2ª pessoa às cegas, baseline, ticket externo) continua sendo a meta registrada — mas o próximo passo executável é menor e já fechado: **uma página D6, uma sessão sem cronômetro, limiar declarado antes** (tempo ≤2× e chars ≥2×; normal não completa → apoiada passa só por aba viva + chars > 0; viva = toque ≤5 s; 6 s reprova por definição), 3 números por foto + print do DIAG/data/aparelho/página no ticket. Acelerar o projeto é, antes de tudo, proteger esse passo de virar mais uma fila de desenho.

## 5. Fundação que não pode ser retrofit caro

Registrado nas rodadas anteriores e mantido: acessibilidade WCAG 2.2 AA como piso (PDF é o produto — fonte embutida, ToUnicode p/ copiar/buscar, tagged/ordem de leitura, `aria-live`, lang por trecho; hoje `Tagged: no`, sem promessa WCAG); línguas em 3 camadas (UI × origem × destino) com conjunto mínimo v1 honesto, sem prometer “união entre os povos” além do testado; PDF aparência ≠ significado (glifo posicionado, ordem de desenho ≠ ordem de leitura); OCR detecção ≠ reconhecimento ≠ ordem ≠ sentido (glossário oficial impõe sentido). Velocidade que quebra qualquer dessas camadas não é velocidade: é dívida com juros no corpo de quem lê.

## 6. O que perguntar agora (e o que não perguntar)

Perguntar à DeepSeek, com esta análise colada: dado travando≠lento e os 3 arquivos conferidos, qual é a **ordem de diagnóstico** mais barata antes de qualquer otimização, e que número de campo reprovaria cada hipótese? Não perguntar: “qual modelo/spike acelera?” antes do D6 — isso reabre o loop que a própria conversa fechou. Próximo input depois disso só “D6 rodou” + números/print, ou “colei os 3 arquivos”.

## Limites

Android/D6 não validados; tickets #50–#53 abertos; relatos de biblioteca/modelo (≤2 MP, PP-OCRv5, GSUB/ToUnicode) são hipóteses até campo ou código colado; nada aqui promete prazo, versão ou “validado”. Nome completo de pessoa não entra em documento nenhum.
