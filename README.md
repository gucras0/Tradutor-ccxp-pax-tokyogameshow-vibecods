# Tradutor de Livros RPG / RPG Book Translator

[Português](README.md) | [English](README.en.md) | [Español](README.es.md) | [Guarani](README.gn.md) | [Français](README.fr.md) | [العربية](README.ar.md) | [Dansk](README.da.md) | [Deutsch](README.de.md) | [中文](README.zh.md) | [日本語](README.ja.md) | [Русский](README.ru.md) | [Slovenščina](README.sl.md) | [Українська](README.uk.md) | [Azərbaycanca](README.az.md) | [Italiano](README.it.md) | [Rumantsch](README.rm.md) | [فارسی](README.fa.md) | [Afrikaans](README.af.md) | [isiZulu](README.zu.md) | [isiXhosa](README.xh.md) | [Bahasa Indonesia](README.id.md) | [Esperanto](README.eo.md) | [Svenska](README.sv.md) | [Gaeilge](README.ga.md) | [Basa Jawa](README.jv.md) | [繁體中文（台灣）](README.zh-TW.md) | [हिन्दी](README.hi.md) | [한국어](README.ko.md) | [Türkçe](README.tr.md) | [Tiếng Việt](README.vi.md) | [ไทย](README.th.md) | [Polski](README.pl.md) | [Nederlands](README.nl.md)

Open-source HTML website/PWA to translate RPG books in the phone browser, published on GitHub Pages, with glossary, term checking and Markdown export. Live site: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/ — Rubik's Cube Human Rights: https://humanrights.bio.link/ — Patreon: https://www.patreon.com/c/rubikscubehumanrights

Site/PWA open-source em HTML para traduzir livros de RPG no navegador do celular, publicado pelo GitHub Pages, com glossário, conferência de termos e exportação em Markdown.

> feito por guca0, Rubik's Cube Human Rights, Claude, Muse e Google AI.
> Use sua ia para traduzir rpg e não para fazer esquema de corrupção.

## Estado do projeto

MVP em HTML/CSS/JavaScript: escolher PDF, extrair texto por página no navegador, importar glossário, traduzir por partes no modo copiar/colar, auditar pelo método Savage Worlds, uniformizar termos, conferir procedência/costuras/estrutura e exportar Markdown, relatórios e projeto JSON para retomar.

## Ideia

O aplicativo carrega o “treinamento” da tradução:

- fontes oficiais mandam na terminologia;
- nada de inventar termo;
- traduzir por partes, com progresso salvo;
- glossário com procedência termo a termo;
- uniformização entre capítulos;
- conferência de termos errados, costuras e páginas faltando;
- diagramação de volta no livro, página por página;
- PDF final versionado, com crédito só na página de créditos quando essa opção estiver marcada.

A parte mecânica roda local no celular. A tradução pode vir da IA escolhida pelo usuário.

## API para outros softwares

Qualquer software pode usar o Tradutor por módulo JavaScript, iframe com `postMessage` ou REST via Worker serverless. A descoberta fica em `api/v1/info.json`, o contrato REST em `api/v1/openapi.json` e o guia completo em [docs/API.md](docs/API.md).

```js
import { createProject, buildPrompt } from 'https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/api.js';
```

O GitHub Pages serve o site, o módulo JavaScript e os documentos de descoberta. Como Pages é hospedagem estática e não executa POST, os endpoints REST rodam pelo código em `worker/` quando publicado em um serviço serverless.

## Opções de IA

1. **Copiar/colar manual** — Google AI/Gemini, Claude, Muse, ChatGPT, DeepSeek, Qwen, Kimi ou qualquer chat. O app gera o prompt da parte e recebe a resposta colada.
2. **API com chave do usuário** — Gemini/Google AI Studio, Anthropic Claude, OpenAI, OpenRouter, DeepSeek, Mistral, Groq e xAI/Grok.
3. **Endpoint OpenAI-compatível genérico** — URL base, modelo e chave opcional, para serviços compatíveis.
4. **IA local na rede** — Ollama ou LM Studio em computador da mesma rede, via endpoint compatível.
5. **IA no celular, experimental** — modelo pequeno baixado pelo usuário para rascunho/offline.
6. **Tradutor automático comum, só rascunho** — DeepL/Google Translate/MyMemory com aviso de conferir termos, porque não seguem glossário como modelo de linguagem.

Toda opção recebe o mesmo pacote: método, glossário, termos proibidos, marcadores de página e formato de saída. Depois da resposta, o app roda conferência antes de aceitar a parte.

## Caçador de fontes de vocabulário

Antes de traduzir, o app procura vocabulário com procedência:

- no celular, nas pastas autorizadas pelo usuário: PDFs, glossários, .md, .txt, .csv e traduções já existentes;
- na internet oficial/aberta: editora, autor/artista, loja oficial, SRD/conteúdo aberto, erratas, prévias gratuitas, glossários públicos, Wikipédia/Wikidata e catálogos;
- por interfaces permitidas: API oficial, RSS, sitemap e páginas públicas acessíveis.

