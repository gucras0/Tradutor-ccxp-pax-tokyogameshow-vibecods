# Estudo: multithreading no Moto G15 / Helio G81 — processar melhor sem travar nem esquentar

Entrada de estudo pedida pelo Gustavo em 24/12/2026: juntar documentação e estudos legais (SciELO e fontes abertas/oficiais; Sci-Hub pirata não foi usado) e manutenção de celular indiana, japonesa e chinesa para entender o multithreading do aparelho e processar melhor, com rigor de engenharia. Fato, sugestão e não provado ficam separados. Nenhum número de desempenho do aparelho é inventado: sem medição no Moto G15, é NÃO MEDIDO.

## O aparelho, pelo fabricante (LIDO)

A MediaTek descreve o Helio G81 como octa-core heterogêneo: dois Cortex-A75 de desempenho até 2 GHz e seis Cortex-A55 de eficiência (o texto introdutório diz até 1,8 GHz; a tabela de especificações diz 1,7 GHz — divergência da própria página, registrada sem escolher um número como verdade do aparelho do Gustavo), GPU Arm Mali-G52 MC2 até 820 MHz, memória LPDDR4x até 8 GB na plataforma (o aparelho dele tem 4 GB) e armazenamento eMMC 5.1. O HyperEngine faz gestão dinâmica de CPU, GPU e memória conforme medições de energia, calor e uso. Fonte LIDA: https://www.mediatek.com/products/smartphones/mediatek-helio-g81

Leitura de engenharia: oito núcleos não são oito iguais. Dois núcleos grandes sustentam trabalho pesado curto; seis pequenos sustentam trabalho leve e fundo. Jogar oito fios pesados no modelo local compete com navegador, sistema, GPU e calor ao mesmo tempo — a conta certa não é "usar tudo", é usar o orçamento térmico e de memória sem estourar.

A Arm descreve a Mali-G52 como GPU Bifrost de segunda geração mainstream, com motores de execução mais largos e configurações de 1 a 6 núcleos dual-pixel; a configuração MC2 é a de dois núcleos. Fonte: resultado de busca da página oficial de suporte da Arm LIDO em trecho; página integral NÃO LIDA: https://support.arm.com/compute-ip/mali-g52

## Por que o motor local roda com um fio hoje (LIDO)

Threads WebAssembly precisam de `SharedArrayBuffer`, que o navegador só entrega em contexto cross-origin isolated: cabeçalhos `Cross-Origin-Opener-Policy: same-origin` e `Cross-Origin-Embedder-Policy: require-corp` no documento principal, com recursos cross-origin optando por CORP/CORS. Dá para conferir em `self.crossOriginIsolated`. Fonte LIDA: https://web.dev/articles/coop-coep

O GitHub Pages não serve cabeçalhos HTTP personalizados, então COOP/COEP não chegam pelo servidor atual. Isso já estava anotado no código real (`perfilContextoBaixo` em `assets/modelo-local.js`: multi-thread só com crossOriginIsolated, senão single-thread honesto). Fontes de terceiros sobre a limitação do Pages foram lidas em resultado de busca; documentação oficial do GitHub sobre cabeçalhos personalizados no Pages NÃO LIDA nesta rodada (ausência de mecanismo documentado relatada por terceiros, não prova oficial).

O wllama (ligação WebAssembly do llama.cpp) decide threads em tempo de execução: se há `SharedArrayBuffer` e atomics de wasm, o pool de pthreads recebe o número desejado (padrão `hardwareConcurrency / 2`); se não há memória compartilhada, o pool é zero e cai para um fio. A documentação avisa para nunca aumentar o pool acima de `n_threads` do threadpool ggml, porque um worker novo não começa enquanto o fio wasm espera e trava. Fonte LIDA (README-dev da versão 4.0.0; o projeto usa 4.1.0 pinado, diferença nomeada): https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/README-dev.md

