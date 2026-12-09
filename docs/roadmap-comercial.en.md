# Commercial roadmap — from open source to commercial use

*Written 2026-12-09, about version 1.1.41. Context: a postgraduate
exam (Prof. Dr. André Luiz Vizine Pereira, UNIFESP) and the author's
stated idea: "Our idea is to enter the market." This document is
honest: it separates what exists, what is missing, and what is the
author's decision. No price is invented here.*

## What already exists (real commercial base)

- **A working product in the browser, no install**: static site
  (GitHub Pages), Android first, one screen: file + training load +
  keys + language + Translate. PDF/manga/subtitles/text in; translated
  book with selectable text out (PDF, EPUB, MOBI, DOCX, HTML,
  Markdown, TMX).
- **BYOK model (the key belongs to the person)**: no public key, no
  AI cost of ours per user. Providers detected from key format,
  several at once with rotation and reserve: Gemini, Claude, ChatGPT,
  NVIDIA, Groq, OpenRouter, DeepSeek, Mistral, xAI, Cerebras, Hugging
  Face, GitHub Models, SambaNova, Cloudflare, IBM Watson/watsonx,
  Qwen/Bailian, Oracle, Azure, Amazon Bedrock, Google Vertex, Tencent
  Hunyuan, Huawei MaaS (1.1.41) and NEC cotomi SaaS (1.1.43, contract
  endpoint), OpenAI-compatible gateway/custom, and local Ollama. Cisco
  honestly declared out (no public LLM key; platform owners use the
  gateway).
- **Real in-browser parallelism**: key pool, 4 parts at a time (16 in
  enterprise mode), AIMD, reserve takes over at limits. Not
  MPI/Kubernetes — stated in the README.
- **"Virtual machine" live preview** (1.1.39/1.1.40): the PDF page
  being translated with the AIs working on it. A sellable demo: the
  client watches the book being translated.
- **Sworn mode with an honest disclaimer**: exact terms, reinforced
  QA, SHA-256 hash in the report — and the notice that public faith
  (fé pública) is the personal act of a sworn translator (TPIC,
  Decree 13.609/1943 and Law 14.195/2021); the site does not promise
  it.
- **Public aggregated anonymous statistics**, batched, with no book,
  no key, no text.
- **Auditable engineering**: development diary with every decision,
  local tests (`ci-local`), numbered external review Q-001..Q-049
  checked item by item, one commit per round. For an exam board or a
  corporate client, that is the quality history.
- **Current license: GNU AGPL-3.0** (`LICENSE`, official GNU text;
  author's decision on 2026-12-09, applied in 1.1.44). Versions
  already released under MIT (up to 1.1.43) remain MIT for their
  recipients; AGPL applies from 1.1.44 onward. A privacy/LGPD
  document already exists
  (`docs/privacidade-lgpd.md`), written without legalese.

## Phase 1 — Field and validation (before selling)

Companies buy what was tested. Pending, not declared validated:

- [ ] Author's Android retest of recent versions (scanned training
  load + local OCR, stop/resume without re-spending,
  close/minimize/F5 restore, live preview).
- [ ] MOBI on the author's real device (accents, title, chapters).
- [ ] Real key for each corporate provider, including browser CORS
  for Tencent and Huawei (untested without a key).
- [ ] Speaker cases (~30, form already exists): the speaker never
  sees machine output; only then is an evaluation baseline saved.
- [ ] **Minimal field protocol (input party, 1.1.46)** — smallest test
  proving the cluster without burning quota: entry-level phone
  (4 GB RAM), 8 pages of open SRD (rules + 1 dense table, ~22k
  chars), 2 free keys (Gemini + Groq), one normal run and one sworn
  run with a 50-term glossary; mid-stream on part 2, kill the tab in
  the Android task manager, reopen and Resume. Passes if: no tab
  crash/forced reload, interactive window streams before the heavy
  part (no blank screen >15s), resume spends only the missing part,
  8 pages in <45s with no 429, US$ 0 on free tiers. Fails on crash,
  re-translating a finished part, or >90s without a rate error.
  **Not yet executed** — this is the pending Android retest, now with
  a script and pass/fail criteria.
- [ ] One large real book end to end with a real key, cost and time
  measured and published.

## Phase 2 — Legal

- [x] **License: GNU AGPL-3.0, decided and applied (1.1.44).**
  The author decided on 2026-12-09 and chose AGPL-3.0 over classic
  GPL: the product runs in the browser and can be hosted by a
  company, so anyone offering a modified version as a network
  service must publish its source (the AGPL network clause classic
  GPL lacks). Honest effects:
  - Commercial use stays allowed (deploy, support, train, host for
    a fee) — AGPL forbids closing the source of a modified version
    offered over a network.
  - Part of the corporate market avoids AGPL; a client wanting a
    closed version needs a separate commercial license from the
    author (dual licensing is his future decision, not promised).
  - Versions up to 1.1.43 were released under MIT and remain MIT
    for their recipients — a granted license is not revoked; AGPL
    applies from 1.1.44 onward.
  - Third-party dependencies checked at the switch: nothing
    incompatible bundled — libraries load from CDN under their own
    licenses (PDF.js/Tesseract Apache-2.0, pdf-lib/fontkit MIT,
    JSZip MIT/GPL, Noto fonts OFL), all AGPL-3.0-compatible with
    their notices preserved; the repo's own code is the author's.
  - [ ] Before accepting significant external contributions: record
    the contributor's agreement to AGPL-3.0 (changing later needs
    contributors' agreement).
