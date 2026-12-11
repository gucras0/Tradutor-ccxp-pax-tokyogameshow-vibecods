# Revisão bibliográfica — fichinha, token e o que falta pra ficar online de verdade

Data: 11/12/2026. Tradutor 1.1.174 relatado publicado; Sala labs108/labs109 relatadas. AGPL, sem venda. Usuário paga a própria chave; livro restrito/pessoal nunca sai do aparelho nos modos protegidos.

## Palavras e visão de Gustavo (registrado como visão dele, não fato técnico)

> "eu fui até o final e eu quero que isso fique tudo na revisão bibliográfica e nesse diário de desenvolvimento que eu fui até o final pra dar um jeito de cada fichinha valia um tempo de ativador e cada token valia uma vida inteira de uma pessoa processando todas as informações como se aquilo ali fosse só um código do jogo Real Lifes." (Gustavo, 11/12/2026 10:32 -03)

Leitura registrada: para Gustavo, fichinha e token são tempo de vida de uma pessoa processando informação; por isso não gastar à toa, não regastar página pronta e retomar sem perder trabalho. Não é afirmação técnica nem promessa na tela.

## O que sustenta o desenho

- Cota de API é requisição e limite da conta/projeto; cache/compressão economizam token/preço, não necessariamente chamada. Paralelismo ajuda tempo, mas rajada na mesma chave gera 429/503; rotação com teto por chave e outra empresa primeiro é encanamento, não mágica.
- OCR local atual é Tesseract.js/LSTM em Worker; trocar motor sem medição no aparelho (tempo, chars, aba viva, qualidade) é hipótese. Timeout honesto por página e Parar que cancela são segurança de campo.
- Debate/madames e revisão externa são hipótese até auditar no código e medir no aparelho; consenso não é prova. Mock/laboratório mede contagem sem gastar cota, não prova qualidade de tradução.
- Chave no navegador é risco real; aviso, apagar e nunca pedir chave no chat. Sem chave pública/compartilhada.

## O que falta pros dois ficarem online de verdade

### Tradutor
1. PDF aleatório qualquer da internet, público e sem restrição, no moto g15: subir → ler texto/scan → traduzir → baixar PDF bom selecionável, sem aba morta nem travar sem saída.
2. Sidebar 2D20 p.5–6: uma caixa só, sem marcador `[Begin Sidebar]`, sem cabeçalho colado, símbolo ● legível.
3. Chave automática: empresa reconhecida sem escolher nada; chave desconhecida suportada entra sozinha ou diz honestamente que não reconheceu.
4. Scanner timeout: página travada falha honesta em até 60s e o livro segue; Parar no meio do scan solta na hora; aviso final lista páginas sem texto.
5. Ticket de estranho/pessoa de fora sem ajuda; tickets #50–#64 abertos não fecham sem prova Android.

### Sala de Agentes
1. Abrir link de sempre no moto g15 e ver labs108/labs109.
2. Pessoa de fora usar sem ajuda e dizer se voltaria.
3. Medição 3 e 3 (2/6 × 1/4) com útil × desperdício e leitura humana.
4. Aviso/apagar chave conferidos em campo, sem cópia em log/benchmark/reprise/sessão.

- Nome dado por Gustavo (11/12/2026 10:34 -03): **negotiation gym** — nome dele para o laboratório/roda de negociação das madames. Registro como nome interno/visão dele; não afirma produto externo nem reutilização de código de terceiros.