A API `LoadModelParams` do wllama expõe `n_threads`, mas não expõe `n_threads_batch` (só existe para modelo especulativo). Fonte LIDA: https://github.ngxson.com/wllama/docs/interfaces/LoadModelParams.html

No código real, `assets/qwen-gguf-worker.js` carrega com `n_threads: 1`, `n_ctx: 512`, `n_batch: 64`, `n_ubatch: 64`, KV q8_0, um paralelo, sem batching contínuo, GPU parcial de 4 camadas quando há adapter/device WebGPU e fallback CPU nomeado. Ou seja: hoje o limite de um fio é ao mesmo tempo escolha de segurança e consequência do Pages sem isolamento. Ligar mais fios sem isolamento não funciona; fingir que ligou seria mentira de log.

## Melhorias seguras aplicadas nesta rodada

`planoThreadsMotorLocal` em `assets/modelo-local.js` decide os fios do motor local a partir de fatos conferíveis, sem chute:

- Sem cross-origin isolation ou sem `SharedArrayBuffer`: um fio, motivo nomeado `single-thread-honesto-sem-coop-coep-ou-sharedarraybuffer`. É o caso do GitHub Pages hoje; nada muda no aparelho agora, e o log diz a verdade.
- Com isolamento e memória compartilhada, em Android ou aparelho fraco (até 4 GB): no máximo dois fios — os dois núcleos grandes do Helio G81 — sem acordar os seis pequenos para o modelo, sem competir com o pool de workers pesados (teto Android 2 já existente) e sem estourar o orçamento térmico de uma vez.
- Com pressão medida (muitas tarefas longas ou lote lento): volta para um fio, motivo nomeado. Calor sem instrumento continua nulo, nunca inventado.
- Fora de Android e com memória folgada: teto conservador de quatro fios, ainda abaixo de `hardwareConcurrency / 2` em máquinas grandes, porque a parte serial e a contenção limitam o ganho.

O worker do Qwen GGUF passa a usar esse plano e registra no log `n_threads`, isolamento, memória compartilhada e motivo. Se um dia o site morar num hospedeiro com COOP/COEP (ou service worker de isolamento auditado), o motor ganha dois fios sozinho, sem nova versão; no Pages, continua um fio honesto. Ganho de velocidade NÃO MEDIDO: só o campo no aparelho, frio, com tok/s e pior página, pode provar.

## Fila, contenção e lei de Amdahl (LIDO em trecho)

Material da IBM sobre desempenho (WebSphere Performance Cookbook) lembra que o ganho de paralelismo é limitado pela parte serial do trabalho e que, saturado o pool, forma fila e o tempo de resposta sobe em taco de hóquei. Fonte lida em resultado de busca; texto integral NÃO LIDO: https://publib.boulder.ibm.com/httpserv/cookbook/Cookbook_General-Statistics.html

Aplicado ao Tradutor: detecção, plano da página, máscara, reconstrução, lettering e QC têm partes seriais e dependentes; paralelizar região sem congelar geometria só multiplica defeito. O desenho vigente já respeita isso: página como cena, plano único, pool de regiões 8–12 adaptativo cedendo a thread principal, lanes nomeadas com teto Android 2, um motor residente por vez, rascunho sai da residência e residente revisa com contexto fechado e teto total. Mais fios no modelo não substituem esse desenho; no máximo aceleram prefill/decode dentro dele.

## Tarefas longas e thread principal (LIDO)

Tarefa acima de 50 ms na thread principal é tarefa longa; quebrar em pedaços cedendo com `scheduler.yield()` (com fallback) deixa o navegador responder ao toque e pintar entre pedaços. Fonte LIDA: https://web.dev/articles/optimize-long-tasks

