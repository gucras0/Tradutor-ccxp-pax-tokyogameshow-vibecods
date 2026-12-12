# Todas as questões — resolver (12/12/2026)

Pedido do Gustavo: colocar imediatamente todas as questões no
projeto — equações da NVIDIA vistas com a Grok e as outras IAs,
aula e bibliografia, assistente pessoal do livro, estrutura
sugerida pelo Google IA e Passo 3. Este documento é o resolver:
uma página só, com o que vale, o que é hipótese, o que falta ler
e o próximo passo de cada questão. Sem benchmark queimando o
celular, sem teste com aparelho quente, sem número inventado.

Regra que manda em tudo: fato só com arquivo/linha, documento
oficial ou campo; hipótese marcada; "não lido" e "o documento
não diz" escritos sem vergonha; analogia não é prova; consenso
de IA não é prova; estável é canal decidido pelo Gustavo, não
validação Android.

## 1. Equações (NVIDIA/Nemotron, Grok e as outras IAs)

Equação aqui não é física inventada: é desigualdade de decisão
que o código e o campo conferem. Sem constante medida no
moto g15, nenhum número entra.

1. **Fichinha:** `solicitada = intenção registrada antes do fetch`;
   `desfecho ∈ {ok, erro, 429, abortada, sem-desfecho}`.
   `pending nunca some nem subtrai`; `missing nunca é sucesso`.
   Gasto confirmado só existe com desfecho; pending é
   desconhecido, não zero.
2. **Memória:** `pico ≈ página viva + cópias + Worker + modelo`.
   Orçamento é 4 GB de RAM física do moto g15; RAM Boost é
   virtual sobre armazenamento e não soma como RAM física.
   Uma unidade pesada por vez; página pronta guardada fora da
   RAM até montar a saída.
3. **Tempo:** `tempo = ler + OCR + rede + montar + gravar`.
   API pode paralelizar com teto e várias empresas assumindo;
   trabalho pesado no aparelho é serial com dono, Parar e
   checkpoint. Paralelo sem teto não é economia provada.
4. **Calor (sem sensor):** JavaScript no Chrome não lê
   temperatura nem throttling do moto g15. Sinal honesto é
   `trabalho sem toque > 0 ⇒ investigar defeito nomeado`
   (timer sem dono, ouvinte repetido, redesenho sem mudança,
   Worker vivo após Parar, retry sem teto, animação/música em
   aba escondida). Contador parado não prova repouso se a aba
   congelou; contador andando não prova a causa do calor.
5. **Qualidade:** `erro em campo crítico > 0 ⇒ alerta/recusa`,
   nunca chute silencioso. Campo crítico é número, nome, data,
   moeda, célula de tabela e termo de glossário. Cobertura ×
   acurácia: entregar menos e certo, com humano no meio, vence
   entregar tudo inventado.
6. **Cache/versão:** `programa ≠ estado de missão`. Limpar cache
   HTTP não apaga IndexedDB; limpar "dados do site" pode apagar
   tudo. Trocar versão no meio pode misturar código; ativação
   segura é em ponto seguro/reabertura, nunca apagando livro,
   progresso, pending, chave ou modelo.
7. **Rede (Grok):** ALPN/prioridade são do navegador e do
   servidor; JavaScript só lê o protocolo negociado
   (`nextHopProtocol`) e não força QUIC nem desliga HTTP/2.
   GitHub Pages oficial não diz ALPN, HTTP/2, QUIC, cache,
   query, CDN com hash nem prioridade. Sinal de rede é
   diagnóstico depois da página pronta, nunca antes dela.
8. **NVIDIA/Nemotron:** NIM hospedado é trial, não servidor
   grátis nem padrão; Parse só como olho opt-in, uma página
   pública difícil, gabarito antes, teto 1, parada em erro de
   campo crítico, CORS provado ou erro exato. Livro restrito ou
   pessoal nunca vai para serviço hospedado. Chave exposta em
   chat se revoga e nunca se usa, repete ou guarda; chave nova
   só no campo do site.
9. **Outras IAs:** cada resposta entra separada em fato ×
   hipótese × analogia × invenção proibida × não lido × não
   diz, auditada no código real antes de virar mudança. IA
   externa não manda parar o projeto; Gustavo decide.

Frase proibida sem prova: "a equação garante que não esquenta,
economiza fichinha ou fecha livro de 300 páginas".

## 2. Aula, bibliografia e súmula

Disciplina identificada em fonte oficial: Ciência de Dados,
eletiva da pós-graduação ICTMar (UNIFESP, Instituto do Mar),
André Vizine (convidado) e Fernando Martins, 4 créditos.
Bibliografia básica oficial: Bishop (2006); Goodfellow,
Bengio e Courville (2016, grafado 2017 na página); Géron
(2017). Leitura honesta registrada em
`docs/passo3-aula-bibliografia-sumula.md`: estrutura, capítulos
e conceitos de fontes oficiais/editoras, não leitura integral
dos três livros.

O que cada livro manda no projeto:

- **Bishop:** incerteza e decisão — probabilidade, custo de
  cada erro, opção de recusar, seleção e combinação de
  modelos. No Tradutor, campo crítico incerto vira alerta. Na
  Sala, consenso de IAs não é prova.
- **Goodfellow:** generalização e metodologia — tarefa e
  métrica antes, validação separada, pipeline cedo,
  instrumentar, mudar uma coisa por vez medindo.
