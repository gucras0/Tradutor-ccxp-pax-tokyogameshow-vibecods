# Computador quântico no Tradutor e na Sala — revisão aprofundada e suporte opcional

Data: 16/12/2026  
Regra: sem fingir. LIDO é página oficial aberta e conferida nesta rodada. Resumo de busca não é artigo integral lido. Experimento desligado não é promessa.

## Resumo em português simples

As APIs de IA que o Tradutor e a Sala usam hoje são serviços clássicos: modelos rodando em servidores comuns, com GPU/CPU, cobrando por token, saldo, cota ou limite de velocidade. Elas não são computadores quânticos.

O Google tem computador quântico real e uma API chamada Quantum Engine. Mas ela não é uma chave pública para colar no navegador e traduzir livro. A documentação oficial diz que o acesso ao hardware é restrito a grupo aprovado, normalmente com patrocinador do Google, projeto no Google Cloud e lista aprovada. O cliente suportado é o Cirq em Python, pela classe `cirq_google.Engine`. Portanto, “ler a API e enfiar no aplicativo” só funciona de um jeito honesto: criar um backend da própria pessoa, em Python com Cirq, e o site falar com esse backend só se a pessoa ligar o experimento.

Foi isso que entrou no código: suporte opcional, desligado por padrão, em Mais opções, para testar uma amostra curta no backend da pessoa. Sem ligar, sem endpoint HTTPS dela, sem confirmação e sem amostra curta, nenhum byte sai. Livro, glossário, chave e texto restrito não entram. Não há promessa de ganho, economia de fichinha, velocidade ou qualidade.

## 1. O que a documentação oficial do Google realmente diz

### 1.1 Quantum Computing Service

A página oficial “Google Quantum Computing Service” diz que o serviço dá acesso ao hardware quântico do Google, que programas escritos em Cirq podem rodar num computador quântico no laboratório de Santa Bárbara, e que o acesso é só para lista aprovada, sem acesso público no momento. O programa é um circuito quântico: portas de um qubit, algumas portas de dois qubits e medição final. Não é prompt, não é chat, não é tradução.

Fonte LIDO: https://quantumai.google/cirq/google/concepts

### 1.2 Acesso e autenticação

A página oficial “Access and authentication” diz que o acesso ao hardware é restrito a grupo aprovado, normalmente em parceria com patrocinador do Google. Precisa conta Google e projeto Google Cloud. Cada usuário precisa estar associado ao projeto, com permissões IAM, e também entrar numa lista aprovada pelo patrocinador. A mesma página diz que, naquele momento, não precisava informação de faturamento para usar o serviço. Isso não significa preço público zero para sempre; significa acesso de pesquisa controlado, sem tabela pública de uso geral encontrada nesta revisão.

Fonte LIDO: https://quantumai.google/cirq/google/access

### 1.3 Quantum Engine API

A página oficial “Quantum Engine API” diz que a API executa circuitos em processador quântico ou simulador e gerencia jobs, programas, reservas e calibrações. Cirq é o único cliente suportado, usando `cirq_google.Engine`. Para outra linguagem, a orientação é contato/proposta/RFC. A página também fala em projeto Google Cloud com API habilitada e faturamento habilitado para credenciais. Há divergência prática entre páginas sobre faturamento; a leitura honesta é: custo e faturamento dependem do acesso aprovado e do projeto, e não foram medidos aqui. Não inventar preço.

Fonte LIDO: https://quantumai.google/cirq/google/engine

### 1.4 Willow Early Access

A página oficial do Willow Early Access diz que selecionados ganham acesso exclusivo a hardware ainda não disponível ao público, com proposta de experimento desenhada para Willow, pessoa dedicada do grupo de pesquisa, viabilidade nos dispositivos atuais e impacto científico. O prazo mostrado era 15/05/2026 e selecionados já tinham sido avisados na página conferida. Isso reforça: hardware é programa de pesquisa, não API pública de produto.

Fonte LIDO: https://quantumai.google/willowearlyaccess

### 1.5 Simulador Cirq/qsim