Exemplos: Pinnacle/Retropunk para Savage Worlds; Wizards of the Coast para D&D quando houver material oficial/aberto; site oficial do artista/autor para nomes e grafias.

Ranking de fonte: livro oficial PT-BR > glossário oficial ou do usuário conferido > SRD/conteúdo aberto oficial > página oficial do autor/editora > catálogo/Wikipédia > sugestão de IA.

## Limites honestos

Não é qualquer PDF com a mesma qualidade.

- Funciona bem: livro com texto selecionável, capítulos, uma ou duas colunas, tabelas simples/médias e arte separada do texto.
- Funciona com conferência: tabelas densas, caixas laterais, índice, ficha/formulário, mapas e texto ao redor de arte.
- Precisa OCR: PDF escaneado ou só imagem.
- Não promete igual: mangá/quadrinhos, fórmulas, código, contrato com assinatura/carimbo, PDF com senha, campos de formulário e arte com texto embutido.

Ao importar, o app deve diagnosticar o PDF e avisar o nível esperado antes de gastar IA.

## Direitos e fontes

Este projeto é uma ferramenta pessoal de tradução. Não inclua neste repositório PDFs originais, livros traduzidos completos, texto extraído, arte de livro, chaves de IA ou dados pessoais.

O app não baixa livro protegido por Soulseek/P2P, não fura login/paywall e não ignora `robots.txt`. Se uma fonte estiver bloqueada, ele mostra o link para abertura manual. Se o usuário já tiver um arquivo legalmente no aparelho, pode importar manualmente.

## Roadmap

### v0.1 — MVP

- Criar projeto a partir de PDF.
- Extrair texto por página e gerar Markdown com marcadores.
- Importar glossário.
- Traduzir por partes no modo copiar/colar.
- Conferir termos errados e páginas faltando.
- Exportar Markdown traduzido e relatórios.

### v0.2

- IA com chave do usuário.
- Uniformização assistida e relatório de conflitos.
- Prévia de diagramação página por página.

### v1.0

- PDF final diagramado página por página.
- Arte recolocada na página correspondente.
- Backup/restauração de projeto.
- APK de release no GitHub.

## Documentação

- [Especificação do produto](docs/especificacao.md)

## Licença

MIT. Veja [LICENSE](LICENSE).

### Quem é Rubik's Cube Human Rights / Who is Rubik's Cube Human Rights

Rubik's Cube Human Rights é uma banda de jazz que faz música de CARNAVAL e livros de colorir de RPG LET'S PLAY. No DriveThruRPG publica a série de mangás/livros de colorir do RPG (já no décimo primeiro volume), em pay what you want, para xerocar, imprimir e colorir ouvindo a música da banda. Discografia: álbuns Carnaval 2024, 2025, 2026 e 2027, com títulos longos sobre o carro stingray da DEFCON, a intervenção do PNUD na Bósnia e a língua portuguesa. Distribuição pela RouteNote para os serviços de streaming abaixo. Página: https://humanrights.bio.link/ — Patreon: https://www.patreon.com/c/rubikscubehumanrights

Rubik's Cube Human Rights is a jazz band that makes CARNAVAL music and RPG LET'S PLAY coloring books. On DriveThruRPG it publishes its RPG manga/coloring-book series (already at the eleventh volume), pay what you want, to xerox, print and color while listening to the band's music. Discography: Carnaval 2024, 2025, 2026 and 2027 albums, with long titles about the DEFCON stingray car, the UNDP intervention in Bosnia and the Portuguese language. Distributed by RouteNote to the streaming services below. Page: https://humanrights.bio.link/ — Patreon: https://www.patreon.com/c/rubikscubehumanrights

## Streaming — Rubik's Cube Human Rights

- [Spotify](https://open.spotify.com/artist/6TpTu5wCFKov9Z9sOOdzjP)
- [Apple Music / iTunes](https://music.apple.com/us/artist/rubiks-cube-human-rights/1790858653?uo=4)
- [Deezer](https://www.deezer.com/artist/298489131)
- [YouTube Music](https://music.youtube.com/playlist?list=OLAK5uy_loo9g5go1DV0dzWZta7rjRMWSqnDaHLiM)
- [YouTube](https://youtube.com/channel/UCk__pW8pXLwLfpKcbJyisug)
- [Qobuz](https://www.qobuz.com/ca-en/label/rubiks-cube-human-rights/download-streaming-albums/7654190)
- [Anghami](https://play.anghami.com/album/1076252458)
- [Instagram](https://www.instagram.com/rubikscubehumanrightsngo/)
- [Last.fm](https://www.last.fm/music/Rubik%27s+Cube+Human+Rights/Rubik%27s+Cube+Human+Rights+Carnaval+2024,+Vol.+1)

RouteNote: Amazon Music, Tidal, Boomplay, Pandora, Napster, KKBOX, FLO, Claro Música, Melon, Bugs!, AWA, NetEase, Kuack Media, JioSaavn, iHeartRadio, Nuuday, Tencent (QQ Music, Kugou, Kuwo, JOOX), Vibe, LINE MUSIC, CapCut, SoundCloud, TikTok, Facebook, Shazam, Resso, Zing MP3, Kanjian.
