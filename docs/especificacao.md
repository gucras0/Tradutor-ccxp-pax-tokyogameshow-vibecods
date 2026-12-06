# Produto: APK open-source para traduzir livro de RPG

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
