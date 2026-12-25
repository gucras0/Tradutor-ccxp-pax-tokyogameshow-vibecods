# Tutorial — terminar o projeto sem negligenciar nada

## 25/12/2026 11:48 — pedido de Gustavo, em português simples

Gustavo pediu terminar logo o projeto com todas as coisas que a Muse
estava negligenciando, implementando de uma vez igual a um tutorial.
Este arquivo é esse tutorial. Ele junta os 95 itens da lista grandona
em ordem de dependência: o que vem primeiro destrava o que vem depois.

Regras que valem do começo ao fim:

- Estados separados: ESCRITO → TESTADO LOCAL → PUBLICADO →
  PROVADO NO CAMPO. Só o último autoriza a palavra pronto.
- Sugerido ≠ aprovado ≠ provado. Quem decide é Gustavo.
- Nenhum ticket fechado nesta rodada/pela IA.
- A v1.2.60 foi aprovada por Gustavo às 11:42 e segue o protocolo de
  publicação. Nada além dela publica sem nova aprovação dele.
- Campo só com Gustavo bem e celular frio. Nunca limpar guardado,
  chaves, cache, OPFS ou modelo.
- Instrução central dele: **balão ≠ onomatopeia**. Cada classe tem
  máscara, apagamento e destino próprios.
- Amostra de mangá, ZIP, página e print de Gustavo: só local, nunca
  publicado, nunca para IA externa. Nome completo dele em lugar nenhum.
- Número sem instrumento é NÃO MEDIDO. Página limpa e campo novo
  seguem **NÃO PROVADO** até uma página real começo-fim.

## Ordem de dependência

### Passo 1 — Não mentir no estado (itens 1–12)
Antes de qualquer código: separar publicado de funcionando, CI verde
de prova, mock de campo, resumo de resposta completa, sugestão de
correção e triagem de fechamento. Log nomeia quem trabalhou. Número
só com instrumento. Trava só por lei, licença real ou decisão dele.
Material colado por ele é trabalho, nunca recusa genérica.
Prova: `verificarFraseProva` barra pronto/verde/provado/limpa sem
SHA, contagem e imagem ou campo na mesma linha.

### Passo 2 — Ver a página inteira e classificar (itens 13–22)
A visão lê a página como cena e marca cada texto com caixa apertada
na letra, no formato treinado `box_2d [ymin,xmin,ymax,xmax]` 0–1000.
Log guarda formato recebido, caixa bruta, centro detectado, escala
do redimensionamento nos dois eixos e fonte da leitura. Cada região
nasce com classe: fala, balão aberto, legenda, título, placa,
lateral ou onomatopeia. Balão conectado é região própria, nunca
agrupado. Região fraca nunca some: vira `needs_review` nomeado.
Prova local: `auditarClassesPagina` e `metricasPaginaProvada` com
denominador de cada fórmula, mínimo de 5 itens por categoria ou
não-medido, detecção detectados/esperadosManual ≥ 90%.
Falta: ganho da caixa em página real e contagem manual por categoria.

### Passo 3 — Apagar só a letra e escrever no destino (itens 23–32)
Máscara de traços dentro da caixa de busca, dilatação proporcional
à fonte (piso 2, teto 5), limitada ao interior do balão, dilatar uma
vez só. Pixel fora da máscara idêntico, contorno do balão com
diferença zero. Onomatopeia desenhada fica intacta com legenda
numerada no rodapé, só para ela, na língua de destino. Balão vazio,
duplicado, texto fora ou cortado barram o Pronto. Livro sai igual ao
original página por página; terminologia só de original e tradução
oficial existente.
Prova local: dilatação, política de onomatopeia e legenda numerada
testadas. Falta: pixel em página real e livro grande provado.

