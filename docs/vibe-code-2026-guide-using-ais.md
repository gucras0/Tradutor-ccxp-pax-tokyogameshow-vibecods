# Vibe Code 2026 Guide — how to use the AIs

By Rubik's Cube Human Rights. Gustavo's idea (2026-12-12).

> In Gustavo's words: use Google to build the whole project
> structure; then use Muse to do all the programming; then, for
> every question Muse has and everything it still needs to
> implement, use helper AIs — any of them, or better, all of them,
> one at a time, until the free quotas run out, until your project
> is ready.

This is the method we are really using on the Translator and on
the Agents Room. Free software, AGPL, no sale, built together.

Portuguese version: [guia-usar-ias-google-muse-auxiliares.md](guia-usar-ias-google-muse-auxiliares.md)

## The method in 3 steps

### 1. Google AI — project structure

- Present the project with repository links (site + raw files).
- Ask for the design: architecture, a truth inventory, what is the
  mission core and what is disposable load, and a plan in order
  with an owner and proof for each step.
- Separate fact × hypothesis × analogy × forbidden invention ×
  not read × the document does not say. Whatever it did not read,
  it must declare "not read".
- Structure is not proof: a beautiful design does not prove field
  use, heat, savings, or that a big book finishes.

### 2. Muse — programming

- Audit every claim against the real code, file and line, before
  applying it. An external AI's opinion is not an order; the
  person decides.
- One change at a time on the bleeding edge, behind a flag that is
  off by default, with a backup, a red → green test with no
  network, local CI, and a development diary with the problem,
  decision, alternatives, tests, and limits.
- Publish only when the person says so. "Stable" is a channel the
  person chose, not validation on the device.
- Never delete a book, progress, pending work, a key, or a model
  to "fix" an update. A restricted book never leaves the device.
  Keys go only in the site field, never in chat.

### 3. Helper AIs — questions and implementation, one at a time

- Rotation: Grok, OpenAI, Nemotron, Google AI, and any others the
  person brings — one at a time, until the free quotas run out,
  until the project is ready.
- Every question at the standard size: a roadmap summary, what
  was already answered without repeating it, what is missing or
  not read, one specific question, and a "please" asking it to
  read the named official documentation before answering.
- Always ask: "what are we not seeing in this thing?"
- Every answer that comes back is recorded in the diary with
  corrections: what already exists, what is a hypothesis, and what
  does not go in. AI consensus is not proof; proof is code,
  measurement, and field use on the real device, cool, with no
  benchmark burning the phone.
- When one free quota runs out, move to the next. The person
  pastes the answer, Muse audits it and prepares the next
  question without waiting to be asked.

### 4. PR-Agent — open pull-request reviewer, copy and paste

PR-Agent is free software (MIT) that reviews pull requests on
GitHub: it reads the code diff and comments on the PR itself. It
**does not chat, does not program, and does not merge** — Muse
programs, the person decides. It is one more helper AI, except it
lives inside GitHub and answers on the PR. Official docs:
https://docs.pr-agent.ai/installation/github/ and code:
https://github.com/The-PR-Agent/pr-agent

The working style is the same as here: Muse says exactly what
to copy and where to paste it, the person pastes on the phone,
and the answer comes back for Muse to audit. Nobody memorizes
anything.

| Muse hands over | The person pastes it into |
|---|---|
| The ready workflow file (below) | Repository on GitHub → create file `.github/workflows/pr_agent.yml` → paste all → confirm |
| The secret name (`GEMINI_API_KEY`) | GitHub → Settings → Secrets and variables → Actions → New repository secret → name and the person's own key |
| A command (`/review`, `/describe`, `/improve`, `/ask "..."`) | A comment on the pull request to review |
| The question for the next AI | The AI Muse names, one at a time |

The key belongs to the person, free when the provider offers a
free quota, and goes **only into the GitHub secret** — never in
chat, never in code, never on the site. GitHub creates
`GITHUB_TOKEN` by itself; it only needs passing in the file as
shown.

> **WARNING — never paste the real key into the YAML file.**
> The YAML only carries the reference
> `${{ secrets.GEMINI_API_KEY }}`. The real key goes only into
> the GitHub secret (Settings → Secrets and variables →
> Actions). If the real key lands in the file and gets
> committed, it becomes public in the history: revoke it at
> once and create another. On a phone, double care: pasting
> can break YAML indentation (leading spaces) and the workflow
> stops running — check line by line before confirming, and
> never paste the key into chat to "double-check".

Ready-to-paste example using Gemini (swap the model for one your
key can reach; check the current name in the official docs
first, because models change):

```yaml
name: PR Agent
on:
  pull_request:
    types: [opened, reopened, ready_for_review]
  issue_comment:
jobs:
  pr_agent_job:
    if: ${{ github.event.sender.type != 'Bot' }}
    runs-on: ubuntu-latest
    permissions:
      contents: read
      issues: write
      pull-requests: write
    steps:
      - name: PR Agent action step
        uses: the-pr-agent/pr-agent@main
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          config.model: "gemini/gemini-3.8-flash"
          config.fallback_models: '[]'
          GOOGLE_AI_STUDIO.GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
          github_action_config.auto_review: "true"
          github_action_config.auto_describe: "true"
          github_action_config.auto_improve: "true"
```

With an OpenAI key, the secret is named `OPENAI_KEY` and the
model line goes away, because OpenAI is the default. Other
providers (Groq, OpenRouter, and more) follow the official
model-switching page:
https://docs.pr-agent.ai/usage-guide/changing_a_model/

After pasting the file and the secret, the change must land on
the main branch. On the next pull request opened, PR-Agent posts
its review by itself; and at any time the person can comment on
the PR: `/review`, `/describe`, `/improve`, or
`/ask "your question"`.

Care for the free-software community:

- Automatic review spends the quota of whoever configured the
  key. Each project uses its owner's key; nobody embeds a key
  in a public repository.
- A pull request from a fork cannot see secrets under the plain
  event, and that is protection, not a defect. The event that
  can see secrets (`pull_request_target`) demands extra care:
  never execute PR code in the same job that holds secrets. In
  doubt, Muse reads the official docs first and the person
  decides.
- A PR-Agent finding is an opinion, not an order: Muse checks
  it against the real code, file and line, before applying any
  patch, same as every helper AI.
- Pinning a version instead of `@main` keeps behavior
  predictable; Muse checks the current version in the official
  docs on setup day.
- Here in the Translator, PR-Agent is **not installed yet**: this
  section is the ready path for the community and for whenever
  the owner decides to switch it on, with field use and audit
  afterwards.

## Rules that hold the method together

- No lying: never invent a number, limit, temperature, time,
  saving, or a reading that never happened.
- Intention → requested → outcome; pending work never disappears
  or gets subtracted; missing is never success; confirm only
  after saving.
- One button, no help and no PC: the goal is to get the guy on
  the corner reading again.
- This counts as model training in Gustavo's words: asking,
  writing it down, learning everything, covering every failure,
  and improving the bleeding edge without burning the device. It
  is not proof of model-weight training.

## Links

- Translator: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/
- Agents Room: https://gucras0.github.io/sala-de-agentes/chat.html
- Roadmap — applied and missing: [roadmap-aplicado-e-falta-20261212.md](roadmap-aplicado-e-falta-20261212.md)
- All questions — resolver: [todas-questoes-20261212.md](todas-questoes-20261212.md)
