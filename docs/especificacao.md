# Produto: Tradutor de Livros RPG (site/PWA + desktop)

> **Estado atual (08/12/2026):** site na versão 1.1 em desenvolvimento (build interno `labs65`) no navegador (Web, Android e iOS sem instalar), 37 línguas, pacotes desktop Linux `.deb`, openSUSE/Fedora `.rpm`, Windows `.zip` e macOS `.app` em `desktop/` (pacotes desktop seguem `labs44` até o fechamento); TempleOS fora por não ter rede. A primeira metade abaixo é a especificação original (época do APK) e fica como histórico; o guia da comunidade, no fim, é o estado atual.

## Ideia em uma frase
Um APK Android open-source, publicado no GitHub, que pega o “treinamento” da tradução Savage Worlds/SWADE — método, glossário, prompts, conferências e diagramação página por página — e transforma isso num aplicativo para traduzir o livro no celular.

Nome de trabalho: **Tradutor de Livros RPG**
Repositório sugerido: `savage-worlds-traducao-pt-br`
Crédito: feito por guca0, Rubik's Cube Human Rights, Claude, Muse e Google AI.

## Verdade importante do produto
O APK sozinho não vira o Muse. O que ele faz é carregar o treinamento e obrigar o fluxo certo:
- parte mecânica local no celular: extrair, dividir, conferir, uniformizar, diagramar, gerar PDF;
- parte de IA: o usuário escolhe como traduzir — chave própria de IA, ou modo copiar/colar para Google AI, Claude, Muse ou outra IA;
- o app impede os erros que já vimos: inventar termo, trocar Experiente/Calejado, perder página, vazar texto, misturar coluna.

## Fluxo do usuário
1. Escolher o PDF do livro no celular.
2. Escolher fontes de terminologia: glossário salvo, PDF oficial PT-BR fornecido pelo usuário, regras do projeto.
3. App extrai o texto página por página, em ordem de leitura, com mapa de páginas.
4. App divide em partes/capítulos e mostra progresso salvo.
5. Traduzir cada parte:
   - modo IA com chave do usuário; ou
   - modo copiar/colar: app gera o prompt da parte, usuário cola na IA, cola a resposta de volta.
6. App confere termos proibidos/errados, termos obrigatórios, costuras entre partes e concordância básica ao redor dos termos trocados.
7. App uniformiza termos entre capítulos e gera relatório de conflitos.
8. App rediagrama página por página: mesmo tamanho, duas colunas quando for o caso, arte da página correspondente, fonte ajustada para caber.
9. App gera PDF final versionado, com crédito só na página de créditos quando o usuário marcar essa opção.
10. App exporta também .md traduzido, glossário, relatório de procedência e relatório de conferência.

## Telas do APK
- Biblioteca: projetos/livros salvos, progresso, versão.
- Novo projeto: escolher PDF, idioma, sistema, glossário.
- Fontes: glossário, regras, PDFs oficiais de referência fornecidos pelo usuário.
- Extração: páginas, capítulos, palavras, alertas de tabela/coluna.
- Tradução: lista de partes, status, botão traduzir, copiar prompt, colar resposta.
- Conferência: termos errados, conflitos, costuras, páginas faltando.
- Diagramação: prévia página por página, fonte por página, arte, vazamento.
- Exportar: PDF, .md, glossário, relatórios, backup do projeto.

## Módulos técnicos
- Android nativo: Kotlin + Jetpack Compose.
- Banco local: Room/SQLite para projetos, páginas, partes, termos, relatórios.
- Arquivos: Storage Access Framework, sem pedir acesso total ao celular.
- PDF leitura/render: PdfRenderer do Android para prévia; biblioteca open-source de extração de texto/arte compatível com Android.
- PDF saída: gerador local de PDF com layout em duas colunas e ajuste de fonte por página.
- IA: adaptadores separados para provedores com chave do usuário e modo copiar/colar sem chave.
- QA determinístico: busca de termos rejeitados, maiúsculas/títulos/tabelas, contagem de marcadores de página, costuras, concordância simples.
- Loop verificar-corrigir: depois de traduzir, audita glossário/concordância/estrutura; correção local grátis primeiro (uniformizar + concordância), IA da pessoa só nas partes com problema (máx. 2 rodadas, correção só entra se melhorar); quadro de progresso por parte (pendente, traduzindo, auditando/corrigindo, pronto).
- Backup: exportar/importar projeto em .zip sem incluir segredos.

