# RPG Book Translator

[Português](README.md) | [English](README.en.md) | [Español](README.es.md) | [Guarani](README.gn.md) | [Français](README.fr.md) | [العربية](README.ar.md) | [Dansk](README.da.md) | [Deutsch](README.de.md) | [中文](README.zh.md) | [日本語](README.ja.md) | [Русский](README.ru.md) | [Slovenščina](README.sl.md) | [Українська](README.uk.md) | [Azərbaycanca](README.az.md) | [Italiano](README.it.md) | [Rumantsch](README.rm.md) | [فارسی](README.fa.md) | [Afrikaans](README.af.md) | [isiZulu](README.zu.md) | [isiXhosa](README.xh.md) | [Bahasa Indonesia](README.id.md) | [Esperanto](README.eo.md) | [Svenska](README.sv.md) | [Gaeilge](README.ga.md) | [Basa Jawa](README.jv.md) | [繁體中文（台灣）](README.zh-TW.md) | [हिन्दी](README.hi.md) | [한국어](README.ko.md) | [Türkçe](README.tr.md) | [Tiếng Việt](README.vi.md) | [ไทย](README.th.md) | [Polski](README.pl.md) | [Nederlands](README.nl.md)

Open-source HTML website/PWA to translate RPG books in the phone browser, published on GitHub Pages, with glossary, term checking and Markdown export.

Live site: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/

> Made by guca0, Rubik's Cube Human Rights, Claude, Muse and Google AI.
> Use your AI to translate RPGs, not to run corruption schemes.

Rubik's Cube Human Rights: https://humanrights.bio.link/
Patreon: https://www.patreon.com/c/rubikscubehumanrights — the AI costs two pianos a month.

## Project status

HTML/CSS/JavaScript MVP: choose a PDF, extract text page by page in the browser, import a glossary, translate in parts, audit with the Savage Worlds method, uniformize terms, check provenance/seams/structure and export Markdown, reports and a JSON project to resume later.

The site is a single-screen visual novel: the Goat Man presents the project and walks you through each step. One option only — "I'm Feeling Lucky": upload the PDF, mark what gets translated and what is reference material in the floating sidebar, choose any language (including little-known Indigenous languages, typed freely) and press the button. The interface itself is translated with Google Translate.

The intention is to free people: put the PDF in, get the translated book out, print it and face colonialism.

## Idea / method

- official sources rule the terminology;
- never invent a term;
- translate in parts, with progress saved;
- glossary with term-by-term provenance;
- uniformization across chapters;
- checking for wrong terms, seams and missing pages;
- typesetting back into the book, page by page;
- versioned final PDF, credit only on the credits page.

The mechanical part runs locally on the phone. The translation comes from the AI chosen by the user. This method uses other books as reference for translation and vocabulary. For example, to translate a SWADE module you need the core book, the companions and the rest of the already-translated books in the line.

## API for other software

Any software can use the Translator through a JavaScript module, an iframe with `postMessage`, or REST through a serverless Worker. Discovery lives in `api/v1/info.json`, the REST contract in `api/v1/openapi.json` and the full guide in [docs/API.md](docs/API.md).

```js
import { createProject, buildPrompt } from 'https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/api.js';
```

GitHub Pages serves the site, the JavaScript module and the discovery documents. Pages is static hosting and does not run POST, so the REST endpoints run through the code in `worker/` once published on a serverless service.

## AI options

1. **Manual copy/paste** — Google AI/Gemini, Claude, Muse, ChatGPT, DeepSeek, Qwen, Kimi or any chat.
2. **API with the user's own key** — Gemini/Google AI Studio, Anthropic Claude, OpenAI, OpenRouter, DeepSeek, Mistral, Groq and xAI/Grok.
3. **Generic OpenAI-compatible endpoint** — base URL, model and optional key.
4. **Local-network AI** — Ollama or LM Studio on a computer on the same network.
5. **On-phone AI, experimental** — a small model downloaded by the user, for drafts/offline use.
6. **Plain machine translation, draft only** — DeepL/Google Translate/MyMemory, with a warning to check terms.

Every option receives the same package: method, glossary, forbidden terms, page markers and output format. After the reply, the app runs checks before accepting the part. Logging into a chat alone does not let the site operate inside the person's AI; full automation requires the person's own API key.

## Vocabulary source hunter

Before translating, the app looks for vocabulary with provenance:

- on the phone, in folders authorized by the user: PDFs, glossaries, .md, .txt, .csv and existing translations;
- on the official/open internet: publisher, author/artist, official store, SRD/open content, errata, free previews, public glossaries, Wikipedia/Wikidata and catalogs;
- through permitted interfaces: official APIs, RSS, sitemaps and accessible public pages.

Examples: Pinnacle/Retropunk for Savage Worlds; Wizards of the Coast for D&D when official/open material exists; the artist's/author's official site for names and spellings.

Source ranking: official target-language book > official or user-checked glossary > official SRD/open content > official author/publisher page > catalog/Wikipedia > AI suggestion.

## Honest limits

Not every PDF works with the same quality.

- Works well: selectable text, chapters, one or two columns, simple/medium tables, art separate from text.
- Works with checking: dense tables, side boxes, index, character sheets/forms, maps and text around art.
- Needs OCR: scanned or image-only PDFs.
- Does not promise identical pages: manga/comics, formulas, code, signed contracts, password PDFs, form fields and art with embedded text.

On Android the recommended limits are 40 MB to translate, 20 MB of references and 60 MB total, removable on a better computer. The full automatic run still needs more testing with a real AI key.

## Rights and sources

This is a personal translation tool. Do not include in this repository original PDFs, complete translated books, extracted text, book art, AI keys or personal data.

The app does not download protected books through Soulseek/P2P, does not bypass login/paywalls and does not ignore `robots.txt`. Blocked sources become a link for manual opening. Files the user legally has on the device can be imported manually.

## Roadmap

### v0.1 — MVP

- Create a project from a PDF.
- Extract text page by page and generate Markdown with markers.
- Import a glossary.
- Translate in parts.
- Check wrong terms and missing pages.
- Export translated Markdown and reports.

### v0.2

- AI with the user's own key.
- Assisted uniformization and conflict reports.
- Page-by-page typesetting preview.

### v1.0

- Final PDF typeset page by page.
- Art placed back on the matching page.
- Project backup/restore.
- Release APK on GitHub.

## The band

Rubik's Cube Human Rights is Gustavo's (guca0's) jazz band, author of "Rubik's Cube Human Rights - The RPG! Explained in a coloring book". Recent albums include the Carnaval 2027 volumes. The Goat Man presents the Translator, and the band's music plays on the site.

- Page: https://humanrights.bio.link/
- Instagram: @rubikscubehumanrightsngo
- Patreon: https://www.patreon.com/c/rubikscubehumanrights

See also [README.nfo](README.nfo) and [RUBIKS-CUBE-HUMAN-RIGHTS.nfo](RUBIKS-CUBE-HUMAN-RIGHTS.nfo), hacker-group style, with the Patreon QR code in ASCII art.

## Documentation

- [Product specification](docs/especificacao.md) (Portuguese)

## License

MIT. See [LICENSE](LICENSE).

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