### Passo 4 — Motor local que não trava nem some (itens 33–47)
Um motor residente por vez no Moto G15 de 4 GB: NLLB rascunha, sai
da residência com descarregamento confirmado e aguardado, Qwen3 0.6B
GGUF Q4_K_M revisa em grupo de 3 com tempo próprio e checkpoint por
grupo. Pensamento desligado em três camadas, validador barra
pensamento vazado, metadado `weak=1`/`continuity=1`, linha mudada,
número mudado, resíduo japonês e texto que não cabe. Saída cortada
é recusada e repartida menor. Erro nomeado com motor, estado,
processados, total, retry e checkpoint. OCR de reserva honesto:
página com texto nunca é declarada sem texto sem auditoria. Visão
com 429/503 classifica, espera com backoff e vai para a próxima
rota sem martelar chave. Aparelho registrado de verdade, nunca
desktop inventado.
Velocidade: o campo de 25/12 mediu 134652 ms em 8 balões aceitos,
ou seja **16832** ms por balão. Para baixar o ms sem chutar ganho,
o plano guardado mede **batch 16** / 32 / 64 no celular frio, três
runs intercaladas por valor, tudo o resto fixo. `vereditoMedicaoBatch`
só troca com mediana pelo menos 10% melhor, dispersão até 10%, sem
erro e retry no máximo 1; empate mantém o atual e 32 vence 64 dentro
do ruído. Troca vira sugestão para aprovação dele.
Falta: memória, calor, GPU útil, threads e hash do GGUF fixado —
todos NÃO MEDIDOS ou nomeados, nunca inventados.

### Passo 5 — Publicar com prova e link direto (itens 48–56)
Muse sempre corrige e testa o CI sem esperar cobrança. Publicação
em partes coordenadas, intermediárias com `[skip ci]`, `versao.txt`
por último, versão remota conferida e Actions/Pages verdes no mesmo
commit final — ou nomeados NÃO PROVADOS. Link direto tocável na
mesma mensagem: Tradutor, jogo, Swarm, Forja e diário. Ticket entra
na hora, todos contados mais novos primeiro, medições já enviadas
nunca repedidas, campo já feito nunca cobrado de novo. Publicar só
com aprovação dele; aprovação ampla não é prova de campo.

### Passo 6 — IA externa sem metade (itens 57–69)
Cada pergunta é autossuficiente, como se a outra IA não lembrasse de
nada: estado medido, circuito ASCII, árvore de arquivos, contratos,
falhas e critério numérico antes de rodar. Resposta lida inteira,
autora certa em cada crédito — Grok é Grok, Claude Code é Claude
Code, Nemotron é Nemotron. Catorze níveis são análise completa
respondendo como fazer o site funcionar, nunca resumo temático.
Menu lido até o último item. É Muse, nunca música; Qwen, nunca Wem;
hook conversacional, não Hulk. Diário com entrada própria para cada
colagem, desde o começo, contando a história do projeto.

### Passo 7 — Segurança, licença e privacidade (itens 70–77)
Sanitizar código, documentos, logs, tickets, cápsulas e pacotes
antes de publicar. Chave da pessoa fica no aparelho dela. Cada peça
conferida em licença de código e pesos, tamanho e prova antes de
usar; sem licença, só ideia reimplementada com crédito. AGPL sem
venda, manifesto como anexo ético aguardando aprovação final dele.
Feedback de erro provado vai à dona do produto pelo canal oficial,
sem dado sensível e sem fingir enviado. Atribuição a pessoa nomeada
só com documento que prove. Link de capítulo colado funciona, sem
trava inventada e sem furar login, paywall ou CAPTCHA. Documento da
ONG: original intacto com hash e cadeia de custódia, tradução como
derivado marcado, revisão humana antes de decisão ou publicação.

### Passo 8 — Cuidado com Gustavo e com o aparelho (itens 78–83)
Campo só com ele bem e celular frio, sem cobrar silêncio nem teste
com aparelho quente. Guardado retoma sem refazer: Retomar a tradução.
Morte súbita falsa nunca; estado em andamento nomeado. Música sempre,
nunca refém. Português simples e completo, uma coisa de cada vez no
título, próximo botão ou texto exato, link tocável. Decisão dele
nunca registrada sem ele dar.

### Passo 9 — Secundárias na ordem dele (itens 84–95)
Sala de Agentes pausada, TV Tropes só na salinha com Mythic,
carrodogolpe e Fix My Code secundários, Planeta Mangá depois do
motor provado, voz e transcrição livres a investigar, pós e Moodle
acompanhados, relatório de direitos humanos só com fatos dele,
avatar como Musi mesmo, estudo pelo método dele com LIDO e NÃO LIDO
honestos, peça mandada conferida antes de usar. Nada reabre sozinho:
Tradutor primeiro até ele mandar retomar.

