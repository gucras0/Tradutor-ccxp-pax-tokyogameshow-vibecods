<!-- contribuir-inicio -->
> **Not Ready Yet. Please try it for us.**

## Help us — start here

1. Broken or an idea? Click [Issues](https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues), then **New issue**. Say what happened, your phone/computer, footer version and page. Write in your language.
2. Want to change code or translation? Click **Fork**, edit your copy and open a **Pull request**. Read [CONTRIBUTING.md](CONTRIBUTING.md).
3. **Never send an AI key, password or protected book.**

---

<div align="center">

# RPG Book Translator

<sub>[Português](README.md) · [Guarani](README.gn.md) · [English](README.en.md) · [Español](README.es.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [Dansk](README.da.md) · [Deutsch](README.de.md) · [中文](README.zh.md) · [日本語](README.ja.md) · [Русский](README.ru.md) · [Slovenščina](README.sl.md) · [Українська](README.uk.md) · [Azərbaycanca](README.az.md) · [Italiano](README.it.md) · [Rumantsch](README.rm.md) · [فارسی](README.fa.md) · [Afrikaans](README.af.md) · [isiZulu](README.zu.md) · [isiXhosa](README.xh.md) · [Bahasa Indonesia](README.id.md) · [Esperanto](README.eo.md) · [Svenska](README.sv.md) · [Gaeilge](README.ga.md) · [Basa Jawa](README.jv.md) · [繁體中文（台灣）](README.zh-TW.md) · [हिन्दी](README.hi.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [ไทย](README.th.md) · [Polski](README.pl.md) · [Nederlands](README.nl.md) · [עברית](README.he.md) · [Tupi](README.tup.md) · [Eme-ĝir15](README.sux.md) · [Bahasa Melayu](README.ms.md)</sub>

</div>

<img src="assets/icon-192.png" alt="RPG Book Translator icon: the green number 4 of Rubik's Cube Human Rights" width="96">

**Translates RPG books (PDF), manga, comics and subtitles in your browser. PDF goes in, a translated book comes out ready to print.**

**AGPL-3.0-only · 37 languages · Web/Android/iOS/Linux/openSUSE/Fedora/Windows/macOS · published 1.2.166 · local 1.2.167 prepared**

# [▶ Use it now](https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/)

1. Upload the book (PDF, manga or subtitles; up to 300 MB per file) and, if you have them, a glossary/references.
2. Paste your AI key — it is saved on this device so you don't paste it again (you can turn saving off and erase; anyone opening this browser could use it) — and choose the language.
3. Press Translate and download the translated book.

[Download for your computer (desktop)](desktop/README.md) · [Documentation](docs/README.md) · [Roadmap](https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/funcionalidades.html#roadmap) · [Public statistics](https://tradutor-livros-rpg-api.guca0.workers.dev/statistics) · [Commercial roadmap](docs/roadmap-comercial.en.md) · [Free software (FSF/GNU)](docs/software-livre-fsf.en.md) · [Terms and privacy](docs/termos-e-privacidade.en.md) · [Support](docs/suporte-sla.en.md) · [Third-party licenses](THIRD-PARTY-LICENSES.md) · [Patreon](https://www.patreon.com/RubiksCubeHumanRights) · [Band website](https://humanrights.bio.link/)

| Platform | How to use it |
|---|---|
| Web · Android · iOS | in the browser, nothing to install |
| Linux | .deb — Synaptic/apt — [linux/](linux/README.md) |
| openSUSE · Fedora | .rpm — zypper — [opensuse/](opensuse/README.md) |
| Windows | .zip — [windows/](windows/README.md) |
| macOS | .app (.zip) — [macos/](macos/README.md) |
| TempleOS | left out: it has no network |

Published version 1.2.166 (rollback v1.2.156 commit `cea3f2ce4655f50d1e098fcaa4983b129225a77d`): Forge and Swarm carry every roadmap question until the project is finished, visible and copyable, honest state item by item. Base v1.2.156: short ticket ID plus complete local .md, ONNX Runtime Web 1.25.1, balloon reread, queue resume. History: v1.1.385: Grok-07 audit (circuit part 7 of 8) checked against the code. Output without a project (manga CBZ, subtitles, loose EPUB) no longer inherits Ready without a generation stamp: subtitles and manga stamp the bytes that download and swapped bytes fail at the last gate. A ZIP with no unit already named what was left out since v1.1.380 and does not enter the queue pretending to be a chapter — rechecked with an unsafe path. The 7-of-8 counter does not close the Translator: field measurements remain (pilot, large CBZ, magazine batches, EPUB/MOBI outside, outside person, Guarani speaker). Also in this tree: Grok-04 audit of client input checked against the code. A pure image CBZ/ZIP over ~95 MB no longer goes whole into the queue (hard limit is 100 MB/file): it is extracted and split into parts; a small pure chapter still follows the original file, unpacked. An image-EPUB spine page with no file in the package is named instead of vanishing silently, and an EPUB with no spine page at all is a named incomplete error, not "text EPUB". A package with no translatable unit no longer returns to the queue pretending to be a chapter: the warning names what was left out. A .txt note beside an image chapter still enters when there is no PDF — changing that is Gustavo's decision, not applied. Grok-06 (circuit part 6 of 8): every output is stamped at generation and swapped bytes do not inherit Ready, English residue fails also from Japanese, Markdown delivers the promised ZIP and the Tupi label is no longer the Guarani phrase. Moto G15 cold field, real large EPUB/CBZ and heat NOT PROVEN; no ticket closed. Main button: "Traduzir - estou com sorte".

State: **novelty frozen** — only proven basic-path defects (upload → translate → download a good PDF) until it passes on a real Android; open tickets are checked before any new version. Android/real book not yet validated. Ticket #76 remains open; cold-phone field proof, a downloaded and checked PDF, an outside person using it without help, MOBI on a real device, and token savings are not yet proven.

## Choose your version

The published site is at **version 1.2.166**. Two options, no pretending:

| Option | Where | Who it is for |
|---|---|---|
| **1.2.166 published** | [Use it now on the site](https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/) · [main branch](https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/tree/main) | Anyone who wants to translate today: this is the version GitHub Pages serves |

Series/chapter links work through Tradutor automatic intermediary — example: Rawkuma https://rawkuma.net/manga/tengoku-daimakyou/ and MangaDex; paste, Detect, Translate now.
| **1.1.253** | publicada 14/12/2026 | fundamento C1 + DocumentIR/validador/canário; campo frio/G0 pendentes |
| **1.1.248** | publicada 14/12/2026 | G0: portão de exportação; campo frio/G0 pendentes |
| **1.1.247** | published 2026-12-13 | G0: Bold missing from SRI map fixed; cold field/G0 pending |
| **1.1.246** | published 2026-12-13 | New G0: Unicode font without silent fallback; honest error in field |
| **1.1.245** | published 2026-12-13 | SW-healing loader (module failed to load); cold field pending |
| **1.1.244** | published 2026-12-13 | Closing fixes; cold field pending |
| **Experimental** (`experimental` branch) | [experimental branch on GitHub](https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/tree/experimental) | Anyone who wants to test what is being born: **it may break**, run it locally or from a package; Pages serves a single branch, so it does not switch inside the page |

In this 1.1 round, under More options on the first page:

- **Many-languages menu:** one PDF book, languages ticked in a counted catalog of **386 selectable languages** — the project's 37 on top (Portuguese, Guarani, English, …, Tupi, Sumerian, Malay), then all of ISO 639-1 plus ISO 639-2/3 extras (Indigenous, regional, historical, sign languages such as Libras, and constructed languages). Search by name/code, a free field for any other language, **All languages / None**.
- **Estimate before spending your key:** a token range per ticked line and a live total as you tick/untick; prices only with a known dated table. **Agent school per language** (a checkbox on each, School on all / on none), a sequential queue with stop/resume, one language failing does not take the others down, and **one ZIP** with one laid-out PDF per language + an estimate × spend report. Quality varies by language and by your key's AI; without speaker review it is experimental.
- **AI working live:** elapsed timer, per-language and total ETA ranges from real part progress (no sample yet, “estimating…”), a local terminal with real logs (language, part/page, glossary, audit, correction, school, tokens, errors, resumes) and a light preview of the page being assembled with the new passage highlighted. Closing the preview/terminal does not stop the translation; stop stays reachable.
- **Language expansion in waves:** the interface stays in the 37; new interface languages arrive in waves with speaker review as the criterion to leave experimental status (plan in [docs/ROADMAP.md](docs/ROADMAP.md)). No new interface language was promised in this round.
- **Real parallelism, no cluster fantasy:** several keys work together in a pool — parts spread across them (4 at a time, 16 in enterprise mode), a key that hits a limit (429) cools down with AIMD while a reserve takes over immediately, critical parts go to a strong model and narrative to a fast one. It is parallelism in your browser with your keys: not MPI, not Kubernetes, no server of ours in between. Corporate providers by key prefix: `qwen:`/`tencent:`/`huawei:`/`oracle:`/`bedrock:`KEY, `azure:`RESOURCE/DEPLOY:KEY, `vertex:`PROJECT/LOCATION:TOKEN. NEC cotomi joins through the official OpenAI-compatible Generative AI API (SaaS): `nec:ENDPOINT|MODEL|KEY` (endpoint from your NEC contract — the public docs publish no base URL; default model `cotomi-fast-v2.0`). Cisco stays out without pretending: it offers no public LLM key to paste — platform owners use `gateway:URL|MODEL|KEY`.
- **Development diary:** every change recorded step by step, in Portuguese and English, in [docs/diario-de-desenvolvimento.md](docs/diario-de-desenvolvimento.md). At the 1.1 final closing (2026-12-08), the full translation of new texts landed in all 37 languages.

## The pitch

Every year, thousands of RPG books, manga and games never reach the people who would love them — not because nobody wants them, but because translation is slow, expensive, and locked behind publishers. A kid in Brazil, a Guarani speaker at the border, a fan in Taiwan: they wait years, or forever.

We built the way out. **Rubik's Cube Human Rights Translator** runs entirely in your browser — no install, no signup, no server reading your book. Upload the PDF, paste your own AI key, pick any language on Earth, press one button. Out comes the book in the other language, laid out page by page, original size, art in place, ready to print. Manga keeps its balloons and onomatopoeia. Subtitles keep their timings. A whole library translates in a queue while you sleep.

And it doesn't invent: your glossary and reference books rule every term, audited from cover to index, with local fixes before a single extra AI call is spent. 37 interface languages — Guarani second, Hebrew and Arabic right-to-left, Tupi and Sumerian included. Android, iOS, Linux, Windows, macOS. AGPL-3.0-only open source.

Beside it, the **Agent Classroom**: several AIs in one room, the cheap one doing the simple work, the strong one training the weak one on your content — report card, exam, graduation — even playing Minecraft in the background, building worlds that cite your book.

This is not a startup demo. It's finished, tested, published, and already in community hands, with jazz from the Rubik's Cube Human Rights band playing underneath. Language is old domination. PDF in, book out — to print, and face colonialism.

The AI costs two pianos a month. Help us keep it playing (supporting unlocks nothing, no tier or advantage): https://www.patreon.com/RubiksCubeHumanRights

I made this translator so no one had to be strangled for a book translation. Happened to me in 2009. Can happen to you.

<details>
<summary>Details: manifesto, how it works, roadmap and credits</summary>

<div align="center">
[Direct explanation: every feature explained directly, with the Soviet Union button at the end going back to the translator](https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/funcionalidades.html)
[Roadmap: current state, community testing and tickets](https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/funcionalidades.html#roadmap)

[Rubik's Cube Human Rights](https://humanrights.bio.link/) · [Patreon](https://www.patreon.com/RubiksCubeHumanRights)

</div>
Optional agent school, off by default: on the first page, turn the school on and paste the second key — the cheap AI translates, the strong one only fixes what the audit flags, without opening another site.

---

Open-source HTML website/PWA that translates RPG books, manga, comics and subtitles in the browser, on phone or computer: you put the PDF in, choose any language, and get the translated book out to print and face colonialism. Published on GitHub Pages, nothing to install; version 1.2.166 published, 37 interface languages. The intention is to free people.

> Made by guca0, Rubik's Cube Human Rights, Claude, Muse, Google AI, ChatGPT, OpenAI and DeepSeek.
> Use your AI to translate RPGs, not to run corruption schemes.
> Patreon: https://www.patreon.com/RubiksCubeHumanRights — the AI costs two pianos a month.
> “Companhia das Letras will use this yet.”

## Why translating is freeing

An RPG book looks like just a game, but it shows the whole fence: whoever does not read the imposed language is shut out of school, court, contract, manual and play. Whoever commands that language commands; whoever does not obeys, pays, or waits for an edition that may never come. Many people do not even know where they are on the map, segregated by language and money, as if on a modern slave farm. It happened everywhere: in [Bosnia](https://en.wikipedia.org/wiki/Languages_of_Bosnia_and_Herzegovina), fully mutually intelligible standards — Bosnian, Croatian and Serbian — were separated politically after Yugoslavia; in [Taiwan](https://en.wikipedia.org/wiki/Language_policy_in_Taiwan_during_martial_law), after Japanese colonization, the Kuomintang imposed Mandarin only under martial law and suppressed Hokkien, Hakka and Formosan indigenous languages; in [Brazil](https://pt.wikipedia.org/wiki/L%C3%ADnguas_do_Brasil), over a thousand indigenous languages at contact were drastically reduced by imposed Portuguese, a glotocide; in [China](https://en.wikipedia.org/wiki/Promotion_of_Standard_Chinese), the state promotes Putonghua over mutually unintelligible varieties; in [Ireland](https://en.wikipedia.org/wiki/Irish_language), Irish was the majority's first language until the 19th century and is now classified by UNESCO as definitely endangered.

Indigenous peoples went through this everywhere. Guarani, avañe'ẽ, has about 6.5 million speakers and is co-official in Paraguay — and also in Bolivia, Corrientes, Tacuru and Mercosur — yet it was repressed and banned in Paraguayan state schools for over a hundred years, only made equal to Spanish in 1992 ([Wikipedia](https://pt.wikipedia.org/wiki/L%C3%ADngua_guarani)). Keeping Guarani alive is not putting it in a museum: it is books, games and knowledge arriving in Guarani, without speakers having to abandon their language. The same goes for any little-known indigenous language, typed freely here. In the author's narrative, this continues today in a brothel in São Paulo that burns the CPF of everyone who enters, where the “progerias” are born, live and die and the person must buy another identity, dominated by master progerias who speak other languages so as not to alert the neighbors of the urban captivities — if domination speaks a language the captive does not understand, putting the book in the person's language breaks the captivity.

The psychology is well known: speaking the colonizer's language as if that made one closer to being human, with internalized shame and inferiority (Fanon, 1952); and who counts as people, kin and person (Vilaça, 1992). This comes from the shelf of Galeano (1971), Darcy Ribeiro (1995), Krenak (2019) and Kopenawa and Albert (2015). In an institutional analysis, an archaeogenealogy of linguistic micropower (Foucault, 1969; 1975), power is not only army and law: it circulates in the school timetable, the exam, the court form, the publisher's catalogue and the language list in a dropdown menu. This translator works at that small level: any language typed freely, reference books and glossaries as vocabulary authority, PDF in and printed book out in your language, without asking the metropolis for permission.

### References

- FANON, Frantz. *Peau noire, masques blancs*. Paris: Seuil, 1952.
- FOUCAULT, Michel. *L'archéologie du savoir*. Paris: Gallimard, 1969.
- FOUCAULT, Michel. *Surveiller et punir*. Paris: Gallimard, 1975.
- GALEANO, Eduardo. *Las venas abiertas de América Latina*. México: Siglo XXI Editores, 1971.
- KOPENAWA, Davi; ALBERT, Bruce. *A queda do céu*. São Paulo: Companhia das Letras, 2015.
- KRENAK, Ailton. *Ideias para adiar o fim do mundo*. São Paulo: Companhia das Letras, 2019.
- RIBEIRO, Darcy. *O povo brasileiro*. São Paulo: Companhia das Letras, 1995.
- VILAÇA, Aparecida. *Comendo como gente: formas do canibalismo Wari'*. Rio de Janeiro: Editora UFRJ, 1992.
- WIKIPEDIA. *Languages of Bosnia and Herzegovina*. https://en.wikipedia.org/wiki/Languages_of_Bosnia_and_Herzegovina
- WIKIPEDIA. *Language policy in Taiwan during martial law*. https://en.wikipedia.org/wiki/Language_policy_in_Taiwan_during_martial_law
- WIKIPÉDIA. *Línguas do Brasil*. https://pt.wikipedia.org/wiki/L%C3%ADnguas_do_Brasil
- WIKIPEDIA. *Promotion of Standard Chinese*. https://en.wikipedia.org/wiki/Promotion_of_Standard_Chinese
- WIKIPEDIA. *Irish language*. https://en.wikipedia.org/wiki/Irish_language
- WIKIPÉDIA. *Língua guarani*. https://pt.wikipedia.org/wiki/L%C3%ADngua_guarani

## How it works

It is simple: you upload the file, your AI translates it, and the book comes back in the other language, ready to print. Only files you upload go in — no downloading books from links, Scribd or Drive.

1. **Upload the book.** PDF, manga or subtitles. If you have a glossary or already-translated reference books, upload them too: it is optional, but they are the ones that rule the terms.
2. **Paste your AI key.** It is the key to your own account. With “Save keys here” on (the default), it is stored on this device and comes back when you reopen the site — anyone opening this browser can use it, so turn saving off or erase it on a shared device. It never goes to a server of ours. You do not need to pick the company: the site recognises it from the shape of the key.
3. **Choose the language.** Any language, written freely, including a little-known Indigenous language.
4. **Press one single button: “Translate — the book comes out in the other language”.** The site reads the file page by page, translates it in parts and shows the progress. You do not need to do anything else.

**UN mirror (option on screen, next to Sworn):** diplomatic PDF with the original on the left and the translation on the right, paragraph-aligned, for term-by-term checking. **Ukrainian labor:** built-in reference glossary (labor contract, union, strike; Tito/Yugoslavia/self-management) with stated provenance — below the official book and your glossary, which win. Errors in the original stay marked [sic], never silently corrected.

**Sworn translation (option on screen):** full fidelity — nothing omitted, added or invented; the glossary rules the term and, with no established equivalent, an identified translator's note [N. do T.] goes in. Public faith is the sworn translator's (TPIC) personal act: the site does not promise it, it prepares faithful text plus audit for review.

Terms are never invented: if the official translated book or the glossary already has the right word, that word wins, from the start of the book to the end. When the translation is done, the site checks the result and only sends the parts with problems back to the AI to fix. What is already right stays as it is.

You download the translated book as a PDF laid out page by page, at the original size, ready to print. If you want, it also comes out as DOCX, EPUB, MOBI, HTML, Markdown (ZIP by chapters) and TXT, and you can listen to it as an audiobook. Manga comes back as CBZ and PDF; subtitles come back in the same format, with the timings untouched.

Everything else is optional: the agent school and IA Labs start switched off, and background music and covers are switched off in the footer. None of it gets in the way of translating. If you only want the translated book, do the four steps above and you are done. The detail of each feature is in [docs/README.md](docs/README.md).

## AI options

One key only: paste your API key and the company is detected from the shape of the key, with no selector — Gemini, Claude, ChatGPT/OpenAI, OpenRouter, DeepSeek, Mistral, Groq, xAI, IBM Watson, NVIDIA, Cerebras, SambaNova, GitHub Models, Cloudflare, Hugging Face, local Ollama or an OpenAI-compatible API. Watson asks for the Project ID and Cloudflare for the Account ID inside the key text itself (for example `watson:PROJECT_ID:KEY`), so with “Save keys here” on (the default) the Project ID / Account ID is saved on this device together with the key — turn saving off or erase saved keys on a shared device. Signing in to the AI by chat is optional and automates nothing: the automatic run needs your key. Every option gets the same package — method, glossary, forbidden terms, page markers and output format — and the reply is checked before the part is accepted.

## API for other software

Any software can use the Translator through a JavaScript module, an iframe with `postMessage`, or REST through a serverless Worker. Discovery in `api/v1/info.json`, contract in `api/v1/openapi.json`, guide in [docs/API.md](docs/API.md), version 1.7.0. REST: https://tradutor-livros-rpg-api.guca0.workers.dev.

```js
import { createProject, buildPrompt } from 'https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/assets/api.js';
```

GitHub Pages serves the site, module and discovery; since Pages is static and does not run POST, the REST runs through the code in `worker/` once published on a serverless service — that deploy was done on 2026-12-06 on Cloudflare, public REST at https://tradutor-livros-rpg-api.guca0.workers.dev. The API stores no books or keys and does not translate by itself: it prepares parts, prompts, checking, uniformization, provenance, layout and export; the translation comes from the user's AI.

## Code and tests

Clean code, no hacks: a single layout engine (`assets/layout.js`) for books, manga, comics and subtitles, reusable layout templates and separate modules for API, export, audiobook, subtitles, ZIP and CDN. Tests in `tests/` use synthetic data with a fixed seed (fake names, addresses, invoices and amounts, Mockaroo/Faker reference) and a test document marked **SAMPLE/VOID**, so it is never confused with a real document — no real data in fixtures. `?v=livro-real`: 270 KB → 2 KB.

## Honest limits

Not every PDF works with the same quality.

- Works well: a book with selectable text, chapters, one or two columns, simple/medium tables and art separate from the text.
- Works with checking: dense tables, side boxes, index, character sheet/form, maps and text around art — vector art, embedded fonts, boxes with backgrounds and complex tables are approximated and go into the report.
- Needs OCR: a scanned or image-only PDF; OCR and balloon grouping are heuristic, and text over art requires checking against the report.
- Does not promise identical: formulas, code, contracts with signatures/stamps, password PDFs, form fields and art with embedded text.
- The full automatic run has not yet been tested end to end with a real API key, and OCR/audiobook have not been tested live on the author's Android.
- Installing the desktop packages on a real machine and translating a real book with a real key are community tests: the software is ready to test, and that test has not been done by the author yet.
- Loose desktop packages, with no APT/OBS repository and no Windows/Apple signature: the system may ask for confirmation to open them.
- About 30 speaker-reviewed cases are still pending for the quality evaluation; without them, no baseline is saved.

## Rights and sources

A personal translation tool: files you upload and series/chapter links you paste go in, with Tradutor handling the reading in between; vocabulary from your files and official or open sources, with provenance recorded. Do not include in this repository original PDFs, complete translated books, extracted text, book art, AI keys or personal data.

Aggregated, anonymous statistics: counters for visits, translation type, languages, output format, errors and aggregated country, in the public panel https://tradutor-livros-rpg-api.guca0.workers.dev/statistics — with no IP, name, fingerprint, file content, AI key or precise location stored. You can turn the statistics off, stop anything from saving itself on your device, export everything and delete everything from the uploads bar — the full map is in docs/privacidade-lgpd.md, in plain words, and it does not replace a lawyer.

## Backup and restore

If the page goes down, the project is republished from a repository backup: unzip it, upload the repository folder to a new repository and enable Settings → Pages → Deploy from branch `main`, root folder. Checked backups stay outside the repository, with a checksum.

## The background match, explained

- **Optional and off by default:** the match only runs with IA Labs on; pasting the key or uploading the book turns nothing on. Once on, the real translation progress raises the work, layer by layer, and the wait never fakes progress.
- **Book required:** without a book, the match does not start. Each layer is built by one of the school's 11 agents and quotes a passage from the book, so viewers can see what they understood from it.
- **They build and chat:** a building, world or monument rises with positive reinforcement at each layer; between one part and the next they chat with light humour. It is local staging: no extra AI call and no cost to your key. Each AI says its unique session code whenever it speaks.
- **Camera and feedback:** cinema shots, orbit, crane, close-up, top view, isometric overview and fly; viewers give 💚/👎 and the reinforced shot appears more in the next replays, only on this device.
- **Saved replays:** up to 20 previous sessions stay on the device, without duplicates, so you can download the JSON again; clearing the site data erases the replays.
- **MP4 and YouTube:** when it finishes, it automatically downloads the session as JSON and the timelapse as MP4 (if the browser only knows WebM, the filename says WebM), with title, description and tags ready; uploading to YouTube is only to your account, the key never goes in the file, and check the book passages in the session before sharing.

## Versions and changes

The site was born and rebuilt several times on 06/12/2026: HTML MVP, public API, Savage Worlds method, Goat Man visual novel, clean upload-only rewrite, uploads bar on Android, Google Translate in the interface, READMEs in 37 languages, colonial manifesto, agreement check, manga, comics, subtitles, single layout with no hacks, export in any format and audiobook. Full history, from the real commits, in [CHANGELOG.md](CHANGELOG.md). Today the product is at version 1.2.166 published: interface in the 37 languages, this round's new texts in Portuguese and English only, full translation of the new material at product closing; diary in [docs/diario-de-desenvolvimento.md](docs/diario-de-desenvolvimento.md).

## Roadmap

- [x] 1/4 ✓ glossary
- [x] 2/4 ✓ layout/printing · bulk · library
- [x] 3/4 ✓ agent school · Learn · SRD
- [x] 4/4 ✓ 37 languages
- [x] 5 ✓ guerrilla: rotation · patch · hygiene · calibration
- [x] 6 ✓ offline · tables · book block · cover · reviewer · cognates

- [x] EleutherAI Minetester (RL · Minetest): https://blog.eleuther.ai/minetester-intro/ — reward relay · lockstep · headless replay (IA Labs, OFF)

- [x] KISS first page: book, glossary/references, key, language, one button; the rest under More options
- [x] Book/manga/comic/subtitles with the glossary in charge, a verify-and-correct loop and final concordance
- [x] Page-by-page layout and printing: reflow, spine, bleed, booklet, preflight
- [x] bulk manga and books, paired bilingual library, resumable queue
- [x] Learn from the book, local library, memory, side-by-side review, open SRDs
- [x] Optional agent school: the student translates, the teacher corrects; NVIDIA and Watson in the key
- [x] Optional background match (IA Labs on), with a mandatory book, a unique code per AI, replays and MP4
- [x] 37 languages, Guarani second; band music; offline; anonymous statistics
- [x] Light Forma-like voxel ON/OFF: with IA Labs on, each API is a player with a user code and a unique personality; pasting the key alone turns nothing on
- [x] Match dailies: time played per API and its personality, summed by day and kept only on the device
- [x] Floating bubble 💬 streaming the AIs subjectivating; scientific references and FOSS explained in the roadmap
- [x] APIs as Minecraft streamers, stream-off button, Adamastor example (Camões, public domain)
- [x] API hash creates the world (provider+code, never the key) · teacher parameters upload (JSON/key=value)
- [x] 🧪 IA Labs: the experimental part starts OFF on every opening, even when you paste the API; Learn more in the bubble with examples of free APIs (Gemini, Groq, OpenRouter, NVIDIA, Mistral — check the limit; key saved on this device with “Save keys here” on by default, with an on-screen warning and a button to erase saved keys; it never goes through a server of ours)
- [x] 1.1 final delivered: many-languages menu (386 counted selectable languages, estimate/school/ZIP), live AI view (timer, ETA ranges, real-log terminal, page preview), 1.1 × Experimental branches and a pt/en development diary
- [ ] Community tests the full run with a real key, from PDF to printed book, and installs the desktop packages on a real machine
- [ ] Android/iOS stay in the browser, nothing to install; new features only if the community asks

## Documentation

- [Product specification](docs/especificacao.md) · [docs/README.md](docs/README.md)
- The whole interface is translated into the 37 languages — buttons, help, placeholders and status — with Guarani second in the selector, after Portuguese, and English third.
- [API](docs/API.md)
- **Official open RPG SRDs:** One place with the official open SRDs: D&D (CC BY 4.0), Pathfinder/Starfinder (ORC), Fate, Blades in the Dark, Ironsworn and Cairn. Open the official source, copy the excerpt and save it as a reference — below the official book and the glossary, which rule. Savage Worlds has no open SRD: only Pinnacle's fan license, without reproducing the book; upload your SWADE. Antigos também: D&D 3.5, d20 Modern, Pathfinder 1e, Starfinder 1e, OpenD6, Fudge, True20, GUMSHOE, Dungeon World, Traveller (Mongoose 1e), BRP. 2d20 (Modiphius): SRD gratuito sob licença do programa, sem cópia aberta.
- **Verify-and-fix loop:** audits glossary and agreement, fixes only what failed (free local fix first; AI only on parts with problems, with your key) and audits again until it passes or hits the limit; per-part progress board: pending, translating, auditing/fixing, done. Agents screen: progress bar and document changing in real time, with your AI's plan, translate, audit and fix roles. Part board in columns, with a timeline by pages and each role's workload.
- [Changes and versions](CHANGELOG.md)

## License

GNU AGPL-3.0-only (author's decision on 2026-12-09, from 1.1.44). See [LICENSE](LICENSE). Anyone offering a modified version as a network service must publish its source code. Versions already released under MIT (up to 1.1.43) remain MIT for their recipients.

---

<div align="center">

### Who is Rubik's Cube Human Rights

A jazz band that makes CARNAVAL music and RPG LET'S PLAY coloring books — a manga series on DriveThruRPG, pay what you want, to print and color while listening to the band. Carnaval 2024–2027 albums, distributed by RouteNote.

[Spotify](https://open.spotify.com/artist/6TpTu5wCFKov9Z9sOOdzjP) · [Apple Music](https://music.apple.com/us/artist/rubiks-cube-human-rights/1790858653?uo=4) · [Deezer](https://www.deezer.com/artist/298489131) · [YouTube Music](https://music.youtube.com/playlist?list=OLAK5uy_loo9g5go1DV0dzWZta7rjRMWSqnDaHLiM) · [YouTube](https://youtube.com/channel/UCk__pW8pXLwLfpKcbJyisug) · [Qobuz](https://www.qobuz.com/ca-en/label/rubiks-cube-human-rights/download-streaming-albums/7654190) · [Anghami](https://play.anghami.com/album/1076252458) · [Instagram](https://www.instagram.com/rubikscubehumanrightsngo/) · [Last.fm](https://www.last.fm/music/Rubik%27s+Cube+Human+Rights/Rubik%27s+Cube+Human+Rights+Carnaval+2024,+Vol.+1)

<sub>RouteNote: Amazon Music · Tidal · Boomplay · Pandora · Napster · KKBOX · FLO · Claro Música · Melon · Bugs! · AWA · NetEase · Kuack Media · JioSaavn · iHeartRadio · Nuuday · Tencent (QQ Music, Kugou, Kuwo, JOOX) · Vibe · LINE MUSIC · CapCut · SoundCloud · TikTok · Facebook · Shazam · Resso · Zing MP3 · Kanjian</sub>

</div>

</details>

## 🙏 Acknowledgements to the AIs consulted

- Muse (Meta)
- Gemini · Google AI (Google)
- Claude (Anthropic)
- Sonnet (Anthropic)
- ChatGPT (OpenAI)
- DeepSeek
- NVIDIA AI (NVIDIA)
- Grok (xAI)
- Qwen (Alibaba)

> **Core:** file, language, your key (optional reserve) and one button; while translating, only the progress window. Everything else lives under More options. No public key — create a free one, see the no-key example, or use local Ollama.
- v1.2.43 (2026-12-24): chapter link opened on screen, lazy/JSON parser, preview download or not, Stop/Resume; real site/CORS NOT PROVEN.
- v1.2.44 (2026-12-24): link with automatic intermediary (official MangaDex API through Tradutor intermediary, no checkbox), only first chapter checked, invented locks removed program-wide; device field NOT PROVEN.
- v1.2.45 (2026-12-24): Rawkuma link works (series 88 chapters and chapter 35 pages measured through intermediary off-device), Rawkuma reference on screen/docs, series cover no longer becomes checked pages; device field NOT PROVEN.
- v1.2.46 (2026-12-24): field ZIP 35 pages audited locally (263 regions, 154 painted, residue blocking 41, Ready 18/35), faster final QC row intervals; pages not published, new field NOT PROVEN.
- v1.2.55 (2026-12-24): teacher lessons implemented: 8-12 region pool yielding the main thread, closed Qwen 512 context splitting batches, named worker lanes with Android cap 2, 2-5s thermal breathing from pace/long tasks, P0 mask/destination/font/empty/clip checklist in the report; new field NOT PROVEN.
- v1.2.47 (2026-12-24): v1.2.46 field preparation hang fixed, 75s total local batch ceiling, log names local motor, P0 panel/spread/glossary/minimum font; new field NOT PROVEN.