## Treinamento que vai dentro do app
- Método: fontes oficiais mandam; nada de inventar termo; SWADE Edição Aventura PT-BR prevalece sobre glossário colado.
- Glossário inicial Savage Worlds/SWADE com termos verificados e procedência.
- Prompts: traduzir por partes, uniformizar termos, conferir costuras, diagramar página por página.
- Checklist visual: vazamento, coluna, tabela, arte, número impresso, página faltando/duplicada.
- Regras de crédito/versão: rodapé só nos créditos quando marcado; versão sobe a cada correção.

## GitHub
- Código open-source do APK.
- Docs do método e prompts.
- Exemplos só fictícios/curtos para teste.
- Nada de PDF original, livro traduzido completo, texto extraído, arte de livro, chave de IA ou dado pessoal no repositório.
- Releases com APK assinado para instalar no Android.
- Issues/roadmap públicos; dados dos livros ficam no celular do usuário.

## MVP v0.1
- Criar projeto a partir de PDF.
- Extrair texto por página e gerar .md com marcadores.
- Importar glossário.
- Modo copiar/colar para traduzir por partes.
- Conferência de termos errados e páginas faltando.
- Exportar .md traduzido e relatório.

## v0.2
- IA com chave do usuário.
- Uniformização assistida e relatório de conflitos.
- Prévia de diagramação página por página.

## v1.0
- PDF final diagramado página por página.
- Arte recolocada na página correspondente.
- Backup/restauração de projeto.
- APK de release no GitHub.

## Opções de IA que funcionam de verdade
O app deve ter adaptadores, não uma IA fixa. Ordem recomendada de implementação:

1. **Copiar/colar manual** — funciona com Google AI/Gemini, Claude, Muse, ChatGPT, DeepSeek, Qwen, Kimi ou qualquer chat. O app gera o prompt da parte com glossário e regras; o usuário cola na IA e cola a resposta de volta. É o modo mais barato e o primeiro do MVP.
2. **API com chave do usuário** — Gemini/Google AI Studio, Anthropic Claude, OpenAI, OpenRouter, DeepSeek, Mistral, Groq e xAI/Grok. OpenRouter é útil porque uma chave acessa modelos de vários fabricantes; Groq/DeepSeek/Mistral/Gemini podem ter camadas gratuitas ou baratas conforme o plano do usuário.
3. **Endpoint OpenAI-compatível genérico** — campo para URL base, modelo e chave opcional. Isso cobre Together, Fireworks, DeepInfra, Cerebras, SiliconFlow, Hugging Face Inference e outros serviços compatíveis sem precisar programar um por um.
4. **IA local na rede** — Ollama ou LM Studio rodando num computador da mesma rede, acessados pelo celular via endpoint OpenAI-compatível. Bom para privacidade, mas exige computador ligado e cuidado para não expor o servidor sem senha.
5. **IA no próprio celular, experimental** — modelo pequeno baixado pelo usuário, via LiteRT-LM/MediaPipe ou llama.cpp/GGUF. Serve para rascunho/offline, mas tende a ser mais fraco e lento para livro inteiro; não deve ser a promessa principal.
6. **Tradutor automático comum, só como rascunho** — DeepL/Google Translate/MyMemory podem gerar base rápida, mas não seguem instrução/glossário como um modelo de linguagem; o app deve marcar esse modo como “rascunho, conferir termos”.

Regra de produto: toda opção recebe o mesmo pacote de treinamento — método, glossário, termos proibidos, marcadores de página e formato de saída. Depois da resposta, o app sempre roda a conferência determinística antes de aceitar a parte.

## Para quais PDFs funciona
Não é “qualquer PDF” com a mesma qualidade. O app deve classificar o arquivo antes de prometer resultado:

- **Funciona bem:** PDF de livro com texto selecionável, capítulos, uma ou duas colunas, tabelas simples/médias, arte separada do texto. É o caso típico de livro de RPG.
- **Funciona com conferência:** tabelas muito densas, caixas laterais, índice, ficha/formulário, texto ao redor de arte, notas de rodapé, mapas com rótulos. O app traduz e diagrama, mas marca páginas para revisão visual.
- **Precisa OCR antes:** PDF escaneado ou só imagem. Sem OCR bom, a ordem de leitura e as tabelas quebram.
- **Não promete igual:** mangá/quadrinhos com balões, matemática/fórmulas, código, contrato com assinatura/carimbo, PDF protegido por senha, documento com campos de formulário, arte com texto embutido. Nesses casos o app pode extrair/traduzir texto solto, mas não deve prometer página idêntica.
- **Regra de honestidade:** ao importar, o app mostra diagnóstico — texto selecionável ou imagem, páginas, colunas prováveis, tabelas, arte, risco de OCR — e diz o nível esperado antes de gastar IA.

## Caçador de fontes de vocabulário
O app deve procurar vocabulário antes de traduzir, com procedência registrada termo a termo:

- **No celular da pessoa:** com permissão e pastas escolhidas pelo usuário, localizar PDFs, .md, .txt, .csv, glossários e traduções que ele já tem; indexar localmente sem enviar para servidor.
- **Na internet oficial/aberta:** site da editora, página do autor/artista, loja oficial, SRD/conteúdo aberto, erratas, prévias gratuitas, glossários públicos, Wikipédia/Wikidata, catálogos bibliográficos e APIs públicas.
- **Interfaces permitidas:** API oficial, RSS, sitemap e páginas públicas acessíveis. Respeitar `robots.txt`, termos de uso, login e paywall; se estiver bloqueado, mostrar o link para abrir manualmente em vez de raspar escondido.
- **Exemplos de alvo:** Pinnacle/Retropunk para Savage Worlds; Wizards of the Coast para D&D quando houver material oficial/aberto; site oficial do artista/autor para nomes, termos e grafias.
- **Fora do produto:** baixar livro protegido por Soulseek/P2P, furar paywall/login, ignorar `robots.txt` ou redistribuir fonte. Se o usuário já tiver o arquivo legalmente no aparelho, ele pode importar manualmente; o app não busca pirataria por ele.
- **Ranking de fonte:** livro oficial PT-BR > glossário oficial/do usuário conferido > SRD/conteúdo aberto oficial > página oficial do autor/editora > catálogo/Wikipédia > sugestão de IA. Cada termo guarda fonte, página/URL e data.

## Riscos e limites honestos
- Qualidade da tradução depende da IA escolhida e das fontes que o usuário fornecer.
- PDF escaneado ou tabela muito densa pode exigir conferência manual.
- Arte embutida com texto em inglês continua sendo arte; o app não deve prometer traduzir dentro da imagem.
- Livro protegido por direitos autorais: o app é ferramenta pessoal; não redistribuir tradução/arte.

## Guia da comunidade — cada detalhe, sem juridiquês

### O fluxo, do começo ao fim
É simples: **1)** envie o livro (PDF, mangá ou legenda); **2)** se tiver glossário ou livros de referência já traduzidos, envie junto — opcional, mas são eles que mandam nos termos, e termo não se inventa; **3)** cole a sua chave de IA, que fica só nesta aba — não precisa escolher a empresa, o site reconhece pelo formato da chave (Watson abre o campo Project ID, Cloudflare abre o campo Account ID); **4)** escolha a língua, qualquer uma, escrita livremente; **5)** aperte um botão só: **“Traduzir — o livro sai na outra língua”**. O site lê página por página, traduz em partes, confere o resultado e só manda corrigir as partes com problema. Sai PDF diagramado página por página para imprimir, e também DOCX, EPUB, MOBI, HTML, Markdown (ZIP por capítulos), TXT e audiolivro. A escola de agentes é opcional e começa desligada (segunda chave, a IA barata traduz e a forte só corrige o que a auditoria apontar), e o IA Labs também começa OFF em toda abertura, mesmo colando a API. Todo o resto mora recolhido em **“Mais opções”**; a visual novel é skin opcional e o botão da união soviética alterna para a explicação direta de cada funcionalidade.