Cirq e qsim rodam em computador clássico. Simulador pode ser útil para estudar circuito pequeno sem hardware, mas é simulação clássica: consome CPU/memória do aparelho ou servidor e não prova vantagem quântica. A documentação de qsim localizada em busca fala em vetor de estado completo para circuito razoável, cerca de 25 qubits num PC comum ou até 40 em VM forte. Isso é limite de simulação, não capacidade de traduzir livro.

Fonte: busca oficial localizada nesta rodada; NÃO LIDO integral nesta revisão aprofundada.

## 2. Por que computador quântico não traduz livro hoje

Traduzir livro é problema de linguagem, contexto, glossário, diagramação, memória, revisão e custo por token. Modelo de linguagem clássico já faz isso com bilhões de parâmetros e saída longa. Computador quântico atual trabalha com circuito pequeno, ruído, medição probabilística e repetição muitas vezes, os chamados shots. Para usar texto num circuito, é preciso codificar dados clássicos em qubits. Para ler resposta longa, é preciso medir muitas vezes. Entrada grande e saída grande são justamente o ponto fraco.

A literatura de processamento de linguagem quântico, localizada em resumos nesta rodada, trata o campo como emergente, com conjuntos pequenos, hardware ruidoso e comparações muitas vezes contra bases clássicas fracas ou em simulador. Isso não autoriza dizer que QNLP supera Transformer em tradução de livro, guarani, mangá ou diagramação. Artigo integral dessas revisões: NÃO LIDO integral nesta rodada.

Também não há mecanismo provado para “um token traduzir uma página” usando quântico. Token continua sendo unidade de contagem do modelo clássico. Se a chamada vai para Gemini, OpenAI, DeepSeek, SambaNova ou outra API de IA, quem cobra é o provedor clássico, pelo texto que entra e sai. Ligar um experimento quântico ao lado não apaga essa conta.

## 3. Onde poderia entrar como pesquisa, sem promessa

### 3.1 Classificador pequeno de amostra

Um experimento poderia classificar frase curta, por exemplo sentimento, tema ou risco de erro, com circuito variacional pequeno. Isso é pesquisa de QNLP/QML. Para o Tradutor, só faria sentido se vencesse um classificador clássico simples em qualidade, tempo, custo e estabilidade, em teste pareado. Hoje: NÃO PROVADO.

### 3.2 Otimização combinatória pequena

QAOA e algoritmos variacionais tentam otimizar escolhas discretas. No projeto, exemplos imagináveis: escolher ordem de agentes na Sala, montar fila de partes, escolher caixas de diagramação ou resolver conflito pequeno de layout. O problema é que heurística clássica já resolve bem esses tamanhos, e QAOA em hardware ruidoso sofre ruído, platô de gradiente e custo de shots. Hoje: hipótese de pesquisa, NÃO PROVADO.

### 3.3 Amostragem e aleatoriedade

Processador quântico amostra distribuições. Isso poderia virar experimento de sorteio, benchmark ou arte generativa. Não melhora tradução por si só. Aleatoriedade clássica segura já existe no navegador/servidor. Hoje: curiosidade, não necessidade.

### 3.4 Simulação de molécula/material

É onde computador quântico tem caminho científico mais sério. Não é o problema do Tradutor nem da Sala. Se um dia houver módulo de química/material, seria outro produto, com outra prova.

### 3.5 Criptografia e segurança

Computador quântico grande ameaçaria parte da criptografia atual, e criptografia pós-quântica é tema clássico de defesa. Isso não pede ligar Willow no site. Pede acompanhar padrões, HTTPS, não vazar chave e não guardar segredo no navegador além do necessário.

## 4. Suporte que entrou no código

Arquivo: `assets/quantum-experimento.js`  
Teste: `tests/quantum-experimento.test.mjs`  
Tela: Mais opções, seção “Computador quântico (experimento)”.

Comportamento:

1. Nasce desligado.
2. Ligar só habilita campos nesta tela; ainda nada é enviado.
3. Endpoint precisa ser HTTPS do backend da pessoa. HTTP só em localhost.
4. URL com usuário/senha é barrada. Credencial do Google fica no backend, nunca no navegador.
5. Amostra máxima: 500 caracteres digitados pela pessoa. Não lê livro, não lê glossário, não lê chave.
6. Modo restrito/só local/Missão bloqueia no plano do módulo.
7. Antes de enviar, mostra confirmação com custo, tempo, fila, shots e qualidade NÃO MEDIDOS e ganho NÃO PROMETIDO.
8. Cascata obrigatória em código: base clássica na mesma amostra → simulador nomeado clássico → hardware somente com critério de saída atendido em todas as repetições declaradas e acesso aprovado. Sem base, nenhum byte sai; sem cascata completa, hardware não chama rede.
9. Resposta só é aceita com schema próprio, `experimental=true`, `backendType` hardware ou simulator, provider, processor, shots positivos, `quantumRole` apenas `classification-only`, `optimization-only` ou `sampling-only`, `classicalTranslationDeclared=true`, circuito com qubits/profundidade/chave de medição e contagens binárias somando exatamente os shots.
10. Hardware ainda exige `programId`, `jobId`, `resultId`, `calibrationId` e `processorState`, seguindo os objetos Program/Job/Result/Processor/Calibration da Quantum Engine. Schema sozinho não prova que circuito traduziu; por isso tradução atribuída ao circuito é rejeitada.
11. Simulador precisa ser nomeado simulador. Simulador é clássico.
12. Resultado não entra no livro, não fecha ticket, não declara tradução conferida e não substitui o fluxo normal.

Contrato do backend da pessoa:

```json
{
  "schema": "tradutor-quantum-experimento-v1",
  "task": "translation-experiment",
  "text": "The blue door is open.",
  "sourceLanguage": "inglês",
  "targetLanguage": "português brasileiro",
  "experimental": true,
  "promise": "nenhuma",
  "cascadeStage": "simulador-nomeado",
  "baselineRequired": true,
  "quantumRole": "classification-or-optimization-only",
  "classicalTranslationDeclared": true,
  "exitCriterion": "circuito precisa vencer a melhor base classica em todas as repeticoes declaradas; senao fica desligado"
}
```

Resposta aceita:

```json
{
  "schema": "tradutor-quantum-experimento-v1",
  "experimental": true,
  "backendType": "simulator",
  "provider": "backend-da-pessoa",
  "processor": "cirq-simulator",
  "shots": 1000,
  "quantumRole": "classification-only",
  "classicalTranslationDeclared": true,
  "circuit": { "qubits": 4, "depth": 6, "measurementKey": "result" },
  "counts": { "0000": 620, "0001": 380 },
  "jobId": "opcional",
  "translation": "A porta azul está aberta.",
  "usage": null
}
```

`usage: null` significa desconhecido. Nunca zero fingido.

## 5. Como seria o backend Cirq da pessoa

O backend roda fora do GitHub Pages, num servidor ou máquina da pessoa, com Python, Cirq e, se tiver acesso aprovado, `cirq_google`. Ele recebe a amostra curta, decide o experimento científico e devolve proveniência. Ele não deve fingir que circuito quântico traduziu se quem traduziu foi modelo clássico; se usar modelo clássico para traduzir e circuito só para classificar/otimizar, precisa declarar isso no desenho do experimento e na resposta futura do contrato.

Esqueleto conceitual, não implantado aqui:

```python
import cirq
# Se, e somente se, a pessoa tiver acesso aprovado:
# import cirq_google
# engine = cirq_google.Engine(project_id="projeto-aprovado")
# sampler = engine.get_sampler(processor_id="processador-aprovado")
# results = sampler.run(circuit, repetitions=1000)
```

Sem acesso aprovado, o caminho honesto é simulador local nomeado simulador, ou não rodar.

## 6. Custo, limite e risco

- Acesso ao hardware Google: restrito, sem fila pública encontrada na documentação oficial conferida.
- Preço público por job/shot: NÃO LIDO/NÃO MEDIDO nesta revisão. Não inventar.
- Job fora de reserva: documentação de conceitos localizada fala em limite de 5 minutos e até 1.500.000 shots em tempos sem reserva. Isso é limite operacional do serviço aprovado, não promessa para usuário comum.
- Fila, calibração, manutenção e reserva podem atrasar. Processador pode estar online, offline ou manutenção.
- Ruído pode mudar resultado entre execuções. Repetir shots custa tempo e, se houver faturamento, dinheiro.
- Enviar amostra para backend da pessoa ainda é envio de texto para fora do aparelho. Não cole livro restrito, documento pessoal, chave ou segredo.
- Backend mal feito pode virar relay aberto, vazar log ou cobrar sem teto. Precisa autenticação própria, teto, log saneado e botão de parar no servidor.
- No celular, simulador quântico local pesado esquenta e gasta bateria. Por isso não entrou simulador no navegador.

