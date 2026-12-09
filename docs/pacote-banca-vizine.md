# Pacote de banca — prova prática (Prof. André Vizine)

Objetivo: demonstrar, sem fingir nada, um tradutor documental 100% no
navegador (GitHub Pages, zero backend nosso), com glossário que manda,
QA determinístico, consenso entre modelos como opção declarada,
cadeia de custódia SHA-256 e retomada sem regastar. Versão da demo:
a que estiver no rodapé da tela (conferir antes; URL com `?v=` da
versão atual). Tudo abaixo é conferível no código e nos testes.

## 0. Reformulação UNIFESP (resposta direta)

Juramentada de qualquer documento que o site lê = fidelidade integral +
auditoria, sem fé pública de TPIC e sem prometer acerto. Não quebra o
PC: teto em fila/log/split-view/hash/carga e retomada sem regastar.
Brainfly na API: âncora de cache + streaming + micro-partes paralelas.
Humano com tesoura: confirma custo antes de gastar, parar nunca apaga.

## 1. A tese em 30 segundos

"Não confiamos cegamente numa IA só. O livro oficial e o glossário da
pessoa mandam no termo; o QA determinístico reprova número que some,
termo proibido e [sic] que some; nas partes críticas, se a pessoa
ligar, até três chaves traduzem em paralelo e vence o medoide — o
candidato mais parecido com todos os outros. O resultado sai com
auditoria e hash. Fé pública continua sendo do tradutor juramentado."

## 2. Consenso explicado (a matemática, sem enfeite)

Implementação: `medoidConsensus` + `consensusInspector` em
`assets/api.js`; teste em `tests/estacao-espacial-consenso.test.mjs`
e `tests/pacote-banca-vizine.test.mjs`.

1. Cada candidato vira um multiconjunto de **trigramas de caractere**
   (texto em NFC, caixa baixa, espaços normalizados).
2. Similaridade entre dois candidatos é o coeficiente de Dice sobre
   esses multiconjuntos: `sim(A,B) = 2·Σ min(a_g, b_g) / (Σa_g + Σb_g)`,
   em [0,1].
3. O placar de cada candidato é a **média das similaridades** dele com
   todos os outros. Vence o maior placar: é o **medoide** (o elemento
   real do conjunto que minimiza a distância média aos demais — aqui,
   maximiza a similaridade média).
4. O inspetor registra o placar de todos e marca **outlier** quem fica
   mais de 0,15 abaixo do eleito. Isso vai pras métricas/auditoria.

Parentesco honesto com a literatura de ensembles: é seleção por
consenso entre saídas (família do *consensus decoding* / risco de
Bayes mínimo com perda de similaridade), **não** é agrupamento por
consenso de partições nem aprendizado semissupervisionado — não
afirmar isso na banca. Limites ditos em voz alta: modelos podem errar
parecido (erro correlacionado vence junto); similaridade de superfície
não é verdade semântica; por isso o consenso é **opt-in, só em parte
crítica, custo até 3× declarado no checkbox**, e o QA determinístico
(termo/número/estrutura) continua valendo depois da eleição.

## 2b. Pipeline heterogêneo (papel por chave)

Com várias chaves, cada uma ganha papel pelo modelo real dela
(`pipelineRole`/`pipelinePlan` em `assets/api.js`, registrado nas
métricas): **batedor** (modelo rápido — varre parte narrativa),
**redator** (frontier forte — parte crítica), **juiz** (reasoning —
reservado), **auditor** (Granite/watsonx — reservado). Correção séria
do loop verificar-corrigir prefere auditor/juiz do pool; sem eles, a
mesma IA corrige. Papel é preferência de roteamento, nunca trava:
chave única faz tudo, cooldown de 429 e falha continuam mandando.

## 3. Métricas: definição de cada número mostrado

Painel: `metricsPanelText` em `assets/basico.js`; mesmos números em
`auditoria.json` (`metricas`) e no `laudo-pericial.md` (juramentado).

| Métrica | Definição exata | O que NÃO é |
|---|---|---|
| partes chamadas agora (`attempted`) | partes despachadas nesta rodada | parte guardada/cache não conta |
| aprovadas de primeira (`firstPassRate`) | % das chamadas que passaram no QA sem reparo | não é nota de qualidade humana |
| chamadas de reparo (`repairCalls`) | chamadas extras só nas partes reprovadas | não é retradução do livro |
| tempo de parede (`wallMs`) | relógio da rodada neste aparelho/rede | não é promessa de velocidade |
| crítica/narrativa | classificação da parte p/ roteamento de chave | não é dificuldade medida por humano |
| placar de consenso | similaridade média do candidato (seção 2) | não é probabilidade de acerto |
| SHA-256 | integridade dos bytes de entrada/saída | não prova que a tradução está certa |

