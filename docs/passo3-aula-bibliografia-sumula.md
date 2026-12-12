# Passo 3 — aula, bibliografia e súmula (boot enxuto, 1.1.193)

Documento de estudo do projeto, escrito para aluno e professor
conferirem sem depender da conversa com IA. Regra: fato só com
arquivo/linha ou documento oficial; hipótese marcada; "não lido" e
"o documento não diz" escritos sem vergonha. Nada aqui prova calor,
causa do ticket #66, economia de fichinha ou livro grande fechando.

## Aula em uma página

1. **Núcleo de missão** é o caminho de um botão: abrir o arquivo da
   pessoa, escolher língua, chave própria ou modo restrito/local,
   traduzir uma unidade por vez, gravar com confirmação, Retomar sem
   regastar, baixar o PDF selecionável e, se quebrar, ticket.
2. **Carga descartável** é tudo que não precisa nascer com a tela:
   modelo local, catálogos gigantes, música/fundo, P2P, demos,
   estatísticas. Esconder com `hidden` não basta: se o módulo entra
   em `import` estático no topo, o celular baixa e analisa no boot.
   Extra certo entra por `import()` no toque da pessoa.
3. **Flag desligada por padrão** (`tr_nucleo_v2`, ligada por
   `?nucleo=1`): desligada, comportamento anterior; ligada, boot
   enxuto. A flag nunca desliga pending, confirmação após gravar,
   Retomar nem livro restrito no aparelho. Ligar/desligar nunca apaga
   livro, progresso, chave ou modelo.
4. **Estado fora do DOM preguiçoso:** escolha guardada da pessoa
   (ex.: modelo local ligado e qual modelo) mora em variável de
   estado e no guardado, não só no checkbox que ainda não montou.
   Montar UI não é gesto da pessoa: não dispara salvamento antes do
   Retomar, senão o boot sobrescreve o progresso guardado.
5. **Versão sem mistura:** loader sem timestamp aleatório; retry na
   mesma versão e reload uma vez só com guarda, porque campo real já
   mostrou tela morta por skew de cache (ticket #31 e campo 22:08).
6. **Uma mudança por vez:** reorganizar não é reescrever tudo.
   Vermelho → verde, CI local, publicar, campo frio no moto g15,
   pessoa de fora sem ajuda. Sem benchmark queimando o celular e
   sem teste com aparelho quente.

## O que mudou na 1.1.193 (fato, código)

- `assets/basico.js`: `modelo-local.js` saiu do import estático do
  topo e carrega sob demanda, versionado, com retry após erro.
- Flag `tr_nucleo_v2` desligada por padrão; botão do modelo local
  continua visível; com a flag ligada, as opções só carregam no
  toque e nada baixa sem confirmar tamanho.
- Estado da escolha local fora do DOM; Retomar não apaga a escolha.
- `index.html`: loader sem `?r=Date.now()`; retry `&retry=1` na
  mesma versão; reload uma vez só com guarda.
- Teste novo: `tests/passo3-boot-nucleo-11193.test.mjs`
  (vermelho antes, verde depois).

## Bibliografia oficial — o que prova e o que nunca prova

| Fonte | O que prova | O que nunca prova |
|---|---|---|
| Chrome for Developers, Page Lifecycle API | Aba pode ser congelada/descartada; gravar estado ao esconder (`visibilitychange`); `unload` é desaconselhado | Causa do #66 neste aparelho; limite térmico do moto g15 |
| MDN, Storage quotas and eviction criteria | Armazenamento tem cota, pode falhar e ser despejado; `persist()` é pedido, não garantia | Que progresso/chave/modelo voltam sempre |
| Android Developers, Processes and app lifecycle | Android mata processo por importância/memória; morte pode parecer crash | Que foi isso no #66, sem log do aparelho |
| W3C Service Workers; MDN Cache | Service worker/cache têm ciclo próprio; trocar controlador no meio pode misturar versão | Cabeçalho exato do GitHub Pages hoje |
| IETF RFC 9111, HTTP Caching | Regras de cache HTTP e revalidação | Política real da CDN do Pages para cada arquivo |
| GitHub Docs, GitHub Pages | Hospedagem estática, limites do serviço | ALPN/QUIC/cache exato servido ao moto g15 |
| Motorola Brasil, moto g15 | 4 GB de RAM física + RAM Boost virtual, bateria e tela do modelo | Limite térmico, throttling ou garantia de OCR/modelo local |
| GNU AGPL-3.0 (FSF) | Licença do código e deveres em rede | Validade jurídica de tradução juramentada |

Livros e artigos entram do mesmo jeito: a pessoa coloca o arquivo
dela (livro, artigo, mangá, legenda), o site traduz no aparelho com
a chave dela ou modelo local, e a bibliografia acima é a referência
de engenharia — nenhum livro protegido é distribuído pelo site e
livro restrito nunca sai do aparelho.

## Súmula (decisões que valem)

1. Caminho A: navegador, AGPL, sem servidor nosso, sem venda,
   livro no aparelho, chave própria ou modelo local.
2. Estável é canal decidido pelo Gustavo, não validação Android.
3. Pending nunca some nem subtrai; missing nunca é sucesso.
4. Confirmação só depois de gravar; Retomar exato sem repetir
   pedido já solicitado.
5. Extra pesado só no toque, atrás de flag, com erro honesto.
6. Sem número inventado de temperatura, tempo, bateria, custo ou
   desempenho. Campo frio decide; aparelho quente, para.

## Depois de funcionando: aba Aprender com o livro

A aba/seção "Aprender com o livro" já existe em
`funcionalidades.html` e o grafo fica no aparelho
(`tradutor-aprender`). Melhorar depois que a 1.1.193 estiver
funcionando em campo, nesta ordem, uma mudança por vez:

1. Abrir o aprendizado a partir do livro já traduzido/guardado, sem
   reenviar o livro e sem gastar fichinha para montar a tela.
2. Perguntas só com citação do trecho (página/parte), para a pessoa
   conferir no original; sem citação, a resposta diz "não achei".
3. Progresso por capítulo guardado no aparelho, continuar de onde
   parou, apagar o aprendizado sem apagar o livro/progresso.
4. Revisão espaçada simples e acessível (texto grande, um passo
   por vez), sem ranking, sem vergonha, sem notificação compulsiva.
5. Só então medir com pessoa de fora, aparelho frio, gasto mínimo.

Nada disso entra na 1.1.193 além deste registro: primeiro a estável
funcionar, depois a aba melhora.

## Assistente pessoal do livro (pedido do Gustavo, 12/12/2026)

Depois de funcionando: ouvir o livro e conversar com o livro como
assistente pessoal, com a chave de API da própria pessoa, agente à
escolha dela e um momento especial de leitura — sem virar cobrança,
sem mandar livro restrito para fora, sem gastar fichinha sem teto e
confirmação. Desenho honesto: audiolivro/leitura em voz alta do
trecho guardado no aparelho; conversa só sobre trechos citados
(página/parte), com o agente escolhido entre as madames/chave dela
ou modelo local já baixado; "momento especial" é a pessoa escolher
quando parar, ouvir de novo e marcar o trecho, com progresso
guardado no aparelho. Nada disso promete que a IA entendeu o livro:
sem citação do trecho, a resposta diz "não achei".
