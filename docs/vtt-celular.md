# Mesa VTT no celular — plano do aplicativo

Data: 26/12/2026. Estado: página escrita e testada local; campo no
Moto G15 frio **NÃO PROVADO**.

## O que o Gustavo pediu

VTT de Savage Worlds gratuito em português no site, com as rolagens,
fichas e gerador, virando aplicativo no celular; o servidor seria o
GitHub, com uma página nova no site.

## O fato que muda o plano

GitHub Pages só serve página parada (estática: HTML, CSS, JavaScript).
Ele **não roda servidor** — nem o Django/Python do Gravewright, nem
banco de dados, nem sala com vários jogadores ao mesmo tempo.

O Gravewright completo (conferido no GitHub em 26/12/2026: versão
0.4.6 Alpha, GPL-3.0 com exceção para módulo independente,
Django/Jinja2/Datastar no servidor, JavaScript/PixiJS no tabuleiro,
WebSockets) precisa de um computador ou servidor ligado rodando o
programa dele. O pacote Savage Worlds 0.1.4 traz fichas e automação
em português, sem compêndio e sem texto do livro; o guia dele ainda
documenta o host 0.2.3, então a compatibilidade com o 0.4.6 está
**NÃO PROVADA**.

## O que foi feito (v1.2.96, corrigido na v1.2.98)

Página `vtt.html` no site, mesa leve que roda inteira no celular:

1. **Rolagens** — traço d4–d12 + Dado Selvagem d6, Ás explode,
   vale o maior, alvo 4, Ampliação a cada 4, falha crítica no 1+1;
   dano somando dados; Bennies; carta de ação de baralho de 54.
2. **Fichas** — gerador de personagem (atributos, perícias,
   Movimentação/Parada/Resistência), salvar no aparelho e rolar
   tocando no atributo ou na perícia da ficha.
3. **Mapa** — imagem do próprio celular (não sobe para servidor),
   token que anda com um toque, grade e névoa que revela no toque.
   Ideia adaptada de outros VTT de navegador — Dungeon Revealer
   (ISC) e Dungeon Club (MIT) — com crédito e nenhum código copiado.
4. **Aplicativo no celular (PWA)** — manifesto com atalho "Mesa VTT",
   botão de instalar quando o navegador oferece, passo manual
   escrito na página (três pontinhos → Adicionar à tela inicial) e
   offline depois da primeira visita pelo service worker do site. Página leve para o Moto G15: cerca de 26 KB crus, 9,4 KB comprimidos (página + módulo de dados), sem imagem pesada nem motor.
5. **Produtos que já existem, linkados na página** — demonstração
   do Gravewright no navegador; DICE LINKED e d20s para sala de
   dados compartilhada com o grupo; Savaged.us (criador licenciado oficial, básico grátis e completo pago) e Rollune para ficha no celular.
   São produtos fechados de terceiros, não nossos.

Sem texto do livro, sem afiliação com a Pinnacle, gratuito.

## Plano em etapas

- **Etapa 1 (feita, a provar no campo):** mesa de um aparelho só no
  celular, instalável, offline. Prova: abrir no Moto G15 frio,
  instalar na tela inicial, rolar, gerar ficha, abrir mapa, desligar
  a internet e rolar de novo.
- **Etapa 2 (decisão do Gustavo):** mesa com o grupo ao mesmo tempo.
  Caminhos reais: (a) usar produto existente de sala compartilhada
  (links na página); (b) alguém do grupo hospeda o Gravewright num
  computador e os outros entram pelo navegador; (c) servidor sempre
  ligado (custo e conta — nada contratado sem decisão dele).
- **Etapa 3 (se o grupo hospedar Gravewright):** conferir o pacote
  Savage Worlds 0.1.4 no host atual antes de campanha, backup antes
  de atualizar (é Alpha), conteúdo criado pela mesa nos modelos
  vazios, português pelo pacote Translator.

## O que não prometer

- Que o GitHub hospeda o servidor do Gravewright. Não hospeda.
- Que a mesa de um aparelho é o VTT completo. Não é: falta sala
  compartilhada, compêndio e automação completa de combate.
- Que funciona no Moto G15 antes do teste frio. NÃO PROVADO.

## Arquitetura do MVP (construída)

