# Privacidade e LGPD, sem juridiquês

Isto é o mapa honesto do que o Tradutor faz com dados — escrito para a
comunidade entender, não para fingir parecer jurídico. **Não substitui
advogado nem DPO.** Se um dia isto virar serviço de verdade, com gente
pagando e dado de cliente, aí sim chama o jurídico para revisar.

A ideia central é simples: o livro é da pessoa, a chave é da pessoa, e
o site roda no navegador da pessoa. Quem impõe vigilância fecha a
porta; aqui a gente abre a porta e não fica olhando pelo buraco da
fechadura.

## Malta / União Europeia (GDPR) e Brasil (LGPD), lado a lado

O autor é de Malta, então vale dizer as duas regras sem inventar lei:
na União Europeia e em Malta, o Regulamento (UE) 2016/679 (GDPR) e o
*Data Protection Act*, Capítulo 586 das Leis de Malta; no Brasil, a
LGPD (Lei nº 13.709/2018). Isto continua não sendo parecer jurídico.

- **O livro e a chave ficam no seu aparelho.** O site roda no seu
  navegador, sem servidor nosso recebendo livro ou chave. Guardado
  local (biblioteca, memória, retomada, chaves salvas se você deixar)
  é controle seu: dá para desligar, exportar e apagar tudo.
- **Trecho só sai quando você manda.** Apertar Traduzir (ou confirmar
  a estimativa do IA Labs) envia trechos direto do seu navegador para
  a IA que você escolheu, com a sua chave — execução do seu pedido e,
  no que é escolha sua, consentimento. Essa IA pode processar fora de
  Malta/UE e fora do Brasil: é transferência internacional decidida
  por você, para a empresa da sua conta, não para servidor nosso.
  Livro marcado restrito ou Modo Missão não sai do aparelho.
- **Ticket e contador não identificam ninguém.** Tocar em "Não
  funcionou? Clique aqui" é o consentimento: o ticket sanitizado
  (números de diagnóstico, etapa/erro e log com teto — sem livro,
  sem chave, sem nome de arquivo) vai pelo relay do nosso Worker
  direto para uma issue pública no GitHub, sem conta sua. Nada é
  enviado sem esse toque; Modo Missão, livro restrito ou gravar
  desligado não enviam sozinhos. O relay guarda só hash de dedupe
  (24h) e contadores anti-spam — IP nunca guardado. O contador por
  aparelho/rede só existe com o segredo `IP_SALT` configurado no
  Worker (hash com sal secreto, irreversível sem o segredo); sem o
  sal, não há contador por IP, só o contador global do dia, porque
  hash de IP sem sal dá para reverter por força bruta. Estatística
  é contador agregado sem IP guardado nem fingerprint, com interruptor
  para desligar e respeito a Do Not Track / Global Privacy Control.
- **Onde as duas regras diferirem, fica o caminho mais protetivo** que
  não quebra o produto: nada sai sem você apertar, o que sai é o
  mínimo para traduzir, e apagar no aparelho apaga de verdade aqui.

## O que acontece com cada coisa

| O quê | Onde fica | Para onde vai | Por quanto tempo |
|---|---|---|---|
| Livro, mangá, legenda e referências que você sobe | Na memória da aba, no seu aparelho | Em trechos, só para a IA que **você** escolheu e com a **sua** chave, quando você aperta para traduzir ou aprender | Enquanto a aba estiver aberta; biblioteca/memória/retomada só se guardar (dá para desligar) |
| Sua chave de API | Campo de senha; com "Salvar chaves aqui" ligado (padrão, dá para desligar e apagar as salvas), fica no armazenamento local do seu aparelho | Direto do seu navegador para a IA da sua chave (a empresa é detectada pelo formato da chave, sem seletor) | Até você apagar as salvas ou limpar os dados do site. Nunca passa pelo nosso servidor, nunca entra em ticket, estatística ou arquivo de projeto |
| Biblioteca local | IndexedDB do seu navegador | Para lugar nenhum | Até você apagar, exportar ou limpar os dados do site |
| Memória de tradução e retomada | IndexedDB do seu navegador | Para lugar nenhum | Idem. Dá para desligar o guardar sozinho |
| Grafo do Aprender com o livro | IndexedDB do seu navegador | Para lugar nenhum; suas respostas vão para a sua IA, como a conversa | Idem |
| Ticket automático | Issue pública no GitHub (relay no Cloudflare Worker) | Só quando você toca no botão: ticket sanitizado sem livro/chave/arquivo; dedupe/limite anti-spam no KV com hash, sem IP guardado | Issue pública fica no GitHub; hash de dedupe 24h, contadores 2 dias |
| Estatísticas | Contadores agregados no Cloudflare KV | Eventos sem nome em lote (fila no aparelho, um POST a cada poucos minutos): visita, tipo, línguas, formato, etapa do erro, aparelho na visita, país agregado, dia do evento | Totais agregados sem prazo; contadores por dia, 400 dias |
| Título do livro pesquisado | — | Só ao apertar Traduzir (nunca ao só subir o arquivo, e nunca em livro restrito/Modo Missão/só local): nome do arquivo sem `.pdf` vira busca em Wikipédia, Wikidata, Open Library e links de fórum, para achar glossário aberto | Não guardamos; quem recebe a busca são esses sites |
| Capas dos CDs de pano de fundo | WebP embutido no próprio repositório (`assets/capas.js`), pré-cache offline | Para lugar nenhum: sem hotlink, nenhum IP entregue a CDN de terceiro (antes vinham da Deezer) | Enquanto o cache do site existir |
| Música de fundo | Player do YouTube incorporado | Ligada por padrão: script/player do YouTube carregam ao abrir e veem seu IP antes do toque. Desligada, nada do YouTube carrega | Regra do YouTube, não nossa |
| Trocar a língua da interface | Tradução própria do site nas 37 línguas (dicionário em `assets/i18n/`) | Para lugar nenhum nessas 37. Só se o idioma fugir das 37 é que o Google Tradutor entra como reserva, e aí o Google recebe o texto da página | Regra do Google, não nossa, só nesse caso |
| Hospedagem | GitHub Pages e Cloudflare Workers | Como todo site, o servidor vê o IP da conexão para entregar a página; **nós não guardamos IP** nas estatísticas | Logs são do GitHub/Cloudflare, não nossos |