## Os 95 itens, um por um

| # | Item | Estado honesto | Prova ou próximo passo |
|---|---|---|---|
| 1 | Publicado tratado como funcionando | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 2 | CI local verde tratado como prova | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 3 | Mock verde tratado como campo | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 4 | Resumo tratado como resposta completa | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 5 | Sugestão externa tratada como correção | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 6 | Triagem tratada como fechamento de ticket | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 7 | Botão ligado tratado como trabalhou | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 8 | Log por balão tratado como página limpa | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 9 | Anúncio antes da prova | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 10 | Número sem instrumento | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 11 | Trava inventada apresentada como regra | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 12 | Recusa genérica no lugar de trabalho | REGRA EM VIGOR | estados separados; prova contínua, não fecha por decreto |
| 13 | Caixa da visão deslocada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 14 | Formato da caixa fora do treinado | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 15 | Escala do redimensionamento não logada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 16 | Detecção faltando textos | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 17 | Categoria misturada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 18 | Balões conectados agrupados | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 19 | Balão aberto não detectado | AGUARDANDO/AUDITAR | fonte, licença e autoria conferidas antes de usar |
| 20 | Código reconstruído tratado como lido | AGUARDANDO/AUDITAR | fonte, licença e autoria conferidas antes de usar |
| 21 | Ordem de leitura e painel | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 22 | Região fraca sumindo | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 23 | Máscara com margem fixa | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 24 | Caixa branca apagando arte | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 25 | Contorno do balão tocado | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 26 | Japonês vivo vertical e lateral | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 27 | Balão vazio e duplicado | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 28 | Texto fora, cortado e sobre arte | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 29 | Onomatopeia sem política registrada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 30 | SFX na língua errada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 31 | Fonte e legibilidade | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 32 | Diagramação de livro | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 33 | Qwen morto sem erro gravado | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 34 | Qwen recarregando a cada tradução | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 35 | Saída cortada sem conferência | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 36 | Lote grande demais e contexto estourado | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 37 | Dois motores residentes | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 38 | Motor sem chamada disparada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 39 | Velocidade prometida sem número | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 40 | GPU anunciada sem prova útil | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 41 | Threads anunciadas sem isolamento | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 42 | Temperatura sem instrumento | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 43 | Hash do modelo pulado | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 44 | OCR de reserva dizendo que não há texto | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 45 | Visão falhando sem próxima rota nomeada | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 46 | Metadado vazando para a página | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 47 | Aparelho registrado como desktop | TESTADO LOCAL / CAMPO NÃO PROVADO | correção local com teste; página real decide |
| 48 | CI do GitHub não provado no mesmo commit | ABERTO NOMEADO | reconferir/recontar/investigar; sem fingir |
| 49 | CI disparando em árvore incompleta | REGRA/LOCAL | CI, link e ticket com prova no mesmo commit/contagem completa |
| 50 | Permissão de workflows pendente | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 51 | Contagem parcial de tickets | ABERTO NOMEADO | reconferir/recontar/investigar; sem fingir |
| 52 | Ticket acumulando | REGRA/LOCAL | CI, link e ticket com prova no mesmo commit/contagem completa |
| 53 | Link direto cobrado | REGRA/LOCAL | CI, link e ticket com prova no mesmo commit/contagem completa |
| 54 | Campo já feito cobrado de novo | REGRA/LOCAL | CI, link e ticket com prova no mesmo commit/contagem completa |
| 55 | Publicar sem aprovação ou aprovar por ele | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 56 | Rollback e versão sem conferência remota | REGRA/LOCAL | CI, link e ticket com prova no mesmo commit/contagem completa |
| 57 | Resposta externa lida pela metade | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 58 | Alimentação incompleta da IA externa | AGUARDANDO/AUDITAR | fonte, licença e autoria conferidas antes de usar |
| 59 | Cápsula incompleta | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 60 | Catorze níveis virando resumo temático | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 61 | Autoria confundida | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 62 | Diário incompleto | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 63 | Roadmap parado | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 64 | Critério sem denominador | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 65 | Menu lido só no começo | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 66 | Nome ouvido errado | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 67 | Loop lock e eco | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 68 | Pergunta externa repetindo patch já dado | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 69 | Limite de IA externa tratado como fato | REGRA/LOCAL | pergunta autossuficiente, diário por colagem, autora certa |
| 70 | Nome completo em lugar errado | REGRA/LOCAL | sanitização e licença conferidas a cada entrega |
| 71 | Mangá dele vazando | REGRA/LOCAL | sanitização e licença conferidas a cada entrega |
| 72 | Chave e segredo | REGRA/LOCAL | sanitização e licença conferidas a cada entrega |
| 73 | Licença de cada peça | REGRA/LOCAL | sanitização e licença conferidas a cada entrega |
| 74 | AGPL e venda | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 75 | Feedback às donas dos produtos | AGUARDANDO/AUDITAR | fonte, licença e autoria conferidas antes de usar |
| 76 | Atribuição sem documento | REGRA/LOCAL | sanitização e licença conferidas a cada entrega |
| 77 | Link de capítulo e trava de copyright | REGRA/LOCAL | sanitização e licença conferidas a cada entrega |
| 78 | Teste com celular quente ou ele mal | REGRA EM VIGOR | cuidado com ele e com o aparelho primeiro |
| 79 | Guardado recomeçando do zero | REGRA EM VIGOR | cuidado com ele e com o aparelho primeiro |
| 80 | Morte súbita falsa | REGRA EM VIGOR | cuidado com ele e com o aparelho primeiro |
| 81 | Música como refém | REGRA EM VIGOR | cuidado com ele e com o aparelho primeiro |
| 82 | Parede de texto e detalhe técnico complicado | REGRA EM VIGOR | cuidado com ele e com o aparelho primeiro |
| 83 | Decisão dele registrada sem ele dar | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 84 | Sala de Agentes entregue sem funcionar na mão dele | PAUSADO/ACOMPANHAR | secundário por ordem dele; não reabrir sozinho |
| 85 | TV Tropes no lugar errado | PAUSADO/ACOMPANHAR | secundário por ordem dele; não reabrir sozinho |
| 86 | carrodogolpe sem campo | PAUSADO/ACOMPANHAR | secundário por ordem dele; não reabrir sozinho |
| 87 | Fix My Code sem prova com desconhecido | PAUSADO/ACOMPANHAR | secundário por ordem dele; não reabrir sozinho |
| 88 | Troca de voz e transcrição | ABERTO NOMEADO | reconferir/recontar/investigar; sem fingir |
| 89 | Planeta Mangá antes do motor | PAUSADO/ACOMPANHAR | secundário por ordem dele; não reabrir sozinho |
| 90 | Pós e Moodle | PAUSADO/ACOMPANHAR | secundário por ordem dele; não reabrir sozinho |
| 91 | Relatório de direitos humanos incompleto | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 92 | E-mail e contato sem destino | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 93 | Avatar trocado sem ele querer | DECISÃO DE GUSTAVO | só ele decide; Muse não registra por ele |
| 94 | Estudo pela metade | AGUARDANDO/AUDITAR | fonte, licença e autoria conferidas antes de usar |
| 95 | Peça mandada sem conferir | AGUARDANDO/AUDITAR | fonte, licença e autoria conferidas antes de usar |

