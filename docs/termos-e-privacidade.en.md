# Terms of use and privacy (BYOK, LGPD) — 1.1 final

> **This is not legal advice.** It is an honest, plain-language map
> of what the program does, so each person can decide informed.
> Institutional use should go through the organization's own
> legal/DPO review. Detailed map (pt): `docs/privacidade-lgpd.md`.

## 1. BYOK regime and LGPD (Brazilian Law 13,709/2018)

- The Translator is **static code** running in the person's
  browser (GitHub Pages or any static hosting, including an
  internal network). **There is no backend of ours storing books,
  keys or translations**, and no central content database.
- **BYOK** (bring your own key): the AI key belongs to the person
  and text goes **from their browser straight to the provider they
  chose**, under that provider's terms. Over their own file and
  key, the person decides purpose and means — in LGPD vocabulary,
  they act as controller of their own material; the chosen AI
  provider is their processor/third party.
- Local storage (document, finished parts, glossary, saved keys
  if the person leaves saving on) stays **on their device**
  (IndexedDB/localStorage), with a delete button. **Mission Mode**
  (Advanced) turns off every disk write on this screen: tab RAM
  only, no resume — closing/killing the tab loses anything not
  downloaded.
- **Statistics**: there are **aggregate, anonymous counters**
  (visit, languages, format, error stage, aggregate country, day),
  batched, with no name, no content, no key, no stored IP — and
  an off switch (GPC/Do Not Track also respected). This is not
  content telemetry. Details and retention:
  `docs/privacidade-lgpd.md`.
- Third parties that may see the visit, as on any website:
  hosting (GitHub Pages/Cloudflare), the library CDN (SRI-checked),
  YouTube if music is on, Google Translate only for languages
  outside the 37 built-in ones, and the person's AI provider.
  None of this is hidden.

## 2. Public-faith limit (Brazilian Law 14,195/2021)

"Sworn translation (exact term)" mode is **deterministic material
assistance**: fidelity, glossary in charge, identified [T.N.]
notes, QA, SHA-256 hashes and a method/custody report. **Public
faith is the personal act of a registered Brazilian sworn
translator (TPIC)** — this site does not promise it, issues no
certificate, and a hash proves byte integrity, not that the
translation is correct.

## 3. AI output: human review is mandatory

The translation reflects inference by the model of the person's
provider. AI makes mistakes and can invent; glossary/QA reduce,
never eliminate. **Human review is mandatory** before any
official, legal, medical or commercial use. The project takes no
responsibility for third-party model hallucination or unreviewed
use — and says so on screen, in the report, and here.

## 4. License and warranty

Free software under **GNU AGPL-3.0** (from 1.1.44; up to 1.1.43,
MIT for its recipients). No warranty, per AGPL sections 15–16.
Support: `docs/suporte-sla.en.md`.

**Session log (1.1.48):** on this device only and only after first-open opt-in, keeps the last 200 screen events (button clicks, stages, errors) to report a problem — never typed text, keys, filenames or book text. Nothing is sent: it only enters a ticket if you preview it and click send. Toggle in Advanced, clear button in the dialog; Mission Mode keeps it in RAM only.

**Click heatmap (1.1.48):** local 8x12 grid counting clicks per screen region, no text or exact position; only enters a ticket with preview+click, cleared with the session log.