## 7. Protocolo para um dia provar ou descartar

Para sair de hipótese, o experimento precisa comparar, na mesma amostra e com gabarito:

1. Base clássica simples: regra, modelo local pequeno ou API já usada.
2. Experimento quântico ou simulador nomeado, com circuito, qubits, profundidade, shots, processador, calibração e job id.
3. Qualidade: acerto, erro semântico, revisão humana e, em guarani, falante competente.
4. Custo total: tempo de parede, fila, shots, token clássico gasto ao redor, dinheiro quando houver, bateria/temperatura se rodar no aparelho.
5. Repetição: mesma amostra várias vezes, porque medição quântica é probabilística.
6. Falha publicada do mesmo jeito que sucesso.
7. Decisão: só entra no fluxo normal se vencer a base clássica em critério declarado antes. Se não vencer, fica experimento desligado ou sai.

Sem esse protocolo, a frase honesta continua: suporte opcional existe, ganho NÃO PROVADO.

## 8. Sala de Agentes

Na Sala, o mesmo raciocínio vale. Agentes conversando por API clássica não viram quânticos porque o nome é Swarm. Um experimento futuro poderia testar escolha de formação, ordem de fala ou benchmark pequeno com otimizador quântico/simulator, sempre desligado, com teto e proveniência. Hoje não entrou na Sala para não misturar com conversa, chave e fichinha. O suporte entregue nesta rodada é no Tradutor, como amostra curta isolada.

## 9. Referências e estado de leitura

| Fonte | Estado |
|---|---|
| Google Quantum AI, Quantum Computing Service, conceitos | LIDO |
| Google Quantum AI, Access and authentication | LIDO |
| Google Quantum AI, Quantum Engine API | LIDO |
| Google Quantum AI, Willow Early Access Program | LIDO |
| Google Research, Willow/correção de erro 2024 | LIDO em revisão anterior; artigo Nature integral NÃO LIDO |
| Cirq/qsim simulador | busca oficial localizada; NÃO LIDO integral nesta rodada |
| Revisões QNLP/QML e IA generativa quântica | resumos/trechos localizados; NÃO LIDO integral |
| Preço público Quantum Engine | NÃO LIDO/NÃO MEDIDO |

## Conclusão

Dá para aplicar como experimento opcional e desligado, com backend da pessoa e proveniência. Não dá para prometer tradução melhor, livro mais barato, token menor ou velocidade. O caminho científico é medir contra base clássica. Até lá, computador quântico no projeto é suporte experimental isolado, não motor de tradução.

DECISAO-GUSTAVO:


## 10. Continuação da leitura oficial e arquitetura em cascata (16/12/2026)

Páginas oficiais relidas nesta rodada: conceitos do Quantum Computing Service, acesso/autenticação e Quantum Engine API. Fatos que entraram no código: programa é circuito enviado à Engine; job roda programa em processador; resultado pertence ao job; processador tem estado online/offline/maintenance; calibração é consultável; fora de reserva, job dura no máximo 5 minutos e até 1.500.000 shots; acesso continua restrito a grupo aprovado com patrocinador, projeto Cloud, IAM e lista aprovada; Cirq/`cirq_google.Engine` continua o cliente suportado. A divergência de faturamento entre páginas permanece registrada sem preço inventado.

Aplicação em cascata, desligada por padrão: primeiro base clássica, depois simulador nomeado, depois hardware aprovado somente se o critério declarado antes vencer em todas as repetições. O experimento de classificação já rodado não atendeu o critério; portanto, pela cascata, ele para antes de hardware e continua desligado, sem promessa. Isso não prova que quântico nunca sirva; prova ausência de ganho naquele teste fraco e sem relação com cota de tradução.