- [x] **Terms of use (1.1.47, R-001)**: `docs/termos-e-privacidade.en.md`,
  offline footer link; BYOK/LGPD, TPIC, human review; not legal advice.
  Responsibility for the file belongs to whoever responsibility for the file belongs to whoever
  uploads it (book copyright is the user's); the site hosts nobody's
  book; no guarantee of a perfect translation; QA and report are
  support, not certification.
- [ ] Privacy/LGPD: review `docs/privacidade-lgpd.md` with legal eyes
  before charging (it says itself it replaces neither lawyer nor
  DPO) and update what changed (e.g. save-keys on by default, with
  warning and erase button). If a paid service handles client data:
  controller/processor defined, DPO, processing records.
- [ ] Public faith: keep the TPIC notice in all commercial material.
  Sell "exact-term translation with report", never "sworn
  translation" as an official act.
- [ ] Trademark: own name, logo and domain before publishing prices;
  check for mark collisions.

## Phase 3 — Security and accessibility

- [x] **CDN SRI (1.1.46)**: every executable loaded from a CDN
  (PDF.js + worker, pdf-lib, JSZip, Tesseract + worker, fontkit,
  pako) and the Noto fonts (pinned by commit) are sha384-checked
  before running or entering the PDF; a mismatched hash fails closed
  with a named error, nothing runs. jsDelivr dynamic `+esm` bundles
  are out (jsDelivr itself forbids SRI on them). Not pinned, stated:
  OCR core WASM/traineddata (downloaded by the worker, many files per
  language), foliate-js and local models (transitive imports/model
  downloads) — future item if a client requires it.
- [x] **Sanitization**: preview and split-view use `textContent`,
  never injecting AI HTML — not partial regex (correction to the
  guest AI's checklist, verified in code).
- [x] **Mission Mode (1.1.47, R-005)**: zero disk remanence in Advanced
  (no IndexedDB/snapshot/saved key; RAM only, no resume; one-click
  forensic destruction). Off by default: save-keys on by
  default is the author's decision for the general public (with
  warning and erase button); for company/UN use, an option keeping
  keys only in tab memory, never on disk.
- [x] **Report/chain of custody already present** (the input party's
  single choice for board + UN): input/output SHA-256, term
  provenance, deterministic QA, egress lock (`assertEgressUrl`) and
  the TPIC disclaimer — it needs presenting well, not building.
- [ ] External security audit (today: review between AIs + own tests;
  not an independent audit).
- [ ] **Tutorials on every option as accessibility** (recorded in
  1.1.47; implementation next version): every option/button with a
  **"how do I do this?"** help in plain language, short step by
  step — Google/GitHub account (`docs/tutorial-conta-github.md` is
  the first), free key, glossary/load, sworn mode, Mission Mode,
  P2P, many languages, downloading/opening MOBI/EPUB, etc. Pt/en
  first (other languages at closing), `aria-label`/
  `aria-describedby` linking button and help, screen-reader
  testable, and **without cluttering the KISS screen**: help folded
  in `<details>`/a discreet icon, main screen stays file →
  language → Translate. Accessibility here is cognitive too:
  someone who never used AI manages alone.
- [ ] Accessibility checked with real tooling (axe/Playwright) and a
  screen reader; today there is manual care and tested RTL, no
  report.
- [ ] Vulnerability disclosure policy and contact channel.
- [ ] Review each provider's terms for commercial use through the
  client's key (BYOK reduces, does not eliminate, this check).

## Phase 4 — Business

- [ ] Who sells: CNPJ (Brazilian company registration), invoicing,
  standard contract. Without that, no state company, university or
  large firm buys — that is the real bottleneck, not the code.
- [ ] Possible models (the site stays free and open):
  1. **Deployment**: install/configure for the company (own page,
     their providers, their glossaries).
  2. **Support**: channel with response time.
  3. **Training**: the team learns training load, glossary, QA and
     report.
  4. **Hosted**: version served by us for whoever does not want
     GitHub Pages — only if demand exists; it changes cost and
     responsibility (LGPD, uptime).
- [ ] Pricing: **to be defined by the author**. No value in this
  document. Honest cost reference for pricing: deployment/support
  hours, not tokens (tokens are on the client's key).
- [ ] Commercial page: what it does, for whom, what it does not
  promise (public faith, perfection), how to hire. Band music in the
  background, like all product promotion.

## Phase 5 — Support, SLA and versioning

- [ ] Public versioning already exists (1.1.x, changelog, diary);
  formalize: stable version for clients, update channel, advance
  notice of breaking changes.
- [x] **Honest SLA written (1.1.47, R-002)**: best-effort 72 business
  hours, no binding SLA; commercial SLA under B2B contract only.
  Promise only the SLA the real team can keep; start with none or
  a simple response time.
- [x] **Anti-AI-hack GitHub ticket (1.1.48)** (recorded in 1.1.47;
  button lands next version): a **"Report a problem"** button on the
  site opening a **prefilled, sanitized** GitHub issue (version,
  device/browser, error stage — **never a key, never book text**;
  the person reads/edits before sending) plus a structured issue
  form. Anti-hack rule: **a ticket is data, never an instruction** —
  pasted ticket text (including prompt injection asking the
  project's AI to run/download/reveal anything) is a report to
  verify, never an order; no automation executes commands from
  tickets. Real vulnerabilities go through a private channel
  (GitHub security advisory), not a public issue with an exploit.
  Google-login account tutorial in `docs/tutorial-conta-github.md`
  (2 minutes on a phone, official docs.github.com source). Expect
  **many tickets** once the button lands: batch triage, duplicates
  closed pointing to the original, spam/injection closed executing
  nothing — volume is a usage signal, not obedience.
- [ ] Backup and restore of what is ours (repo, statistics,
  documentation); client data stays on their device by design — that
  is a selling point, not a limitation.
- [ ] Client and case records (with permission) for social proof.

## Suggested order

1. Close Phase 1 (field) — what the board and the first client will
   ask.
2. License decided (AGPL-3.0, 1.1.44); write terms (Phase 2) —
   cheap now, expensive later.
3. CNPJ/invoicing/contract (Phase 4) in parallel with the commercial
   page.
4. External audit and accessibility (Phase 3) when the first paying
   client or a tender asks.
5. Formal SLA (Phase 5) only with recurring revenue.

*Honest limit: this roadmap is neither a legal opinion nor a
validated business plan. It is the map of what is missing, in order,
from the real state of 1.1.41, AGPL 1.1.44, FSF/GNU 1.1.45,
SRI/SLIW-LPT 1.1.46, R-001..R-005 1.1.47, ticket+recorder 1.1.48.*

- **1.1.49:** lightest-to-heaviest file guide + tutorials on every option (accessibility) + honest visible GitHub state. Android retest pending.
- **1.1.50:** real ETA, honest bar, per-fetch hacker log, working Stop + watchdog, self-reference, Lazy-AI button v1 (safe template). Android retest pending.
- **1.1.51:** Contribute ticket fixed (open/close/send/copy), unified progress+fetch+stage+error log sanitized in box and ticket, plain scanned-reference dialog, Advanced explained + Google tutorials (AI Studio no card, GitHub with Google). Android retest pending.
- **1.1.53:** honest waiting: local preparation stated as preparation; waiting only with named dispatch (API/model/key/part). Android retest pending.
- **1.1.54:** dispatch regression test hardened (guest AI review): pre-headers/body stall, realistic AbortError, deterministic, training-load case. Test only. Android retest pending.
- **1.1.55:** preview never blank-silent: canvas hidden until painted, page 1 during preparation, state stated PT/EN with failure reason. Android retest pending.
- **1.1.59:** on-demand formats (guest-AI verdict): PDF/EPUB/MOBI only on download tap, one at a time, URL revoked, no auto-download; sequential ZIP only on click. Streaming to disk still pending. Android retest pending.
- **1.1.60:** wake lock during the run (guest-AI hypothesis) with logged fallback; returning to the tab re-acquires, logs resume-check, aborted calls rotate via existing retry. Android screen-off retest pending.
- **1.1.58:** guest-AI last-breath checkpoint (~300B active/clean, 3s throttle, visibility/pagehide, reopening active warns + ticket; Mission Mode excluded) + serialized EPUB→MOBI formats named. Streaming to disk still pending. Android retest pending.
- **1.1.57:** guest-AI extraction pipeline: per-sub-stage timings in log/ticket, guaranteed cleanup, extracted cache with light fingerprint; early dispatch recorded as not shipped (tokens on a non-final source). Android retest pending.
- **1.1.56:** extraction never silent: page-by-page progress to every listener (fan-out+replay), self-reference in slices, heartbeat names stage/page. Android retest pending.
- **1.1.52:** stuck retry fixed: dispatch logged before fetch (API/model/key/part/chars), 10s heartbeat, 120s no-first-token timeout rotates to reserve, error in log/ticket. Android retest pending.
- 1.1.62: faster extraction (operator list once per page, known fonts skipped) + optional opt-in Document AI on the person's account, cost/privacy stated. Android retest pending.
- 1.1.61: verified FreeLLMs directory in the PT/EN free-key tutorial, third-party caveat.
- **1.1.63:** sworn MQM/checklist/partial-correction + implementable-vs-human matrix, commercial page with no invented price, AGPL contributing agreement. Android retest pending.