## Como o projeto termina

1. Publicar a v1.2.60 aprovada e provar remoto, Actions e Pages no
   mesmo commit, com links diretos na mesma mensagem.
2. Uma página real começo-fim, Gustavo bem e celular frio, com os
   critérios definidos antes: detecção por categoria, centro médio
   até 12 px e máximo até 20 px na resolução original, cobertura da
   letra pelo menos 95%, resíduo japonês zero fora de onomatopeia
   mantida, contorno diferença zero, toda onomatopeia com política
   e legenda numerada, log completo nomeando quem trabalhou.
3. Capítulo em lotes com respiro, checkpoint e Retomar sem refazer.
4. Medir ms por balão, memória e calor com instrumento; sem
   instrumento, NÃO MEDIDO.
5. Fechar ticket só com correção, prova e palavra de Gustavo.
   nenhum ticket fechado pela IA, em nenhuma rodada.

Enquanto qualquer passo acima não tiver prova, o estado é o nomeado
nesta tabela: escrito, testado local, publicado ou NÃO PROVADO —
nunca pronto por anúncio.

## Atualização 25/12 11:55 — gargalos, sessão externa e diário

Três respostas externas de **autoria externa não nomeada** foram
auditadas contra o código, sem repetir truncamento como fato:

- **Gargalos consolidados:** o que importa é o motivo de nota e de
  preservado por categoria. `matrizGargalos` monta categoria ×
  destino final (pintado, nota, preservado) e barra **motivo de nota**
  ou preservado faltando. Caixa deslocada, legenda sem destino
  próprio e onomatopeia sem política aparecem como motivo nomeado,
  nunca somem na média. Tickets seguem registro, não prova; a
  recontagem completa registrada no diário é 127 abertos e #185 o
  mais novo, nenhum fechado pela IA.