### Traduzir e Referência não são a mesma coisa
Na barra flutuante de uploads, cada arquivo é marcado como **Traduzir** (é ele que vai virar outro livro) ou **Referência** (é ele que manda no vocabulário). Referência é o livro básico, os compêndios e o resto da linha já traduzida: se um glossário qualquer brigar com o livro oficial, vale o livro oficial. Termo não se inventa aqui.

### A biblioteca local
Os livros de referência que você já subiu ficam guardados no seu próprio aparelho, com busca no texto: na próxima tradução você usa de novo sem subir tudo outra vez. Dá para exportar a biblioteca num arquivo, importar de volta e apagar o que quiser. Nada disso sai do celular. O aviso honesto: limpar os dados do site apaga a biblioteca junto — exporte antes se quiser guardar.

### Aprender com o livro
Na primeira tela, além de traduzir, dá para escolher **Aprender com o livro**. Você diz o tema e o objetivo, sobe o livro se tiver um — e a sua IA, com a sua chave, lê os livros subidos, as referências e a biblioteca local como fonte. Primeiro ela faz três perguntas para descobrir onde o seu entendimento para. Depois monta um caminho de passos curtos, um conceito de cada vez: ela pergunta, você prevê a resposta antes de ver a explicação, ela explica citando a página ou o trecho do livro, e pergunta de novo para conferir. A prática vem separada, com exercício novo, para não virar decoreba do exemplo. Tudo que você aprende vira um grafo de conceitos guardado no seu aparelho, com as ligações entre eles: dá para exportar, importar de volta e apagar. Limpar os dados do site apaga o grafo junto — exporte antes. Sem livro também funciona, só pelo tema, mas aí a IA avisa quando estiver pisando em terreno incerto. Tema e objetivo também dá para escrever na própria tela final, e o botão “Começar a aprender” sempre responde na tela: se faltar chave ou tema, ele diz o que falta e onde resolver, rolando até o aviso; a IA local já carregada, sem chave, também começa o diagnóstico.

E a aba Aprender não para na lição: o conceito aprendido **volta para revisão na hora certa** (você diz se esqueceu, se foi difícil, bom ou fácil, e isso marca a próxima volta); o grafo vira **mapa clicável** — toque num conceito e cai na lição ou na revisão dele; a **citação abre o trecho** da página citada, para conferir com os próprios olhos; os **flashcards exportam** em TSV para o Anki e em JSON; o **modo prova** é só prática, sem explicação, com **nota por capítulo** no fim; dá para **aprender em outra língua** que não a do livro, com os termos no original explicados na sua; e a sessão fica guardada no aparelho para **continuar de onde parou**. O grafo também vira **diagrama bonito exportável**: mapa de conceitos em volta do tema ou fluxo na ordem da lição, com prévia na tela e download em **SVG** (vetor, imprime nítido) e **PNG**, gerado no próprio aparelho a partir do grafo e dos passos — sem inventar conceito nem termo, o glossário continua mandando. Nada disso sai do seu celular: grafo, revisão, flashcards e sessão moram no navegador, entram no exportar/apagar tudo da privacidade e somem se você limpar os dados do site.

### Memória, retomar e revisar
Traduzir livro grande no celular não pode ser tudo ou nada. Cada trecho traduzido entra numa **memória de tradução** guardada no seu aparelho: se o mesmo trecho aparecer de novo — outro módulo da mesma linha, por exemplo — ele é reaproveitado sem gastar IA outra vez. O trabalho em andamento também fica guardado: fechou a aba, acabou a bateria, volta depois e aperta **Retomar onde parou**. No fim, a **revisão lado a lado** mostra original e tradução parte por parte; você edita o que quiser, salva (a memória aprende a correção) e reexporta sem traduzir de novo. Junto vem o **glossário vivo**, mostrando onde cada termo aparece no original e na tradução, e a **conferência de números, nomes e termos**, que aponta número que sumiu, nome próprio que mudou e termo proibido que escapou. Memória e retomada vivem no navegador: limpar os dados do site apaga, então exporte a memória para guardar.

