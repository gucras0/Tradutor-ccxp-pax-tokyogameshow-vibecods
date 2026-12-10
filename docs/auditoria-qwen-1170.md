# Auditoria dos comentários da Qwen e do código inteiro — 1.1.70

Pedido do Gustavo (09/12/2026 22:39): olhar direito tudo que a Qwen
foi comentando, inclusive os comentários sarcásticos, e arrumar o
código como programador experiente: chato, completo, testado. Depois
ele ampliou: auditar o código inteiro, e tirar do produto qualquer
reconstrução feita a partir de página que chegou cortada no chat.

## Inventário auditado

485 arquivos no repo; `assets/*.js` são 44 módulos, 18.327 linhas
(api.js 3.252, basico.js 3.214, app.js 2.366, layout.js 1.790,
multilingue.js 871, terminal.js 732, manga.js 674, exportar.js 473,
qualidade.js 378 e o resto menor); 9 páginas HTML; `sw.js`;
`ci-local.mjs`; 170 arquivos de teste; corpus-v2; docs; LICENSE e
terceiros. Quatro frentes de leitura em paralelo, sem editar, e as
correções aplicadas em lotes com teste.

## O que a Qwen acertou, o que estava velho, o que era hipótese

| Comentário | Conferido no código | Resultado |
|---|---|---|
| Corpus sem procedência vira verdade | Validador aceitava `kind` qualquer, original igual à tradução, duplicata e data falsa (2026-99-99) | Corrigido: schema v2, allowlist de kind (máquina/IA reprova), duplicata/ordem/data real reprovam |
| SRI: versão fixa antes de hash | cdn.js já tinha sha384 conferido antes de executar; lacunas em leitor/local-ia/OCR declaradas | Verdadeiro e já feito; lacuna segue declarada, não escondida |
| P2P sem gate de saída | Era verdade; corrigido na 1.1.68, UX na 1.1.69 | Feito antes; conferido de novo |
| Crypto-shredding é decisão, não código | Deleção por prefixo + Modo Missão existem; chave só na aba mataria o Retomar | Hipótese certa; decisão é do autor, pendente |
| Anthropic: submeter com o que é verdade | Caminho anthropic existe; formulário não lido por ela | Pendente do autor; nenhuma métrica inventada |
| Android: último suspiro, avião primeiro | Instrumento existe; fallback arrayBuffer copia o arquivo quando o navegador recusa faixa | Hipótese plausível, não medida; reteste no aparelho pendente |
| MOBI: abrir no aparelho, não só gerar | Escritor conferido; aparelho nunca abriu | Pendente do aparelho |
| Chaves: 1 teste por família | testProviderKey existe | Pendente de chave real |
| Banca: caso completo, sem fé pública | MQM/checklist/hashes existem | Pendente de caso real |
| Hedging: reserva "ociosa" não era conferida | **Verdadeiro e pior**: a reserva disparava mesmo depois de a primária vencer (custo dobrado sem uso) e o contador contava hedge que não saiu | Corrigido: reserva só ociosa de verdade, timer cancelado se a primária vence, contador só do que saiu |
| Ticket apaga o SHA-256 na re-sanitização | Verdadeiro: buildTicket punha o hash, ticketIssueUrl apagava | Corrigido: hash público preservado; e prefixos de chave novos (nvapi-, gsk_, hf_, xai-, cskb-, github_pat_) agora saem do texto livre também |
| buildTicket sem `now` quebra determinismo | Verdadeiro | Corrigido: `now` injetável |
| Música: gesto, não autoplay | Música de fundo é decisão do Gustavo; desligada não carrega script | Não mexido; registrado |
| Oferta de fonte AGPL pinada e defasada | Pino 8ec2b34 (1.1.63) era chamado de "versão servida" | Corrigido: fonte atual na branch main; pino rotulado histórico |

## Achados da auditoria do código inteiro (além da Qwen)

Corrigidos nesta rodada, com teste em
`tests/auditoria-qwen-1170.test.mjs`:

- Estatística saía mesmo com "livro restrito / só local" ligado, e
  levava origem/destino em texto livre. Agora só-local barra tudo e
  os campos têm allowlist de chave e formato.
- SVG de diagrama entrava como nó vivo sem sanitização. Agora tira
  script, foreignObject, atributos `on*` e href que não seja `#`.
- `postMessage` da API aceitava qualquer origem. Agora só a mesma.
- Service worker pré-cacheava tudo de novo a cada abertura, com
  `cache:'reload'`, e cacheava resposta opaca. Agora só baixa o que
  falta, uma vez por vez (single-flight), concorrência limitada, e
  opaco/erro não entra no cache.
- RTL por código falhava para `ar`, `fa`, `ur`. Agora reconhece os
  códigos RTL.
- Estimador de tokens alocava uma string do tamanho do livro só
  para estimar (1e9 caracteres = RangeError). Agora é conta.

