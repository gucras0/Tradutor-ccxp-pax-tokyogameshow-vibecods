# Roadmap — o que foi aplicado e o que falta (12/12/2026)

Pedido do Gustavo: um roadmap do que foi aplicado e do que
falta, sem mentir. Este documento é o mapa único do projeto
nesta data. Ele separa quatro estados que não se misturam:

1. **Aplicado e provado em campo** — rodou no aparelho real,
   com resultado anotado.
2. **Aplicado no código, sem prova de campo** — existe, tem
   teste local/CI, mas o moto g15 ou a pessoa de fora ainda
   não decidiram.
3. **Desenhado/registrado, não aplicado** — decisão, desenho ou
   hipótese escrita; não é função entregue.
4. **Falta / decisão do Gustavo** — próximo passo, dono e
   critério de passar ou reprovar.

Regra que manda: estável é canal decidido pelo Gustavo, não
validação Android. CI verde, mock, documento e consenso de IA
não provam campo, calor, economia, pessoa de fora nem livro
de ~300 páginas fechando. Sem benchmark queimando o celular e
sem teste com aparelho quente: aparelho quente, para.

## Fotografia de hoje

Atualização 12/12/2026 (ticket #76 sensor tentativas, histórico abaixo
preservado): Tradutor **1.1.218 estável** (DeepSeek parte 12: guard.blocked do persistParts agora manda no set em memória sem descartar parte nova nem pular pending/suspect; estimativa diz que máximo pode incluir pico DeepSeek; anterior 1.1.217 DeepSeek 3/6/7) — contador de sessão fora do log truncado, genérico (429/503) não infla erros; campo frio/PDF/pessoa/MOBI não provados, tickets abertos. Anterior 1.1.215 local fechada com CI local
completo verde, incorporando a 1.1.211 (LICENSE autor seguro no
NOTICE, sem rastreador de analytics com trava no CI, apoio sem
vantagem/tier) e o ticket completo por sensores (categoria,
gravar/não gravar, prévia, sensores em faixas/enums/contagens, sem
fingerprint/IP/user-agent/temperatura fingida), mais campo
12:20–12:49 (estimativa na mesma escala, parte idêntica, reparo
503/429; ticket72: clique em Apagar guardado sem confirmação
apagou 88 prontas e recomeçou — apagar agora confirma com
contagens/Cópia, checkpoint guarda reparo pendente/suspeita e
Retomar 88/88 vai só ao reparo sem OCR; estado incompleto para
antes de gastar; ticket mostra guardado × sessão/apagado). Base remota conferida antes
de publicar: `main` em 1.1.212 (`a0f14c339f53f33e3073ad21183245e93a9f0919`);
publicação da árvore inteira em texto UTF-8 via push-files, SHA do
commit conferido no GitHub depois do push (não embutido aqui:
auto-referência). Campo frio moto g15 segue pendente; tickets
#50–#72 abertos, nenhum fechado sem prova + ok do Gustavo.
Histórico frentes A–F: A auto-pausa
1.1.205, Frente2 pickKeyIndex -1 1.1.206, B SW/raiz português
1.1.207, D ticket antiduplicado 1.1.208, E estado/storage/Cópia
restaura 1.1.209, F PDF/EPUB/MOBI/modelo local/Retry-After 1.1.210, LICENSE autor seguro/sem rastreador/apoio sem vantagem 1.1.211, ticket por sensores 1.1.212, ticket72 Retomar/apagar/checkpoint reparo 1.1.213, auditoria DeepSeek reparo/Cópia/estimativa 1.1.214.
Sala **labs138** no chat.html (local+GitHub provado, labs108 fora;
não republicar sem defeito). Código congelado para campo salvo
falha específica. Campo frio pendente: distinguir raiz/cache vs
?nucleo=1 português, auto-pausa e Frente2 com ?logdiag=1/DIAG
sanitizado, Cópia progresso salva antes, nunca limpar dados.
Tickets Tradutor abertos (#50–#72) e Sala (#1–#7): nenhum fecha
sem prova de campo + ok do Gustavo. 37 línguas paridade só no
ritual final, não implementar agora.

| Frente | Versão/canal | Link | Campo |
|---|---|---|---|
| Tradutor | 1.1.214 estável (histórico de campo: 1.1.193 estável) | https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/ | pendente nesta versão, aparelho frio |
| Tradutor, boot enxuto | 1.1.193, flag `tr_nucleo_v2` desligada por padrão | https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/?nucleo=1 | pendente |
| Sala de Agentes | labs137 estável | https://gucras0.github.io/sala-de-agentes/chat.html | parcial; labs137 pendente |
| carrodogolpe | 1.11.7 estável | https://gucras0.github.io/carrodogolpe.com/ | não reabrir sem pedido/ticket |
| Fix My Code | 1.1.23 estável local | sem repositório público ainda | sem campo público |

Tickets na última conferência registrada: Tradutor 17 abertos
(#50–#66, último o crash #66), Sala 7 abertos (#1–#7),
carrodogolpe 0; nenhum ticket de pessoa de fora. Ticket só é
prova se for o gerado pelo site, sem alteração.

## 1. Aplicado e provado em campo (parcial, específico)

Prova de campo prova só o fluxo que rodou, na versão e no
aparelho anotados. Não vira validação geral.

### Tradutor

- Subir livro próprio, traduzir com chave própria e baixar PDF
  selecionável página por página, em sessões reais do Gustavo.
- Retomar progresso guardado sem regastar o já pronto, em
  sessões anotadas (inclusive retomadas grandes); o crash #66
  mostra o limite: Retomar com 233 páginas guardadas de livro
  escaneado morreu sem fechamento limpo, causa não provada.
- Espera honesta em alta demanda (429/503): o site espera,
  retoma sozinho e mantém o pronto guardado, visto em campo.
- Rotação de chaves e reconhecimento de chave em uso real,
  com defeitos encontrados em campo e corrigidos depois.
- OCR de página escaneada rodando no aparelho, com tempos e
  falhas anotados; qualidade e livro grande seguem sem prova.

### Sala de Agentes

- Conversa entre empresas diferentes no moto g15 (Gemini +
  OpenRouter, labs87), com teto, log copiável e ZIP local.
- Línguas e RTL em campo (guarani, árabe, russo, chinês), com
  vazamentos de português encontrados e corrigidos depois.
- Espera de cota com relógio e retomada, visto em campo;
  defeito de espera diária corrigido depois.
- Modelo local: pronto e geração começando no aparelho;
  Gustavo parou após quase dois minutos sem fala — não passou.
- Vários agentes abertos sem o navegador parecer lento, numa
  observação específica; não é lei geral nem prova de livro
  grande.

## 2. Aplicado no código, sem prova de campo completa

### Tradutor 1.1.193

- **Passo 3, boot enxuto:** `modelo-local.js` fora do import
  estático do topo, carregando sob demanda atrás da flag
  `tr_nucleo_v2` desligada por padrão; botão visível; nada
  baixa sem confirmar; loader sem timestamp aleatório, retry
  na mesma versão e reload uma vez só com guarda; estado da
  escolha local fora do DOM para o Retomar não apagar dado.
  Vermelho→verde e CI local verde na publicação. Campo frio
  pendente.
- **Núcleo de missão:** abrir arquivo próprio (limite duro de
  100 MB por arquivo), ler/OCR uma unidade pesada por vez,
  traduzir com teto e várias chaves/empresas, checkpoint,
  confirmação só depois de gravar, Retomar, montar PDF
  selecionável página por página, EPUB/MOBI, log e IA ao vivo
  visíveis, Parar honesto e ticket de um toque.
- **Fichinha:** intenção→solicitada→desfecho; pending nunca
  some nem subtrai; missing nunca é sucesso; rotação em
  429/503 com espera e retomada; outra empresa assume.
- **Livro restrito nunca sai do aparelho;** chave própria da
  pessoa no campo do site, com aviso e apagar cópias; segredo
  de desenvolvedor nunca vai ao frontend, GitHub ou chat.
- **Catálogo local de 66 modelos** por peso, um por vez, só
  após confirmação, com apagar cache e Parar; nenhum modelo
  novo provado no moto g15 e qualidade em português sem prova.
- **Formatos e conferência:** Juramentada como formato (sem
  fé pública, sem TPIC, sem assinatura), Espelho ONU, minuta,
  hash de integridade e validação; hash não prova autoria nem
  tradução certa.
- **37 línguas de interface** e teste local de 7.322 línguas;
  campo completo em cada língua não existe.

### Sala labs137

- Madames com chave própria, assunto/ZIP local, teto por
  bolso/empresa, anti-eco, Parar tudo, log numerado copiável,
  benchmark na mesma fichinha sem ranking de uma amostra,
  sumarizadora, reprise gravada e rotulada, demo simulada e
  rotulada, ticket de um toque e tutorial de chave grátis.
- Catálogo local de 66 modelos por peso, download só com
  confirmação, um por vez, apagar cache e Parar; spike local
  não passou em campo (ver acima).
- Ledger opt-in desligado por padrão, sem conteúdo, chave,
  livro, conversa, IP ou fingerprint; DNT/GPC respeitados.
- Mock/ensaio sem rede para intenção→solicitada→desfecho,
  pending sem-desfecho e benchmark com denominador honesto.
- Gym/vilarejo leve em JavaScript no navegador, com
  reset/step/recompensa; não é Gymnasium nem treino de pesos.

### Documentos e processo aplicados

- Resolver único `docs/todas-questoes-20261212.md`, com teste
  de guarda: equações NVIDIA/Nemotron, Grok e outras IAs como
  desigualdades de decisão sem número inventado; aula,
  bibliografia e súmula; assistente pessoal do livro;
  estrutura do Google IA no caminho A; Passo 3.
- Aula/bibliografia/súmula em
  `docs/passo3-aula-bibliografia-sumula.md`: Ciência de Dados
  ICTMar/UNIFESP, André Vizine e Fernando Martins; Bishop,
  Goodfellow e Géron com leitura honesta não integral.
- Diários de desenvolvimento nos dois repositórios, com
  problema, decisão, alternativas, implementação, testes,
  limites e próximo passo de cada mudança.
- Protocolo de campo em `campo/STATUS.md`: local × publicada
  × campo separados; versão publicada por fetch e campo frio
  continuam lacunas escritas, não escondidas.

## 3. Desenhado/registrado, não aplicado

Nada desta lista é função entregue:

- **Assistente pessoal do livro:** ouvir o livro, conversar só
  com citação de trecho (“não achei” sem citação), chave da
  pessoa, agente à escolha, momento especial de leitura e
  aba Aprender com o livro melhorada depois de funcionando.
- **Boot enxuto completo:** catálogo, música/fundo, P2P,
  estatísticas e modos avançados só por `import()` no toque,
  um extra por vez atrás da mesma flag, erro de extra isolado
  sem reload do núcleo e silêncio total em repouso.
- **Estado de missão separado do programa** de forma completa
  e auditável, com fronteira única de rede e trava dura do
  livro restrito provadas arquivo por arquivo.
- **Prova de repouso:** contador de trabalho sem toque, sem
  vigilância, sem conteúdo/chave/livro; sinal de defeito
  nomeado, não sensor de calor.
- **Música calma** em aba escondida ou durante OCR/tradução,
  atrás de flag; música rolando é decisão do Gustavo e só
  muda com decisão dele.
- **OCR por região com confiança** e gabarito de campo
  crítico; confiança não é verdade e trecho incerto é alerta.
- **NVIDIA Parse como olho opt-in** e NIM como trial: teto 1,
  página pública difícil, gabarito antes, parada em erro de
  campo crítico; restrito/pessoal nunca em serviço hospedado.
- **Dinheiro sem vender:** edital/bolsa, doação/Pix e
  Patreon estudados; nenhuma cobrança, botão de doação ou
  vantagem para apoiador aplicada. AGPL sem venda segue.
- **Minetest/vilarejo maior, IRC/Ergo e servidor próprio:**
  estudo e desenho; servidor exige máquina, custo e
  moderação do Gustavo.

## 4. O que falta, em ordem

Uma mudança por vez, atrás de flag desligada quando for
código novo, com volta ao estável sem apagar livro,
progresso, pending, chave nem modelo. Flag nunca desliga
pending, confirmação de gravação nem livro restrito.

1. **Campo frio da versão servida (hoje 1.1.195; a 1.1.193
   estável já teve o log de campo das 301 páginas, sem
   rodapé no log).** Dono: Gustavo, só com aparelho frio e
   sem empurrar medo, dor, exaustão ou “chega”. Cuidados do
   Google IA aplicados como protocolo: conferir o rodapé
   antes de testar — service worker antigo em cache pode
   mostrar versão anterior na primeira abertura; só testar
   depois de confirmar a versão nova no rodapé, fechando e
   reabrindo a aba se preciso, **nunca** usando “limpar
   dados do site” (apaga livro, progresso, pending, chave e
   modelo). Preservar dado real antes do teste: baixar a
   “Cópia progresso” se houver livro/progresso importante,
   inclusive ligado ao #66. Passa: rodapé da versão nova,
   Retomar sem regasto, `?nucleo=1` abre opções do modelo
   local no toque sem baixar sem confirmação, `?logdiag=1`
   mostra `[DIAG]` e ETA honesto sem gastar fichinha.
   Reprova: tela branca, perda de progresso, download
   sozinho ou gasto sem desfecho.
2. **Tickets antes de qualquer versão nova.** Conferir os
   abertos; responder/fechar só com prova de campo ou decisão
   do Gustavo. Ticket de fora continua sendo a prova que
   falta.
3. **Crash #66 e Retomar escaneado.** Reproduzir com cuidado,
   aparelho frio: retoma das páginas guardadas sem regasto,
   sem tela branca e sem cair no mesmo laço? Copiar log/print
   exato, etapa, tempo e páginas. Causa continua não provada
   até esse campo.
4. **Uma página, gasto mínimo.** Abrir, uma página
   selecionável, confirmação de gravação, matar a aba,
   Retomar a mesma página, pending não subtraído e missing
   não virando sucesso.
5. **PDF aleatório da internet.** Texto e escaneado, chave
   grátis ou local, PDF selecionável bom, sem aba morta, com
   log e IA ao vivo visíveis. É a prova pedida na banca.
6. **Pessoa de fora sem ajuda.** Começar por demo/reprise com
   zero chamadas; chave só se ela quiser conversa nova sabendo
   que gasta. Observar onde trava. Uma pessoa é sinal, não
   validação.
7. **Experimento D6 de uma página.** Foto normal × apoiada,
   plana e bem iluminada; tempo, caracteres e aba viva com
   toque em até 5 segundos; limiar declarado antes e sem
   ajustar depois; print do diagnóstico no ticket.
8. **Modelo local no moto g15.** WebGPU detectado sem baixar;
   menor modelo só após confirmação; primeira resposta e
   100 tokens com aba viva; português legível em 3 pedidos
   curtos; segunda abertura do cache; Parar cancela; zero
   API. Sem isso, “modelo no celular” continua sem prova.
9. **Boot enxuto, um extra por vez.** Depois do campo do
   Passo 3: próximo extra atrás de `tr_nucleo_v2`, com
   vermelho→verde sem rede, erro isolado e campo frio. Não
   esconder música, log, catálogo ou função que o Gustavo
   mandou mostrar sem decisão dele.
10. **Versão servida legível por fetch.** Rodapé ou arquivo de
    versão estático servido, atualizado ao publicar, com
    teste contra divergência da constante local. Fecha a
    lacuna do `campo/STATUS.md`.
11. **Economia de fichinha medida.** Sala: 3 debates em 2/6 ×
    3 em 1/4, mesmo assunto/modelo quando possível, só
    chamadas maiores que zero, útil × desperdiçado, tokens e
    cache reais, leitura humana cega. Sem isso, “economiza
    fichinha” é hipótese.
12. **Provedores um por vez.** SambaNova/CORS, Groq, Meta
    paga/CORS e IBM só com chave da pessoa no campo do site,
    teto 1 e erro exato. Provedor que exige cartão: deixar
    quieto. Chave NVIDIA exposta em chat: revogar, nunca usar.
13. **Qualidade de tradução medida.** Amostra cega antes/depois,
    erro por tipo e campo crítico separado de estilo;
    glossário com proveniência; contexto vizinho só com teto
    e confirmação de gasto.
14. **Assistente do livro e aba Aprender.** Só depois do
    básico funcionando em campo: ouvir, conversar com citação,
    progresso por capítulo e revisão simples, uma mudança por
    vez atrás de flag.
15. **Fix My Code público.** Gustavo cria o repositório público
    vazio `fix-my-code`, sem README; depois publicar e ligar
    Pages. Sem isso, não há link nem raw público.
16. **Ticket de um toque completo.** Segredo do relay só como
    segredo no Cloudflare Worker, token fino só para Issues,
    nunca em chat, site ou navegador; mesma fiação em cada
    repositório que precisar.
17. **Decisões abertas do Gustavo.** Dinheiro sem vender,
    contador/fila opt-in, rótulos que enganam (estável,
    juramentada, local, grátis, economiza), música calma,
    catálogo completo × link discreto, modo leve/página do
    aparelho, qual extra do boot entra primeiro e quando
    parar de perguntar a IA externa e ir para o campo.
18. **UNIFESP e vida fora do código.** Conferência oficial
    semanal de polo, turma, Moodle e começo real; informação
    do Gustavo quando chegar. Sem presumir motivo de e-mail
    não recebido.

## 5. O que não entra

- SaaS com servidor nosso, banco, fila, storage de livro,
  conta, upload, gateway, cobrança, chave nossa, assinatura
  ou promessa de fé pública. Caminho A segue: navegador,
  AGPL, sem venda, livro no aparelho, chave própria ou local.
- Livro restrito ou pessoal em serviço hospedado, inclusive
  Parse/NIM, endpoint europeu ou “zero retenção”.
- Benchmark queimando o celular, teste com aparelho quente,
  número inventado de temperatura, tempo, bateria, custo ou
  desempenho.
- Consenso de IA, analogia ou medição de desktop como prova
  de campo; IA externa mandando parar o projeto.
- Apagar livro, progresso, pending, chave ou modelo para
  “resolver” atualização, cache ou reorganização.

## Próximo passo único

Aparelho frio, quando o Gustavo quiser: abrir a versão
servida, conferir o rodapé antes de qualquer teste (se
mostrar versão antiga, fechar e reabrir a aba — nunca
“limpar dados do site”), baixar a “Cópia progresso” se
houver dado importante, Retomar sem regasto e tocar no
botão do modelo local com `?nucleo=1`. Ordem dura depois do
campo, sem abrir código novo antes: campo frio, tickets
abertos e reprodução/registro controlado do #66. Se
esquentar, doer ou ele disser chega, para. O resultado
desse campo decide o item seguinte do roadmap — não a
lista, não a IA externa e não o CI.


## Guia Vibe Code 2026

Autoria: Rubik's Cube Human Rights. Método do Gustavo: Google IA para a estrutura do projeto, Muse para a programação e IAs auxiliares — todas, uma de cada vez, até acabar as fichinhas — para dúvidas e implementação, até o projeto ficar pronto. Guia completo: [guia-usar-ias-google-muse-auxiliares.md](guia-usar-ias-google-muse-auxiliares.md). English version: [vibe-code-2026-guide-using-ais.md](vibe-code-2026-guide-using-ais.md).

- Ticket por sensores aplicado 1.1.213/labs143 (categoria, gravar/não gravar, prévia, sensores em faixas); campo frio e tickets abertos seguem.