### Os tipos, um por um
**Livro de RPG em PDF:** sai página por página, no tamanho do original, com a arte de volta no lugar, fonte ajustada para caber e crédito só na página de créditos. Onde não ficar igual, o relatório conta — aqui ninguém finge. **Mangá:** lê da direita para a esquerda, mesmo se já estiver traduzido em inglês; a fala entra no balão, mas a onomatopeia desenhada na cena fica intacta, com asterisco e tradução no rodapé. **Em lote:** vários capítulos de uma vez (CBZ, ZIP ou PDF por capítulo, ou um ZIP com uma pasta por capítulo) entram numa fila que traduz capítulo por capítulo, baixa cada CBZ quando fica pronto, junta balões de páginas seguidas numa chamada só à sua IA, reaproveita balão repetido da memória sem gastar a chave de novo e um capítulo que falha não derruba o resto — fica no relatório da fila para tentar de novo. Página a página, o canvas é solto depois de desenhar: lote grande não estoura a memória do Android. **Biblioteca em par de idiomas:** suba o mesmo livro ou capítulo no original e já traduzido, marque **Par: original** e **Par: traduzido** na barra de uploads — os trechos alinhados viram memória de tradução guardada no aparelho e os termos que se repetem nos dois lados viram glossário que manda na tradução nova (nome e onomatopeia inclusive). Vale para mangá, livro e legenda. **Escala:** a fila aguenta mil capítulos ou vários livros (livro também em lote, um por vez, baixado quando pronto), guardando no aparelho o registro do que já saiu — fechou a aba, volta e continua sem retraduzir o que já ficou pronto. **Comic:** esquerda para a direita, e a cor do balão é amostrada do original. **Legenda:** SRT, VTT ou ASS, tempos intactos, saída no mesmo formato.

### Exportar e ouvir
O livro sai em PDF diagramado, DOCX, EPUB, MOBI, HTML, Markdown ZIP por capítulos ou TXT — você marca o que quer na tela final. O audiolivro lê o livro traduzido por capítulos com a voz do seu aparelho; MP3 de verdade só com TTS e chave sua, e a tela avisa isso sem letra miúda.

### A música de fundo
Ao fundo toca a banda, dos três últimos álbuns Carnaval 2027, pulando faixa com menos de dois minutos porque faixa curta não rende royalties. Começa muda por regra do navegador e ganha som no primeiro toque, sem parar nem trocar de faixa quando você muda de tela. É um player só — dois players brigando pelo autoplay já quebraram a música uma vez, aprendemos.

### Estatísticas e privacidade
A página de Estatísticas mostra números crus, sem maquiar — os eventos viajam em lote (a fila fica no aparelho e sai no máximo a cada cinco minutos, ou ao sair da página), então o número pode atrasar alguns minutos, mas cada evento conta no dia em que aconteceu: visitas, tipo escolhido, línguas, o que começou, terminou e exportou, erros e país agregado. Não guarda IP, nome, conteúdo do seu livro nem sua chave. É para a comunidade ver o site funcionando, não para vigiar ninguém — e mesmo assim dá para desligar, na barra de uploads, em Privacidade neste aparelho. Lá também dá para não guardar nada sozinho no aparelho, exportar tudo que ficou guardado e apagar tudo num clique. A chave nunca é guardada: vive só na aba e vai direto para a IA que você escolheu. O mapa completo, com base legal, registro das operações e relatório de impacto em linguagem de gente, está em docs/privacidade-lgpd.md — sem substituir o jurídico.

### Limites, ditos na cara
Não é qualquer PDF com a mesma qualidade. Livro com texto selecionável vai bem; tabela densa, mapa e texto sobre arte pedem conferência; PDF escaneado precisa de OCR, que é heurístico e erra — por isso existe a tela de conferir página por página. No celular, arquivo grande demais pode faltar memória: traduza por partes. E a rodada automática completa ainda espera o teste de ponta a ponta com chave real da comunidade.