```
Celular da pessoa (Moto G15)
  vtt.html (página leve, ~26 KB)
    ├─ assets/vtt-dados.js — dados, fichas, token, névoa (funções puras, testadas)
    ├─ localStorage — Bennies e fichas salvas, só no aparelho
    ├─ imagem do mapa — arquivo local, nunca sobe
    └─ service worker do site — offline depois da 1ª visita
GitHub Pages — só entrega os arquivos parados; não roda servidor
Produtos existentes (links) — sala compartilhada, ficha completa,
  Gravewright completo hospedado por alguém do grupo
```

Auditoria do MVP: o que ele prova é rolagem/ficha/mapa num aparelho
só, sem conta e sem custo. O que ele **não** prova: mesa com vários
jogadores ao mesmo tempo, compêndio, automação completa de combate,
instalação e desempenho no Moto G15 frio. Cada etapa seguinte só
entra com prova no aparelho e decisão do Gustavo, sem contratar
servidor nem pagar produto por iniciativa da Muse.

## Estrutura de arquivos e roadmap dos módulos

```
vtt.html                  página da mesa (rolagem, ficha, mapa, escudo)
assets/vtt-dados.js       funções puras testadas (sem tela)
tests/vtt-pwa-celular-1349.test.mjs
docs/vtt-celular.md       este plano
sw.js / manifest          offline e instalação do site inteiro
```

Roadmap, cada módulo só com prova no celular frio:

1. **Agora (MVP):** rolagem, dano, Bennies, carta de ação, ficha
   gerada e salva, mapa local com token e névoa, Escudo do Mestre
   em palavras nossas, música e apoio à banda.
2. **Depois:** exportar/importar ficha em arquivo, vários tokens,
   condições (Abalado/Ferimentos) na ficha, histórico exportável.
3. **Sala com outras pessoas:** produto existente por link ou
   Gravewright hospedado por alguém do grupo; servidor próprio só
   com decisão e custo aprovados pelo Gustavo.
4. **Nunca sem licença:** compêndio, texto de livro, arte ou PDF
   restrito dentro da página. PDF que a pessoa já tem fica no
   aparelho dela; a mesa não copia nem publica livro.


## v1.2.98 — explicação e correções da mesinha

A página ganhou a explicação simples do que um Virtual Tabletop
precisa para funcionar e a lacuna nomeada: grupo cada um no seu
celular vendo a mesma rolagem ao mesmo tempo precisa de servidor,
que o GitHub Pages não tem. Música passou a tocar de verdade pelo
player da banda (antes o botão só mudava o texto), o estado da
mesa fica guardado no aparelho com salvar/carregar em JSON, nomes
são escapados, Benny em zero fica zero e o token arrasta com o
dedo. Campo no Moto G15 frio segue NÃO PROVADO.


## Auditoria Foundry / Gravewright / Owlbear (26/12/2026)

- **Foundry VTT**: fechado/proprietário e pago; sistema e módulos SWADE
  (swade-tools, SWIM, Better Rolls, Toolkit) só rodam dentro dele.
  Nenhum código copiado.
- **Owlbear Rodeo**: fechado/proprietário, SDK para extensões dentro
  dele; sem motor SWADE nativo. Nenhum código copiado.
- **Gravewright**: GPL-3.0-only com permissão de módulo independente.
  O módulo JavaScript de cartas `hand.js` (commit e6bc402) foi copiado
  verbatim para `assets/gravewright-hand.js`, com crédito, e desenha a
  mão de cartas da iniciativa na página.
- **404**: a página remota respondeu v1.2.96 na conferência; o 404 visto
  no celular foi propagação/cache do GitHub Pages logo após publicar.
- **Gravewright hospedado no celular enquanto usa a página**: limite
  nomeado — servidor Django/Python não roda em página estática nem no
  navegador; caminho Android conhecido é Termux/Python, experimental,
  sem instalador simples, Android pode matar processo em segundo plano.
  NÃO PROVADO no Moto G15. A mesa de um aparelho roda no celular.

## v1.2.100 — código pronto copiado
Baralho/embaralhar/ordem de twistymaze/swade-initiative-tracker
(GPL-3.0) em assets/swade-initiative-tracker-cartas.js, ligado em
criarBaralhoAcao/ordenarIniciativa; conta de Ampliações da macro
AmpliacaoCalc de lipefl (MIT) em assets/lipefl-ampliacao-calc.js.
Sem licença visível (savage-dashboard, swade-tools) nada copiado;
savaged-us-client 404 no endereço antigo.