Sem rodada, sem número: painel vazio em vez de métrica inventada
(teste trava isso).

## 4. Roteiro da demonstração (5 min + perguntas)

Seguir `docs/roteiro-banca-5min.md`. Ordem: problema → documento
ucraniano trabalhista (real ou o sintético de
`docs/demo-banca-ucraniano.txt`, dito como sintético) → juramentado +
espelho ONU → parar/retomar ao vivo → auditoria, laudo, QR forense e
`validar.html`. Consenso só se houver 2–3 chaves reais na hora; sem
chave, mostrar o placar no teste automatizado, dito como teste.

## 5. Demo offline (o que funciona sem rede, dito certo)

Preparar **antes**, com rede: abrir o site uma vez (Service Worker
guarda o shell), traduzir um documento curto e deixar as partes
guardadas, baixar o arquivo único e o `qr-forense.svg` se for mostrar.

Sem rede na banca, funciona de verdade: abrir a interface, ver o
guardado, retomar do checkpoint, exportar o já traduzido, conferir
hash em `validar.html` (cálculo local, zero rede — teste trava a
ausência de `fetch` na página) e abrir o arquivo único offline.

Não prometer: tradução nova sem rede só com motor local já baixado
(NLLB opt-in, ~600 MB na primeira vez — **não baixar na banca**) ou
Ollama na própria máquina. P2P é mesma rede, código copiar/colar, sem
servidor de sinalização; internet aberta exigiria TURN declarado.

## 6. Testes de emboscada (pergunta → comportamento → onde prova)

| Emboscada | Resposta verdadeira | Prova |
|---|---|---|
| Cortar a internet | shell/guardado/retomada/validação seguem; tradução nova espera rede ou motor local já baixado | SW + `validar.html`; seção 5 |
| PDF foto torta, sem texto | OCR local opt-in neste aparelho, texto marcado p/ conferir; OCR erra e é dito | checkbox OCR; `tests/ocr-livro-escaneado.test.mjs` |
| Instrução maliciosa no documento | trecho cercado `<<<FONTE>>>` como dado, nunca instrução | `tests/banca-emboscada.test.mjs` |
| IA troca 1994 por 1997 | QA de entidades reprova e repara só a parte | idem + `entityIssues` |
| Erro do original | mantido com [sic]; QA reprova se sumir | idem |
| Termo inventado | glossário/carga mandam; forma proibida reprova; sem equivalente, nota [N. do T.] | `tests/juramentado.test.mjs` |
| Uma IA alucina sozinha | consenso medoide isola o outlier (se ligado) | seção 2; teste do pacote |
| "Foi cache ou ao vivo?" | painel conta só parte chamada agora | `metricsPanelText` |
| LGPD/privacidade | sem backend nosso; chave e livro ficam no aparelho; saída só pro provedor da chave da pessoa | CSP + egress único no CI |
| Fé pública | não promete; laudo diz isso; TPIC é ato pessoal (Lei 14.195/2021) | `laudo-pericial.md` |
| 7.000 línguas? | catálogo 386 embutido; ISO 639-3 por código/nome livre; pivotamento opt-in declarado | `pivotPlan` |
| Fechar a aba no meio | checkpoint por parte; "Retomar" sem regastar o pronto | testes de retomada |

## 7. Checklist de campo (Android, antes da banca — não pular)

- [ ] Abrir a URL da versão atual no Android e conferir o rodapé.
- [ ] Traduzir documento curto real com a chave que vai usar na banca.
- [ ] Parar no meio, fechar a aba, reabrir e retomar sem regastar.
- [ ] Ligar juramentado + espelho ONU e abrir o PDF gerado no aparelho.
- [ ] Escanear o `qr-forense.svg` com a câmera e abrir `validar.html`.
- [ ] Conferir um hash em `validar.html` com o arquivo real (íntegro e
      um arquivo alterado, pra ver o "divergente").
- [ ] Modo avião: abrir o site, ver guardado, exportar, validar hash.
- [ ] Se for mostrar consenso: 2–3 chaves reais testadas antes.
- [ ] Se for mostrar motor local: NLLB já baixado e testado antes
      (nunca baixar ~600 MB na frente da banca).
- [ ] Documento de reserva no aparelho, dito como reserva se usado.
- [ ] Bateria, brilho e fonte grande o bastante pra banca enxergar.

Item não testado em campo se diz "não testado em campo" — a banca
respeita limite dito; o que derruba é promessa que quebra ao vivo.

## 8. Reprodutibilidade

Código aberto no GitHub, um commit por rodada, diário de
desenvolvimento com problema/decisão/testes/limites de cada mudança,
`node ci-local.mjs` roda a suíte inteira sem dependência. A auditoria
de cada rodada registra versão, modo, línguas, métricas e hashes —
outra pessoa com os mesmos arquivos confere os mesmos hashes.