### API e PWA
Quem programa pode usar o Tradutor por módulo JavaScript, iframe ou REST — o guia está em docs/API.md. A API não guarda livro nem chave e não traduz sozinha: prepara, confere e diagrama; quem traduz é a IA de quem usa. E o site é instalável na tela inicial como PWA: instalado, abre como aplicativo e a música já entra com som.

Memória e glossário também trocam com outras ferramentas: **XLIFF/TMX** para a memória, **TBX** para o glossário. Isso não enfraquece o glossário — pelo contrário: TBX importado entra como referência, o **livro oficial continua mandando** onde houver conflito, e o glossário vivo com a auditoria de termos segue conferindo tudo. A revisão da aba Aprender usa **FSRS** (estabilidade, dificuldade e chance de lembrar). A biblioteca local **busca por significado** no próprio aparelho, sem baixar modelo. E há **IA local opcional**: texto local, transcrição Whisper e voz Kokoro do audiolivro sem chave — tudo só baixa modelo se você apertar, com o peso avisado antes, e roda no seu aparelho.

Mangá e comic têm **mapa de balões editável** na revisão: arraste para mudar a ordem de leitura, mexa a posição com as setas, escolha a fonte de quadrinhos; a limpeza do texto usa a cor ao redor do balão, e o glossário de nomes e onomatopeias manda — o livro oficial continua mandando. O CBZ sai com metadados ComicInfo e capa. Legenda tem **oficina própria**: deslocar a sincronia, consertar sobreposição e duração, conferir a leitura por segundo, guardar falante e estilo ASS, revisar junto do vídeo no aparelho e transcrever com Whisper local se você quiser.

Dá para **ler EPUB, MOBI e CBZ aqui mesmo** com o foliate-js, que só baixa quando você abre um livro. A biblioteca tem **busca estática local tipo Pagefind** além da busca por significado. Página pequena de mangá ganha **upscale Lanczos** leve. O **manga-ocr de ~117 MB** é opção avisada, nunca padrão.

### Ler tocando, anotar, imprimir, compartilhar, acessibilidade e offline
Depois de traduzir, dá para **ler tocando na palavra**: o glossário responde primeiro — o livro oficial manda —, depois a memória, depois o trecho original × tradução onde a palavra aparece. Termo sem fonte é dito sem fonte, nada de inventar. O glossário também vira **dicionário do livro**: cada termo é um verbete com exemplos tirados do próprio livro, quantas vezes aparece e o que não usar, exportável em Markdown.

Revisar virou trabalho de caneta: **anotações de revisão** — você marca um trecho da tradução, comenta o que está errado (erro, termo, estilo ou dúvida) e, quando juntar as notas, manda **todas para a sua IA corrigir de uma vez só**, com o glossário no prompt. Correção aplicada troca o trecho no livro e a nota fecha; trecho que a IA não achou exato continua aberto e contado, nunca some em silêncio. Anotações ficam no aparelho, exportam em Markdown/JSON e viajam dentro do projeto compartilhado.

Para papel, sai **caderno A4 frente e verso**: margem interna maior para encadernar (grampo, espiral ou brochura), espelhada frente/verso, capítulo em página nova e número de página — imprima virando na borda longa e confira a primeira folha. Para continuar em outro aparelho ou passar o trabalho adiante, o **projeto inteiro viaja num arquivo único**: livro, glossário, memória, biblioteca e anotações, sem chave de API. Contém o texto do livro, então compartilhe só com quem pode ler.

**Acessibilidade** na barra de uploads: fonte amigável à dislexia (só baixa se você ligar), contraste alto, texto grande, menos movimento e **voz da interface** com a voz do aparelho — ouvir esta tela ou ler ao trocar de cena. E **offline de verdade**: aperte “Guardar para usar offline” e telas, motores e cenas ficam no aparelho; sem internet o site abre igual, com biblioteca, memória e grafo locais. Vídeo das cenas e música continuam precisando de rede, e a tela diz isso.