Também corrigidos (frentes de leitura, lote 3): livro restrito furava
pelo pool de chaves de nuvem com provedor principal local; Document
AI sem gate de egress e com `chunkPages<=0` em loop infinito; chave
de provedor nomeado ia para endpoint de host arbitrário e http
público; erro do provedor ecoava a chave para log/tela; sanitizador
de log mais fraco que o do ticket (prefixos novos, `docai:`,
`api_key=`); SRI fail-open sem integridade e cache de CDN preso em
falha transitória; dicionário i18n preso na 1.1.56; trava do SW no
ci-local era código morto depois do `process.exit`.

Registrados para lote seguinte (não corrigidos aqui, sem fingir):
Worker público sem teto de corpo/rate-limit e estatística com
corrida; Modo Missão com remanência prévia e OPFS fora do apagar;
throttle da prévia derrotado por token; duplo clique gastando chave
2x; P2P sem backpressure/teto de entrada; detecção de provedor por
formato ambíguo chutando empresa; CSP larga (`unsafe-inline`,
connect-src https:);
tetos de memória em mangá/multilíngue (ZIP sem teto de expansão,
PDFs retidos), cache de balões sem língua na chave, título largo
sobrepondo coluna no layout, MOBI PalmDOC caro na thread principal,
render completo frequente no app.js, EPUB com id que não é UUID,
DOCX sem clamp de imagem/numeração, palavra longa sem quebra,
código de língua com caixa colidindo no ZIP, PDF criptografado no
multilíngue, Markdown sem escape estrutural.

## Páginas que chegaram cortadas: reconstrução fora do produto

- `ordem.html`: a página da Qwen chegou truncada (só head/CSS/nav) e
  foi reconstruída. **Removida de vez** (o JSON de velocidade dela,
  também truncado no meio da hipótese 1, dizia o mesmo: console sai
  quase inteiro, KISS). Sem link morto no site nem no pré-cache.
- `agpl.html`/`licenca.html`: chegaram cortadas no meio do FAQ e
  foram completadas por reconstrução. **Removidas** e substituídas
  por página mínima verificada (licença, fonte, terceiros, decisão
  de não vender), com a remoção declarada na própria página.
- `conformidade-agpl.html`: chegou inteira; fica.
- `contrato-ticket.html`: HTML do Gustavo; fica.

## Unicode escondido, canário e URLs externas

Varredura em todos os arquivos de texto do repo: nenhum zero-width
space, nenhum bidi, nenhum caractere de tag, nenhum "Anubis",
nenhum canário. O que há é legítimo: ZWNJ (U+200C) no persa
(README.fa.md e i18n/fa.json — é ortografia persa, não esconderijo)
e seletor de variação em emoji. URLs externas: 188 hosts, quase
todos em README traduzido (Wikipédia, Patreon, plataformas de
música); no código, CDN com SRI, provedores de IA da própria
pessoa, YouTube da música e o Worker de estatística agregada.

## Protocolo novo de input para IA convidada (anti-truncamento)

O problema: página/input grande colado no chat corta no limite da
mensagem, e o que falta era completado por reconstrução. Regra nova:

1. **Nunca um bloco gigante só.** Input e resposta vão em partes
   numeradas: `PARTE 1/7`, `PARTE 2/7`… cada uma bem abaixo do
   limite do chat.
2. **Cabeçalho em cada parte**: total de partes, total de bytes,
   sha256 do arquivo inteiro, e o que a parte contém.
3. **Marcador de fim explícito**: última parte termina com
   `FIM — 7/7 partes, sha256 confere`. Sem esse marcador, o material
   está incompleto e é tratado como incompleto.
4. **Declaração de falta**: quem recebe lista o que NÃO chegou
   (parte faltando, arquivo não lido) antes de comentar ou codar.
5. **Nada de reconstruir o que faltou.** Se cortou, pede a parte que
   falta ou trabalha só com o que chegou, dizendo isso. Página
   reconstruída não entra no produto como se fosse a original.
6. **Arquivo .md sempre**, além do bloco copiável, para o material
   inteiro existir fora do chat.
7. Resposta em JSON também em partes com o mesmo cabeçalho, ou em
   arquivo JSON inteiro quando o canal aceita arquivo.

## Velocidade: o que deu para usar do JSON truncado

O JSON de velocidade da Qwen cortou no meio da hipótese 1. O que
chegou inteiro e foi usado: console ordem sai (feito, acima);
instrumentação reaproveitando os timings que já existem (extração já
loga open/text/layout/art no log unificado; somado contador de
tarefas longas >50ms via PerformanceObserver, só números, no mesmo
log/ticket); e a hipótese do caminho quente — `termPattern`
recompilava RegExp a cada chamada de `containsTerm`, que o
buildPrompt e o QA chamam por termo×parte. Conferido no código:
verdade. Memoizado com cache limitado (512), `countTerm` normalizando
apóstrofo igual ao `containsTerm`. Bench sintético em Node no teste
(2.000 chamadas), sem alegar ganho no aparelho.

## Limites honestos

Android, MOBI no aparelho, chave real/CORS e banca continuam
pendentes de prova real. Nenhuma medição de velocidade foi
inventada: a pergunta "como deixar mais rápido" segue com o input
preparado para a Qwen, e otimização sem medir no aparelho não entra.