O código real já cede entre chunks do pool de regiões (`cederThreadPrincipal` com scheduler.yield, requestIdleCallback e setTimeout) e registra tarefas longas nas medições do aparelho. O campo já mostrou 420 tarefas longas somando cerca de 125 s numa sessão; isso é medição de campo registrada, não promessa de conserto. A regra continua: trabalho pesado em worker, thread principal só para interface, log e progresso verdadeiro.

## Calor e throttling (LIDO)

A documentação Android diz que aparelho só sustenta desempenho alto por tempo limitado antes do throttling térmico, e recomenda monitorar o estado térmico e reduzir a carga antes de esquentar: menos fios de worker, afinidade para núcleos pequenos, menos fidelidade de GPU. A Thermal API nativa expõe headroom e status, mas o navegador não entrega essa leitura à página; no Tradutor, temperatura continua NÃO MEDIDA/nula, e o respiro térmico usa sinais medidos que existem (tarefas longas, tempo de lote, heap). Fonte LIDA: https://developer.android.com/games/optimize/adpf/thermal

Manutenção indiana, japonesa e chinesa (resultados de busca lidos em trecho; textos integrais NÃO LIDOS) converge no mesmo ponto físico: celular não tem ventilador, o calor sai pela carcaça; carregar usando pesado, sol direto, capinha grossa e sinal fraco aquecem; throttling é proteção, não defeito; nunca geladeira/freezer (condensação), nunca furar proteção térmica, bateria inchada é serviço, não teste. Fontes em trecho: https://www.itechguides.com/phone-running-hot-which-fixes-help-prevent-performance-slowdowns/ (inglês, contexto indiano de manutenção), https://kikuchi-repair.jp/column/2026/06/03/%e3%82%b9%e3%83%9e%e3%83%9b%e3%82%84%e3%83%91%e3%82%bd%e3%82%b3%e3%83%b3%e3%81%8c%e7%86%b1%e3%81%81%e3%81%84%e3%80%81%e5%a4%8f%e3%81%ae%e7%86%b1%e6%9a%b4%e8%b5%b0%e3%83%bb%e9%ab%99%e6%b8%a9%e3%83%88%e3%83%a9/ (japonês, oficina de reparo) e https://www.laur.cn/news/dzsbfrfthkdzdgjsjrrttcdrdsrfsdjsjgsjzxdzsbgrjjfabnzdzshdjwff.html (chinês, dissipação e materiais térmicos). Nenhuma recomendação de abrir o aparelho entra no produto; reparo é decisão e risco do dono, com garantia e bateria em jogo. A página de reparo do Moto G15 no iFixit foi vista em resultado de busca (modelo base separado do G15 Power, bateria 5200 mAh); guia integral NÃO LIDO: https://www.ifixit.com/Device/Moto_G15

## Transformer e tradução (SciELO, LIDO em trecho)

Artigo SciELO de Pimentel e Pires treina e analisa modelo de tradução automática baseado em Transformer com corpus especializado inglês-francês e compara com tradutor comercial, com erros de adequação terminológica nos dois. Lição para o Tradutor: corpus e glossário da obra mandam no termo; modelo pequeno sem contexto erra adequação, por isso glossário travado, contexto da página e revisão existem. Resumo e trechos LIDOS; artigo integral já era o único integral do estudo SciELO anterior, sem reler nesta rodada: https://www.scielo.br/j/tl/a/zgbYrQ7BRcZ9KNgthJDqQ3j/?lang=pt&format=pdf&ilang=pt_BR

## O que fica NÃO PROVADO

Velocidade com dois fios, temperatura real, uso de GPU além de camadas/total e tok/s quando há usage, comportamento em hospedeiro com COOP/COEP, service worker de isolamento no Pages (sugestão de terceiros, não adotada sem auditoria de licença, recarregamento e recursos cross-origin), e qualquer ganho de manutenção física. Campo só com Gustavo bem e celular frio, sem limpar guardado, chaves, cache ou modelo. Nenhum ticket fechado nesta rodada/pela IA; Gustavo decide.