E há **referência jurídica brasileira pública**: busca nas fontes oficiais (LexML, Planalto, Senado, Câmara), leis conhecidas abertas pela URN do LexML, e o artigo que você copiar da fonte oficial vira referência guardada com **artigo e linhas numeradas**, para citar e conferir. A hierarquia é a de sempre: livro oficial e glossário mandam, legislação pública fica **abaixo** deles — e nada disso é aconselhamento jurídico.

Aprender também ganhou **trilha do objetivo** (marcos até o que a pessoa quer fazer, com percentual), **exemplo tirado do próprio livro** com página, **erro que vira lição** (errou, o conceito volta na revisão e vira flashcard), **resumo de 1 página por capítulo** exportável, **perguntar ao livro só com citação** (sem fonte, a resposta honesta é que não achou; citação inventada é apontada na auditoria) e **progresso por capítulo e revisão do dia**, além de domínio estimado, previsão de revisões, dica progressiva sem entregar a resposta, flashcards cloze e refazer só os capítulos errados da prova.

### Exportação Obsidian
A biblioteca e grafo viram cofre Markdown ligado (`[[wikilinks]]`, índice, `Biblioteca/`, `Conceitos/`) com mapa em Canvas (`.canvas`), num ZIP gerado no aparelho.

### Explicação direta (botão da união soviética)

O padrão é direto e utilitário, sem historinha; a visual novel é skin opcional. Quem quer só a explicação abre `funcionalidades.html`: cada funcionalidade explicada direto, sem personagens e sem música, em página leve que cabe no Android. **Botão da união soviética é mod/skin do aplicativo inteiro**, não só página separada: nos créditos do tradutor, apertar troca para a explicação direta (cada função explicada + roadmap) sem sair do aplicativo; apertar de novo faz tudo sumir e volta ao tradutor, com cena, arquivos, estado e música continuando do mesmo lugar. A página direta continua como fonte do mesmo conteúdo, e no final dela o botão volta ao tradutor. Não há barra de botões no topo: a primeira página é KISS (livro + glossário opcional, chave, língua, um botão), e o resto mora em “Mais opções”, cada botão no seu menu e com explicação.

**Idioma do sistema, tradução própria:** o tradutor e a explicação direta abrem no idioma do sistema/navegador da pessoa, com o seletor para trocar (a escolha fica guardada no aparelho) e o botão da união soviética levando o idioma de um lado para o outro. Nas **37 línguas** dos READMEs a tradução é **própria do site** — dicionário nosso em `assets/i18n/`, carregado sob demanda e guardado para offline. Só se o idioma da pessoa fugir das 37 é que o **Google Tradutor** entra, como reserva para esse caso.


No Android em retrato, nada cobre o texto: a barra de uploads fica no fluxo da página, antes da cena, recolhida num botão grande; aberta, ela rola por dentro e empurra a cena, sem tapar diálogo, botões, idioma ou rodapé compacto.

E há **SRDs de RPG abertos oficiais num lugar só**, nas ferramentas do livro: D&D atual e 3.5, d20 Modern, Pathfinder/Starfinder atuais e 1e, Fate (incl. Spirit of the Century/Dresden), OpenD6, Fudge, True20, GUMSHOE, Dungeon World, Traveller Mongoose 1e, BRP, Blades in the Dark, Ironsworn e Cairn, com busca e link da fonte oficial; o trecho que você copiar de lá vira referência guardada com licença e linhas numeradas, abaixo do livro oficial e do glossário. Savage Worlds e 2d20 (Modiphius) não têm SRD aberto de cópia — só licença própria (fã/World Builders), sem reproduzir o livro — então o cartão mostra o link da licença e pede o seu livro oficial como referência.

## Tela dos agentes em tempo real