- **Hash e estudo no G15:** medição de Qwen sem bytes, hash,
  contexto e quantização é **arquivo não identificado** e não conta
  como prova. Com identificação, o registro guarda ms por balão e
  aceitos/total; no campo de 25/12 o Qwen foi **Qwen 8/8**.
- **Sessão cortada A5:** protocolo de honestidade auditando A1-A4;
  parte cortada ou declarada lida sem total lido **truncado não avança**
  o contador. `auditarSessaoExterna` para na primeira parte truncada
  e nomeia a falha, sem transformar impossível declarado em fato.
- **Diário e proposta cortada:** proposta externa cortada entra no
  diário como truncada, com autoria externa não nomeada, e não vira
  decisão nem prova. A **v1.2.60 publicada** no remoto segue estado
  publicado, nunca campo provado; página limpa continua NÃO PROVADA.

## Auditoria de tickets A1-A10 — formulário

Cada ticket auditado pelo mesmo formulário, eixo presente ou
faltante nomeado, sem fingir completo: **A1** campo frio (sim ou não
declarado), **A2** páginas e **total atual** de tickets, **A3** hash
do modelo ou não-fixado nomeado, **A4** tempos medidos, **A5**
labels, **A6** relato de quem mediu, **A7** checkpoint, **A8**
**throttle** ou não-medido nomeado, **A9** **formato da caixa**
recebido, **A10** **correção e prova** com estado honesto.
`auditarTicketA1A10` devolve os faltantes eixo a eixo e nunca fecha
ticket: ticket é registro, fechamento só com correção, prova e
palavra de Gustavo.

## DIAG do aparelho — Moto G15 explícito, medir o não medido

Gustavo corrigiu: não medido tem que estar medido. O **DIAG** nomeia
o aparelho (**Moto G15**, Helio G81 Extreme, Mali-G52 MC2, 4 GB), a
origem do dado (campo, ZIP, sintético ou local) e instrumenta
**tempo de motor**, OCR, desenho, página e balão em ms, cada um
medido ou null nomeado na lista de faltantes. Calor, pressão e
**throttle** sem instrumento ficam nao-medido nomeados, **sem inventar temperatura**:
página JavaScript não lê temperatura do aparelho, então
`temperaturaC` é null até existir instrumento de verdade. Bateria,
tarefas longas e heap acompanham quando medidos, heap nunca vira
RAM total. `diagAparelhoG15` devolve o que falta medir, para a
próxima rodada medir em vez de repetir não-medido.

## Pacote externo de 14 correções

Pacote de correção só é auditável com as **14 correções** presentes:
formulário A1-A10, páginas, hash, tempos, **etiquetas**, relato,
versão, checkpoint, throttle, **aparelho**, formato, motivo,
**categoria e legenda**. `pacoteCorrecoes14` nomeia cada faltante e
não fecha ticket: pacote completo é registro auditável, prova de
campo continua sendo página real com Gustavo bem e celular frio.

## 14 gargalos com veredito por eixo

Veredito não é opinião: cada um dos **14 gargalos** tem critério
definido antes de rodar — contorno diferença zero, cobertura da
letra pelo menos 95%, centro médio até 12 px e máximo até 20 px,
resíduo japonês zero fora de onomatopeia mantida, categoria com
mínimo de 5 itens ou não-medido, legenda numerada, **fixture**
sintética nomeada, **custo e tokens** registrados sem inventar,
hash identificado ou não-fixado nomeado, formulário A1-A10,
tickets contados por inteiro e **custódia** com hash e cadeia para
documento da ONG. `vereditoGargalos14` nomeia cada eixo fora do
critério e nunca fecha ticket.