- **Géron:** ofício de ponta a ponta — dado representativo,
  teste sem vazamento, precisão/recall, erro por tipo, modelo
  clássico barato antes de rede profunda, checklist de campo.

Síntese que vale: métrica antes de modelo, baseline simples,
incerteza explícita, validação separada, erro por tipo,
mudança incremental medida em campo frio com pessoa de fora.

Livros e artigos entram do mesmo jeito: a pessoa coloca o
arquivo dela, o site traduz no aparelho com a chave dela ou
modelo local; nenhum livro protegido é distribuído pelo site
e livro restrito nunca sai do aparelho.

## 3. Assistente pessoal do livro

Pedido do Gustavo: ouvir o livro e conversar sobre o livro
como assistente pessoal, com a chave de API da própria pessoa,
agente à escolha dela e um momento especial de leitura.

Desenho que vale, depois da estável funcionando em campo, uma
mudança por vez atrás de flag desligada por padrão:

1. Ouvir: leitura em voz alta do trecho já guardado no
   aparelho, parar e continuar de onde parou, sem gastar
   fichinha para montar a tela.
2. Conversar: só sobre trechos citados (página/parte), com o
   agente escolhido entre as madames/chave da pessoa ou modelo
   local já baixado; teto e confirmação antes de gastar; sem
   citação do trecho, a resposta diz "não achei".
3. Momento especial: a pessoa escolhe quando parar, ouvir de
   novo e marcar o trecho; progresso e marcas guardados no
   aparelho, apagáveis sem apagar o livro.
4. Aba Aprender com o livro melhora na mesma ordem: abrir do
   livro guardado sem reenviar, perguntas com citação,
   progresso por capítulo, revisão espaçada simples e
   acessível, sem ranking nem notificação compulsiva.
5. Livro restrito nunca sai do aparelho, nem para o assistente
   hospedado; nesse caso, só modelo local já baixado.

Nada disso promete que a IA entendeu o livro. Sem prova em
campo frio e com pessoa de fora, é desenho, não entrega.

## 4. Estrutura sugerida pelo Google IA

O Google IA primeiro desenhou um SaaS com servidor, banco,
fila, storage, pagamento e assinatura; depois afirmou ter lido
os repositórios e reconheceu o ecossistema real: client-side,
AGPL, GitHub Pages, Sala com várias IAs e modelo local,
Tradutor com Juramentada, Espelho ONU, minuta, hash,
glossário, auditoria local, pool multi-chave, OCR e retomada.
Resposta direta registrada: caminho A.

O que entra da estrutura dele, auditado no código real:

- Inventário da verdade: existe e provado em campo; existe no
  código sem prova no moto g15; existe só como tela/promessa;
  hipótese de IA externa; invenção que sai da tela/README.
- Núcleo de missão × carga descartável: abrir, ler/OCR,
  traduzir com teto, checkpoint, Retomar, montar PDF,
  entregar e ticket mandam; música, capa, demo, catálogo,
  pré-carregamento e telemetria só no toque da pessoa.
- Estado de missão separado do programa; fronteira de rede com
  trava dura do livro restrito; erro visível, sem catch vazio
  nem promessa sem desfecho.
- Plano em ordem: congelar versão/hash, auditar afirmações,
  separar estado, uma mudança por vez no bleeding edge atrás
  de flag, mock sem rede, campo moto g15 frio, pessoa de fora
  sem ajuda, só depois estável.

O que não entra: servidor nosso, banco, fila, storage de
livro, conta, upload, gateway, cobrança, chave nossa,
assinatura ou promessa de fé pública. "Juramentada" é formato
de conferência, não certidão nem ato de TPIC. Hash prova
integridade, não autoria nem tradução certa. Renomear rótulo,
esconder função, música, log ou catálogo é decisão do
Gustavo, não ordem externa.

## 5. Passo 3 (boot enxuto)

Fato na 1.1.193 estável: `modelo-local.js` saiu do import
estático do topo de `assets/basico.js` e carrega sob demanda
atrás da flag `tr_nucleo_v2` desligada por padrão (`?nucleo=1`
liga o boot enxuto); botão continua visível e nada baixa sem
confirmar; estado da escolha local fora do DOM para o Retomar
não apagar dado; loader sem timestamp aleatório, retry na
mesma versão e reload uma vez só com guarda; teste
`tests/passo3-boot-nucleo-11193.test.mjs` vermelho antes e
verde depois; CI local completo verde na publicação.

Limite honesto: estável é canal decidido pelo Gustavo, não
validação Android. Não prova causa do superaquecimento nem do
ticket #66, economia de fichinha, pessoa de fora, modelo
local útil ou livro de ~300 páginas fechando.

Próximo passo, só com aparelho frio e sem empurrar medo, dor,
exaustão ou "chega": abrir a 1.1.193, conferir o rodapé,
Retomar sem regasto e, com `?nucleo=1`, tocar no botão do
modelo local vendo as opções abrirem sem baixar modelo sem
confirmação. Depois desse campo, um extra por vez atrás da
mesma flag: catálogo, música/fundo, P2P, estatísticas e
modos avançados só por `import()` no toque, erro de extra
isolado sem reload do núcleo, silêncio total em repouso sem
apagar timer com dono, limite e desfecho.

## Resolver em uma frase

Uma mudança por vez, atrás de flag desligada, com volta ao
estável sem apagar livro, progresso, pending, chave nem
modelo; flag nunca desliga pending, confirmação de gravação
nem livro restrito no aparelho; campo frio e pessoa de fora
decidem o que vira verdade.