Durante a tradução do livro, a tela final mostra os agentes editando o documento: barra de progresso com percentual e parte atual, os papéis planejar, traduzir, auditar e corrigir acendendo conforme a etapa, registro das últimas ações, quadro por parte e o documento ao vivo com a última parte traduzida, mudando a cada parte pronta. É uma IA só, a da pessoa; os papéis são as etapas do trabalho.
O quadro de partes virou gestão de projeto (código próprio, sem copiar template): colunas por estado (pendente, traduzindo, auditando, corrigindo, pronto) que rolam de lado no Android, linha do tempo com um trecho por parte e largura proporcional às páginas, e carga de cada papel (planejar, traduzir, auditar, corrigir) em partes e páginas na fila, com o papel ativo destacado.

## Fase 7 — Packs comunitários

O pack é um JSON leve (`tradutor-pack-v1`, `assets/packs.js`): glossário (termo, tradução, proibidos, fonte), memória de tradução (trechos original × tradução com língua) e diagramação (perfil, lombada, crédito). **Não carrega o PDF nem a chave.** Exportar e importar moram em Mais opções da primeira página; importar valida o formato, conta termos e trechos na tela e aplica o perfil. A memória carrega trechos traduzidos — a tela avisa: compartilhe só o que você pode compartilhar. Quem já tem o livro original sobe o livro + o pack e gera o próprio PDF sem gastar IA; termo do pack não sobrescreve termo que a pessoa já tem (o livro oficial dela manda).

## Fase 8 — Testes de fogo

Suíte completa (`node --test tests/*.test.mjs`) verde a cada entrega, incluindo: livro sintético de 100 páginas traduzido com IA simulada (pool, ordem e tempo), pack ida-e-volta, CSP presente sem `unsafe-eval`, abertura leve travada em teste, grafia NFC/NFD tupi/sumério na memória e no glossário, noKey/URL local sem Authorization e professora local no loop. Teste que quebra é regressão: conserta-se o código, não se apaga o teste — limite só muda com justificativa no changelog (ex.: CSP na abertura).

## Procedência, revisão e soberania (pipeline)

Cada parte traduzida carrega a origem dela, do começo ao relatório:

- `mt` — máquina traduziu. É **rascunho**: em língua de poucos dados
  (guarani, tupi, sumério) a IA erra, então parte `mt` fica contada
  como "aguardando revisão de falante" no relatório e na procedência.
- `revisado` — pessoa editou e salvou na revisão lado a lado.
- `comunidade` — veio de pack comunitário ou memória verificada.
- `manual` — texto humano pronto (exemplo, tradução da comunidade).

A origem viaja junto: memória de tradução, pack comunitário e
TMX/CSV guardam o campo, e reusar um trecho revisado não o rebaixa
para máquina. O relatório de tradução e o arquivo
`procedencia-e-recomendacoes.md` mostram a contagem por origem, quantas
partes de máquina faltam revisar e a origem parte a parte.

**Soberania — livro restrito / só local.** Em Mais opções, o
interruptor "🔒 Livro restrito / só local" marca o livro: nada dele
sai do aparelho. Sem IA online, sem pesquisa de fontes (nem o título),
sem glossário gerado online e sem professora online no loop de
correção. Vale memória deste aparelho, pack comunitário e IA local
(Ollama/LM Studio em localhost). Se faltar parte, o pipeline para
antes de qualquer chamada de rede e avisa — conhecimento restrito
(ritual, sagrado, da comunidade) não é enviado "só um pouquinho".
É a prática dos princípios CARE de governança de dados indígenas:
quem decide é a comunidade dona do texto, e a memória exporta em
formato aberto (TMX/CSV) para ela levar os dados embora.

**Pack comunitário entra de verdade:** glossário do pack é mesclado
(o livro oficial continua mandando em conflito) e os trechos do pack
entram na memória com origem `comunidade`, vencendo a memória de
máquina — livro coberto pelo pack fecha 100% no aparelho, sem chave.

**CI:** `.github/workflows/ci.yml` roda a cada push/PR: sintaxe de
todos os módulos, os 23 testes do `qualidade.js`
(`node --test tests/qualidade.test.mjs`) e a suíte completa. O
`qualidade.js` é o mesmo arquivo, byte a byte, na Sala e no Tradutor
(sha256 conferido no `ci-local.mjs`); mexeu num, copia para o outro.