## Base legal, em português claro

- **Traduzir e aprender:** você pediu, com a sua chave e o seu arquivo.
  É execução do que você mesmo mandou fazer (LGPD, art. 7º, V) e, no
  que depender de escolha sua, consentimento (art. 7º, I): apertou,
  foi; não apertou, não vai.
- **Guardar no seu aparelho:** biblioteca, memória, retomada e grafo
  existem para você não começar do zero. Ficam no seu celular, sob seu
  controle, com interruptor para não guardar sozinho e botão para
  apagar tudo (art. 7º, I e V; minimização do art. 6º, III).
- **Estatísticas:** contador agregado e anônimo, sem identificar
  ninguém, para a comunidade ver o site funcionando e a gente achar
  onde quebra. Na dúvida, tratamos como legítimo interesse com
  transparência (art. 7º, IX) **e** damos o interruptor: desligou,
  não manda. Quem já ligou GPC ou Do Not Track no navegador também
  não manda, sem precisar pedir de novo.
- **Dado sensível:** o site não pede nenhum. Se o seu livro tiver
  dado sensível de alguém, ele vai em trechos para a IA que você
  escolheu — pense antes, como pensaria antes de mandar o arquivo
  para qualquer serviço.

## Registro resumido das operações (ROPA de bolso)

1. **Tradução/aprendizado assistidos por IA da pessoa** — controlador:
   a própria pessoa sobre o arquivo dela; operadores: a IA escolhida
   por ela. Dado: trechos do arquivo e respostas. Finalidade: traduzir
   e ensinar. Compartilhamento: só a IA escolhida, direto do navegador.
2. **Guarda local** — biblioteca, memória, retomada e grafo no
   IndexedDB do aparelho. Sem compartilhamento. Exportar e apagar
   pela própria pessoa, na barra de uploads.
3. **Estatísticas agregadas** — controlador: o projeto; operador:
   Cloudflare (Worker + KV). Dado: contadores sem identificador.
   Finalidade: saber se o site funciona. Painel público, números crus.
4. **Pesquisa de fontes abertas** — título do livro consultado em
   Wikipédia, Wikidata e Open Library. Finalidade: glossário com
   procedência, sem inventar termo.

## Relatório de impacto resumido (RIPD de bolso)

- **Risco maior:** o arquivo ir para a IA errada ou com chave vazada.
  Mitigação: campo de senha, sem passar pelo nosso servidor; guardar
  a chave no aparelho é escolha visível (ligado por padrão para a
  pessoa não redigitar, com botão de apagar as salvas); a IA é
  escolha da pessoa, e a tela diz isso.
- **Risco:** guardar livro no aparelho sem a pessoa perceber.
  Mitigação: aviso visível, interruptor “Não guardar sozinho”,
  exportar tudo e apagar tudo num clique, na barra de uploads.
- **Risco:** estatística virar vigilância. Mitigação: só contador,
  sem IP guardado, sem fingerprint, sem nome, sem conteúdo, país só
  agregado, língua sem dígito nem @, aparelho só na visita, retenção
  de 400 dias nos contadores diários e interruptor para desligar.
- **Risco:** terceiros (YouTube, Google Tradutor, CDNs, GitHub,
  Cloudflare) verem a visita, como em qualquer site. Mitigação:
  contar aqui, sem letra miúda; música e tradução da interface são
  escolhas visíveis da página.
- **Transferência internacional:** a IA escolhida e os serviços acima
  podem processar fora do Brasil. Quem escolhe a IA é a pessoa, com a
  conta dela; o projeto não manda arquivo para servidor próprio.

## Seus direitos, sem formulário escondido

Na barra de uploads, em **Privacidade neste aparelho**:

- **Não enviar estatística** — desliga na hora e joga fora a fila.
- **Não guardar sozinho neste aparelho** — biblioteca, memória,
  retomada e grafo param de se guardar automaticamente.
- **Exportar tudo deste aparelho** — um JSON com biblioteca, memória,
  grafo e retomada: é a sua cópia, para guardar ou levar embora.
- **Apagar tudo deste aparelho** — apaga os quatro de uma vez.

Estatística já contada não tem como descontar uma pessoa, porque ela
nunca soube quem era a pessoa: é só número somado. Limpar os dados do
site no navegador também apaga tudo que ficou no aparelho — exporte
antes se quiser guardar.

Dúvida ou pedido sobre privacidade: abra uma issue no repositório.
Sem dado pessoal na issue, por favor — issue é pública.

## Leitura, anotações, acessibilidade e offline

Anotações de revisão e preferências de acessibilidade (fonte, contraste,
texto grande, movimento, voz) ficam só neste aparelho e entram no
**Apagar tudo**. O arquivo único de projeto contém o texto do livro,
glossário, memória, biblioteca e anotações — quem baixa decide com quem
compartilha; chave de API nunca entra nele. Guardar o site para offline
pré-cacheia telas e motores no navegador; nenhum dado novo sai do
aparelho por isso.
