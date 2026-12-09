# Free software (FSF/GNU criteria) — UN phone and UNDP website

Author's request (2026-12-09): everything must follow the Free
Software Foundation so it can go on the UN person's phone and the UNDP
person's website.

**Honesty first:** the Free Software Foundation does not certify or
endorse arbitrary projects, and this project has no FSF or GNU
endorsement. What exists is verifiable alignment with their criteria:
the four freedoms (use, study, redistribute, modify), a network
copyleft license (AGPL-3.0), and no proprietary dependency required
for the core to work.

## The core is free

- Code under **GNU AGPL-3.0** since 1.1.44; `LICENSE` is the official
  GNU text verbatim. Versions up to 1.1.43 remain MIT for recipients.
- Visible source offer: site footer ("Source code (AGPL)"), README,
  and a source+license notice inside the exported single-file HTML.
- Third-party libraries and fonts: all free (Apache-2.0, MIT, OFL-1.1;
  JSZip dual MIT/GPL-3.0), loaded lazily from CDN only when a flow
  needs them. Full inventory in
  [../THIRD-PARTY-LICENSES.md](../THIRD-PARTY-LICENSES.md).
- Translates **with no proprietary service**: Space Station (no
  network), a free local model on the device, or Ollama on the user's
  own machine. No proprietary JavaScript is required to translate
  that way.

## Proprietary services: optional and user-chosen

| Service | When it enters | How to stay out |
|---|---|---|
| AI provider (user's own key) | only if a key is pasted and translation runs | don't paste / use a local model |
| YouTube (band music) | background music on (author's default) | 🎵 button turns it off and remembers; when off, no YouTube script loads. Embed is `youtube-nocookie.com` |
| Google Translate | only for a UI language outside the built-in 37 | use one of the 37 (own dictionary, offline) |
| NLLB-200 model (CC-BY-NC) / Llama (community license) | heavy opt-in, license warning on screen | don't enable; they are not free software and are labeled as such |
| Spotify/Patreon | links only | don't click; no script of theirs runs |

## Phone (the UN person)

- Installable PWA: `manifest.webmanifest` (name, 192/512 and maskable
  icons, `display: standalone`, shortcut), service worker with an
  offline shell, 37 UI dictionaries cached for offline use.
- Android/iOS through the browser, no store and no account; desktop
  packages for Linux/openSUSE/Windows/macOS in the repository.
- Honest limit: install and full offline depend on the device browser
  and free space; Android field retest remains the judge.

## UNDP website (host/embed)

- **Hosting:** static HTML/JS — any web server works, including an
  internal network with no internet (free libraries can be mirrored
  locally; today they come from jsDelivr).
- **Iframe embedding:** GitHub Pages does not allow configuring
  `frame-ancestors`/headers, so embedding the public instance depends
  on browser and embedding-site policy; hosting their own copy, UNDP
  controls the headers. We do not promise embedding of the public
  instance.
- **AGPL obligation:** if UNDP (or anyone) modifies it and offers it
  as a network service, they must publish the corresponding source of
  the modified version, under AGPL-3.0, to the service's users. Using
  it unmodified: just keep notices and the source offer.
- **Accessibility/i18n:** 37 UI languages (Guarani second,
  Hebrew/Arabic RTL), opt-in dyslexia-friendly font, contrast/large
  text/reduced motion, restrained `aria-live` in the preview. Without
  a speaker-reviewed case a language is experimental — stated in
  [COBERTURA.md](COBERTURA.md).

## What it is not

- Not certified or endorsed by FSF/GNU/UN/UNDP.
- Does not promise sworn-translation public faith (that belongs to the
  sworn translator, TPIC).
- Public statistics are anonymous aggregate counts on the author's
  infrastructure; the site translates the same without them.
