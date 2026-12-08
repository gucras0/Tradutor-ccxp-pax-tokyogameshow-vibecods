# Diário de desenvolvimento — Tradutor de Livros RPG

Diário didático, passo a passo, para alunos de pós-graduação e professores
avaliadores: cada entrega registra **problema, decisão, alternativa
considerada, como funciona, como testar e limite conhecido**. Português e
inglês durante o desenvolvimento (ver o aviso do ritual abaixo).

Development diary, step by step, for graduate students and evaluating
professors: each delivery records **problem, decision, alternative
considered, how it works, how to test it and known limits**. Portuguese and
English during development (see the ritual notice below).

## Aviso do ritual — código primeiro, tradução total só no fechamento

**PT:** O produto em desenvolvimento voltou para a **versão 1.1**. Os rótulos
`labsNN` (hoje build interno `labs44`) são só build/cache interno — **não são
versão final** e não devem ser declarados como tal. Durante o
desenvolvimento, documentação nova ou alterada e textos novos de interface
são escritos **só em português e inglês**. A tradução total para as 37
línguas do projeto, os READMEs nas 37 línguas, os pacotes desktop remontados
e a declaração de versão final só entram no ritual **“fechamos o produto”**.
Até lá, o produto é 1.1 em desenvolvimento; traduções existentes não são
apagadas nem quebradas (chaves novas nas outras línguas levam fallback em
inglês, mantendo a paridade de chaves sem fingir tradução). O manifesto
permanece intacto. **A tradução total é feita de uma vez só, no fechamento** — nada de texto novo nas 37 durante o desenvolvimento, para não gastar tempo com 38 revisões a cada mudança.

**EN:** The product in development is back to **version 1.1**. The `labsNN`
labels (today internal build `labs44`) are only internal build/cache labels —
**not a final version** and must not be declared as one. During development,
new or changed documentation and new interface texts are written **in
Portuguese and English only**. Full translation into the project's 37
languages, the 37 READMEs, rebuilt desktop packages and the final-version
declaration only happen at the **“we close the product”** ritual. Until then
the product is 1.1 in development; existing translations are neither deleted
nor broken (new keys in the other languages carry an English fallback,
keeping key parity without faking translation). The manifesto stays intact. **Full translation is done all at once, at closing** — no new text in the 37 during development, so no time is spent on 38 revisions per change.

---

## 08/12/2026 — Menu de várias línguas: um livro, línguas marcadas, um ZIP

### Problema / Problem

**PT:** Quem publica (agência, editora, mestre que distribui para a mesa)
precisava repetir o fluxo inteiro para cada língua, sem saber antes quanto
da chave cada tradução gastaria. E a lista de línguas-alvo parecia presa às
37 línguas da interface — “não apenas 37”, corrigiu o autor.

**EN:** Publishers (agency, publisher, a GM distributing to the table) had to
repeat the whole flow per language, without knowing beforehand how much of
their key each translation would spend. And the target-language list looked
stuck at the 37 interface languages — “not only 37”, the author corrected.

### Decisão / Decision

**PT:** Menu novo dentro de **Mais opções** da primeira página (a tela KISS
perfeita não muda, nenhum botão competindo com o amarelo), módulo preguiçoso
`assets/multilingue.js` que só carrega ao abrir o menu. Catálogo embutido e
offline com **386 línguas selecionáveis contadas**: as 37 do projeto no topo
(português, guarani, inglês, …, tupi, sumério, malaio no fim das 37),
depois ISO 639-1 inteiro e extras ISO 639-2/3 (indígenas das Américas,
regionais, históricas, línguas de sinais e construídas). Busca por nome ou
código, campo livre para qualquer outra língua (inclusive indígena pouco
conhecida), **Todas as línguas / Nenhuma**. Estimativa de tokens por língua
e total ao vivo pelo estimador existente, escola de agentes opcional por
língua (**Escola em todas / Escola em nenhuma**), fila sequencial com
parar/retomar, e **um ZIP** com um PDF diagramado por língua (nome com
código) + relatório estimativa × gasto registrado.

**EN:** New menu inside **More options** on the first page (the perfect KISS
screen does not change, no button competing with the yellow one), lazy module
`assets/multilingue.js` loaded only when the menu opens. Embedded offline
catalog with **386 counted selectable languages**: the project's 37 on top
(Portuguese, Guarani, English, …, Tupi, Sumerian, Malay at the end of the
37), then all of ISO 639-1 plus ISO 639-2/3 extras (Indigenous languages of
the Americas, regional, historical, sign and constructed languages). Search
by name or code, free field for any other language (including little-known
Indigenous ones), **All languages / None**. Per-language and total live
token estimates via the existing estimator, optional agent school per
language (**School on all / School on none**), sequential queue with
stop/resume, and **one ZIP** with one laid-out PDF per language (name with
code) plus an estimate × recorded-spend report.

### Alternativa considerada / Alternative considered

**PT:** Usar `Intl.DisplayNames`/`supportedValuesOf` em tempo de execução
para montar a lista. Rejeitado: `supportedValuesOf('language')` não existe,
nomes variam por navegador e a contagem deixaria de ser estável em teste.
Lista embutida leve (offline/Android, nomes em português conferidos via
`Intl.DisplayNames` na geração) dá contagem exata e travada em teste.
Também se considerou estimar cada língua relendo o livro: rejeitado por
desempenho — lê-se e estima-se uma vez; a faixa por língua mede livro +
prompt, e a tela diz que a saída real varia por língua.

**EN:** Building the list at runtime from
`Intl.DisplayNames`/`supportedValuesOf`. Rejected:
`supportedValuesOf('language')` does not exist, names vary by browser and
the count would not be stable in tests. A light embedded list
(offline/Android, Portuguese names checked via `Intl.DisplayNames` at
generation time) gives an exact count locked by test. Estimating each
language by re-reading the book was also considered and rejected for
performance — the book is read and estimated once; the per-language range
measures book + prompt, and the screen says real output varies by language.

### Como funciona / How it works

**PT:** Ao abrir o menu com um PDF enviado, o livro é extraído uma vez (sem
traduzir e sem gastar a chave; glossário das referências é extraído, nunca
gerado por IA aqui) e estimado uma vez — com e sem glossário, porque o
glossário só vale para a língua dele e não é forçado nas outras. Marcar/
desmarcar língua ou escola soma as faixas na hora (só selecionadas/visíveis;
a lista desenha no máximo 80 linhas). Preço só aparece com tabela datada
conhecida; fora dela, “preço desconhecido”. Sem livro, o menu diz que falta
o livro — sem estimativa fingida; sem chave, diz na hora. Na execução, a
fila traduz uma língua por vez reaproveitando o motor do livro
(traduzir → auditar → loop verificar-corrigir → concordância → PDF
diagramado), memória local por língua-alvo e registro leve no IndexedDB
(como no bulk): falha numa língua não derruba as outras, parar baixa ZIP
parcial com relatório das faltantes, retomar não gasta de novo nas prontas
da sessão e pula as já prontas neste aparelho (com opção de refazer). O
relatório compara estimativa e gasto registrado (chamadas e caracteres que
de fato entraram/saíram) — a fatura é da empresa da IA, dito no relatório.
Qualidade varia por língua e pela IA da pessoa; sem revisão de falante é
experimental, dito na tela e no relatório.

**EN:** Opening the menu with a PDF uploaded extracts the book once (without
translating or spending the key; the references glossary is extracted, never
AI-generated here) and estimates it once — with and without glossary,
because the glossary only applies to its own language and is not forced on
the others. Ticking/unticking a language or school sums the ranges instantly
(only selected/visible ones; the list draws at most 80 rows). Price only
shows with a known dated table; otherwise “unknown price”. Without a book,
the menu says the book is missing — no fake estimate; without a key, it says
so immediately. At run time the queue translates one language at a time
reusing the book engine (translate → audit → verify-fix loop → concordance →
laid-out PDF), per-target local memory and a light IndexedDB record (as in
bulk): one language failing does not take down the others, stopping
downloads a partial ZIP with a missing-languages report, resuming does not
re-spend on this session's finished languages and skips those already done
on this device (with a redo option). The report compares estimate and
recorded spend (calls and characters that actually went in/out) — the bill
belongs to the AI company, as the report says. Quality varies by language
and by the person's AI; without speaker review it is experimental, said on
screen and in the report.

### Como testar / How to test

**PT:** `node tests/multilingue.test.mjs` (catálogo contado = 386, busca,
todas/nenhuma, língua livre, estimativa/total/escola, fila simulada com
falha, parar/retomar, ZIP + relatório) e `node ci-local.mjs` (suíte
inteira). Na mão: subir um PDF pequeno, abrir Mais opções → “Traduzir em
várias línguas”, buscar “guarani” e “qu”, marcar línguas e escola, conferir
o total mudando, adicionar uma língua livre, traduzir com chave real e
abrir o ZIP.

**EN:** `node tests/multilingue.test.mjs` (counted catalog = 386, search,
all/none, free language, estimate/total/school, simulated queue with
failure, stop/resume, ZIP + report) and `node ci-local.mjs` (whole suite).
By hand: upload a small PDF, open More options → “Translate into many
languages”, search “Guarani” and “qu”, tick languages and school, watch the
total change, add a free language, translate with a real key and open the
ZIP.

### Limite conhecido / Known limit

**PT:** Só livro em PDF (mangá/comic/legenda seguem uma língua por vez pelo
botão amarelo); glossário gerado por IA e biblioteca em par não entram neste
menu; PDFs prontos de sessão anterior não voltam ao ZIP novo (o registro é
leve, como no bulk — retomar traz só as novas, com relatório completo);
marcar as 386 línguas de um livro grande é gasto e memória proporcionais —
o total estimado está na tela antes, e parar/retomar existe para isso.

**EN:** PDF books only (manga/comics/subtitles stay one language at a time
via the yellow button); AI-generated glossary and paired bilingual library
do not enter this menu; finished PDFs from a previous session do not return
to the new ZIP (the record is light, as in bulk — resuming brings only the
new ones, with a full report); ticking all 386 languages for a large book
means proportional spend and memory — the estimated total is on screen
beforehand, and stop/resume exists for that.

---

## 08/12/2026 — Expansão além das 37: catálogo-alvo agora, interface em ondas

### Problema / Problem

**PT:** “A gente tem que expandir esse negócio das 37 línguas.” Expandir sem
fingir: catálogo-alvo maior é uma coisa; interface traduzida e revisada é
outra.

**EN:** “We have to expand this 37-languages thing.” Expand without faking:
a larger target catalog is one thing; a translated, reviewed interface is
another.

### Decisão / Decision

**PT:** Catálogo-alvo expandido já (386 + campo livre, entrada acima).
Interface além das 37 entra em **ondas** no `docs/ROADMAP.md`, com **revisão
por falante como critério para sair de experimental**. Nesta rodada,
**nenhuma língua de interface nova**: textos novos só pt/en e fallback en
nas outras 34. Não se promete interface inexistente nem se chama tradução
automática sem revisão de pronta.

**EN:** Target catalog expanded now (386 + free field, entry above).
Interface beyond the 37 comes in **waves** in `docs/ROADMAP.md`, with
**speaker review as the criterion to leave experimental status**. In this
round, **no new interface language**: new texts in pt/en only and English
fallback in the other 34. We do not promise a nonexistent interface nor call
unreviewed automatic translation finished.

### Alternativa / Alternative

**PT:** Adicionar já uma língua de interface “defensável” traduzindo as ~740
chaves automaticamente. Rejeitado nesta rodada: sem falante revisor, seria
exatamente o fingimento que o ritual proíbe, e quebraria o foco código
primeiro.

**EN:** Adding a “defensible” interface language now by automatically
translating the ~740 keys. Rejected this round: without a speaker reviewer
it would be exactly the faking the ritual forbids, and would break the
code-first focus.

### Como testar / How to test

**PT:** `node tests/traducoes-completas.test.mjs` (paridade de chaves nas 37,
guarani em segundo) e leitura das ondas no roadmap.

**EN:** `node tests/traducoes-completas.test.mjs` (key parity across the 37,
Guarani second) and reading the waves in the roadmap.

### Limite / Limit

**PT:** Quem usa a interface numa das outras 34 línguas vê os textos novos do
menu em inglês até o fechamento. Dito aqui e no changelog, sem esconder.

**EN:** Anyone using the interface in one of the other 34 languages sees the
new menu texts in English until closing. Said here and in the changelog, not
hidden.

---

## 08/12/2026 — IA trabalhando ao vivo: timer, ETA, terminal e prévia da página

### Problema / Problem

**PT:** Traduzir várias línguas demora; sem relógio, previsão e sinais de
vida, a pessoa não sabe se travou, quanto falta nem o que a IA está fazendo
— e não vê o PDF nascer.

**EN:** Translating many languages takes time; without a clock, a forecast
and signs of life, the person cannot tell whether it froze, how long is left
or what the AI is doing — and does not see the PDF being born.

### Decisão / Decision

**PT:** Painel “IA trabalhando ao vivo” dentro do menu multilíngue: **timer**
decorrido real; **ETA por língua e total em faixa**, calculado do progresso
real em partes (antes de amostra mínima, “estimando…” — sem precisão
fingida); **terminal local** fundo escuro, verde, mono (visual próprio, sem
copiar arte nem marca de ninguém) com **logs reais** — língua, parte/página,
glossário, auditoria, correção, escola, tokens até aqui, erros e retomadas —
com a encenação local dita na tela; **prévia leve de uma página** em
montagem, atualizando por parte, trecho novo destacado. Fechar prévia ou
terminal não para a tradução; parar continua acessível fora do painel;
menos movimento (timer mais lento, sem animação) e contraste alto
respeitados.

**EN:** “AI working live” panel inside the many-languages menu: real elapsed
**timer**; **per-language and total ETA as ranges**, computed from real part
progress (before a minimum sample, “estimating…” — no fake precision);
**local terminal**, dark background, green, mono (our own look, copying no
one's art or brand) with **real logs** — language, part/page, glossary,
audit, fix, school, tokens so far, errors and resumes — with the local
staging said on screen; **light one-page preview** being assembled, updating
per part, new chunk highlighted. Closing preview or terminal does not stop
translation; stop stays accessible outside the panel; reduced motion
(slower timer, no animation) and high contrast respected.

### Alternativa / Alternative

**PT:** Renderizar o PDF de verdade página a página em tempo real.
Rejeitado por peso no Android: a prévia leve de texto de uma página mostra o
trabalho nascendo sem montar o livro inteiro a cada parte; a diagramação
final sai no PDF do ZIP, e a tela diz isso.

**EN:** Rendering the real PDF page by page in real time. Rejected for
Android weight: the light one-page text preview shows the work being born
without assembling the whole book per part; final layout comes out in the
ZIP PDF, and the screen says so.

### Como funciona / How it works

**PT:** Os eventos reais do motor (parte pronta, auditoria, rodada de
correção, concordância) alimentam log, unidades de progresso e prévia; o
ETA usa tempo decorrido ÷ partes prontas × partes restantes, com faixa
larga (0,65×–1,6×) porque velocidade de IA varia. Tokens até aqui somam a
faixa aproximada das partes prontas.

**EN:** Real engine events (part done, audit, fix round, concordance) feed
the log, progress units and preview; ETA uses elapsed ÷ done parts ×
remaining parts, with a wide range (0.65×–1.6×) because AI speed varies.
Tokens so far sum the approximate range of finished parts.

### Como testar / How to test

**PT:** `node tests/multilingue.test.mjs` cobre timer/ETA/log/prévia
simulados (formato de tempo, ETA nulo sem amostra, faixa com amostra, linha
de log, extração de página). Na mão: traduzir um livro pequeno em 2–3
línguas e assistir timer, ETA, terminal e prévia; fechar a prévia no meio e
confirmar que continua; apertar parar e conferir o ZIP parcial.

**EN:** `node tests/multilingue.test.mjs` covers simulated
timer/ETA/log/preview (time format, null ETA without sample, range with
sample, log line, page extraction). By hand: translate a small book into
2–3 languages and watch timer, ETA, terminal and preview; close the preview
midway and confirm it continues; press stop and check the partial ZIP.

### Limite / Limit

**PT:** ETA é faixa de ritmo passado, não promessa: limite de taxa da IA,
parte grande ou correção extra mudam o ritmo. A prévia é texto de uma
página, não o PDF diagramado.

**EN:** ETA is a past-pace range, not a promise: AI rate limits, a large
part or extra fixes change the pace. The preview is one page of text, not
the laid-out PDF.

---

## 08/12/2026 — Roadmap, revisão externa e o que fica para a publicação

**PT:** O `docs/ROADMAP.md` ganhou o item entregue da 1.1 (menu multilíngue +
IA ao vivo), o plano de expansão da interface em ondas e um resumo em
inglês. O autor vai revisar esta rodada com o Grok: a etapa de publicação
gera os arquivos crus (raws) dos arquivos principais alterados/novos e salva
o prompt de revisão. Ficam para a etapa de publicação/fechamento, anotados
sem pendência escondida: publicar o site, remontar pacotes desktop, READMEs
nas 37 línguas dos dois repositórios (Tradutor e Sala) com link para este
diário nos READMEs pt/en, tradução total dos textos novos, backup e versão
final. Manifesto intacto em tudo.

**EN:** `docs/ROADMAP.md` gained the delivered 1.1 item (many-languages menu
+ live AI), the interface-expansion wave plan and an English summary. The
author will review this round with Grok: the publishing stage generates raw
files of the main changed/new files and saves the review prompt. Left for
the publishing/closing stage, noted with no hidden pending items: publishing
the site, rebuilding desktop packages, the 37 READMEs of both repositories
(Translator and Sala) with a link to this diary in the pt/en READMEs, full
translation of new texts, backup and final version. Manifesto intact
throughout.

---

## 08/12/2026 — Dois branches, duas opções: 1.1 × Experimental

### Problema / Problem

**PT:** O autor quer dois branches — este, da versão 1.1 em desenvolvimento,
e um **experimental** — com as duas opções visíveis para quem usa, no GitHub
e no rodapé da página, sem fingir que o site troca de versão sozinho.

**EN:** The author wants two branches — this one, version 1.1 in
development, and an **experimental** one — with both options visible to
users, on GitHub and in the page footer, without pretending the site
switches versions by itself.

### Decisão / Decision

**PT:** Rodapé com seletor **“Versão: 1.1 em desenvolvimento (esta página) ·
Experimental (branch no GitHub)”** e a explicação honesta na tela: o GitHub
Pages serve **um branch só**, então a Experimental abre o branch no GitHub
para rodar local ou baixar pacote — não troca dentro da página. Textos do
seletor em pt/en (ritual 1.1; outras línguas com fallback en). A criação dos
branches, o README de escolha de versão e a publicação ficam para a etapa
seguinte; o código já aponta para o branch `experimental` do repositório
`gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods`, nome que a publicação
deve criar (ou atualizar o link). Estado git local nesta etapa: a pasta de
trabalho **não é um repositório git** (sem `.git`, sem branches locais) — os
branches nascem na etapa de publicação.

**EN:** Footer selector **“Version: 1.1 in development (this page) ·
Experimental (branch on GitHub)”** with the honest explanation on screen:
GitHub Pages serves **a single branch**, so Experimental opens the branch on
GitHub to run locally or download a package — it does not switch inside the
page. Selector texts in pt/en (1.1 ritual; other languages with English
fallback). Creating the branches, the version-choice README and publishing
belong to the next stage; the code already points to the `experimental`
branch of the `gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods` repository,
the name publishing must create (or update the link). Local git state at this
stage: the working folder **is not a git repository** (no `.git`, no local
branches) — branches are born at the publishing stage.

### Alternativa / Alternative

**PT:** Servir as duas versões pelo Pages com subpastas ou trocar por
JavaScript dentro da página. Rejeitado: fingiria uma troca que o Pages não
faz por branch e misturaria builds; link honesto para o branch é mais claro
para quem avalia.

**EN:** Serving both versions through Pages subfolders or switching via
JavaScript inside the page. Rejected: it would fake a switch Pages does not
do per branch and mix builds; an honest link to the branch is clearer for
evaluators.

### Como testar / How to test

**PT:** Abrir a página e olhar o rodapé: “1.1 em desenvolvimento (esta
página)” marcado como atual e “Experimental (branch no GitHub)” abrindo o
GitHub em aba nova, com a explicação do branch único.

**EN:** Open the page and look at the footer: “1.1 in development (this
page)” marked current and “Experimental (branch on GitHub)” opening GitHub
in a new tab, with the single-branch explanation.

### Limite / Limit

**PT:** Até a publicação criar o branch `experimental`, o link pode dar
404 no GitHub — dito aqui para não esconder; é item da etapa seguinte, junto
do README de escolha de versão.

**EN:** Until publishing creates the `experimental` branch, the link may
404 on GitHub — said here so it is not hidden; it is a next-stage item,
along with the version-choice README.

## 08/12/2026 — Publicação da 1.1 em desenvolvimento: branches, READMEs, pacotes

### Regra permanente / Permanent rule

**PT:** Regra permanente do autor, registrada nesta data: **toda alteração,
sempre, entra neste diário com todos os detalhes que um professor de
programação da pós-graduação iria querer** — data, problema, decisão e
alternativas consideradas, arquivos/módulos tocados, como funciona por
dentro, testes executados e resultado, limites conhecidos e próximo passo.
Sem diário atualizado, a entrega não está entregue. Esta entrada é a
aplicação da regra à etapa de publicação; as próximas alterações seguem o
mesmo formato, em português e inglês durante o desenvolvimento.

**EN:** The author's permanent rule, recorded on this date: **every change,
always, goes into this diary with all the details a graduate programming
professor would want** — date, problem, decision and alternatives
considered, files/modules touched, how it works inside, tests run and
their results, known limits and next step. Without an updated diary, the
delivery is not delivered. This entry applies the rule to the publishing
stage; the next changes follow the same format, in Portuguese and English
while in development.

### Problema / Problem

**PT:** O código da 1.1 (build interno `labs44`) estava pronto e testado
localmente, mas o site publicado ainda era o `labs43`, os pacotes desktop
publicados eram `1.0.0+labs43`, o branch `experimental` apontado pelo
rodapé ainda não existia (link com 404) e os READMEs não explicavam a
escolha entre as duas versões. Publicar errado aqui tem três riscos
concretos: apagar conteúdo remoto sem querer (o envio é snapshot de
arquivos de texto, sem deleções automáticas), declarar versão final o que
é 1.1 em desenvolvimento, e quebrar a paridade das 37 línguas mexendo em
texto que o ritual manda deixar para o fechamento.

**EN:** The 1.1 code (internal build `labs44`) was ready and tested
locally, but the published site was still `labs43`, the published desktop
packages were `1.0.0+labs43`, the `experimental` branch the footer points
to did not exist yet (a 404 link) and the READMEs did not explain the
choice between the two versions. Publishing wrong here has three concrete
risks: deleting remote content by accident (the upload is a text-file
snapshot, with no automatic deletions), declaring final what is 1.1 in
development, and breaking the 37-language parity by touching text the
ritual reserves for closing.

### Decisão / Decision

**PT:** Publicar em camadas verificáveis, nesta ordem: (1) editar só
português e inglês — seção “Escolha sua versão” nos READMEs pt/en dos dois
repositórios (Tradutor e Sala de Agentes), selo e roadmap pt/en, docs de
desktop uniformes em 1.1; os outros 35 READMEs de cada repo ficam
intactos e a divergência de linhas é assumida e registrada aqui e no
CHANGELOG, porque a tradução total entra de uma vez no ritual “fechamos o
produto”, sem 38 revisões intermediárias; manifesto intacto. (2) Remontar
os quatro pacotes desktop do build `labs44` rotulados `1.1.0+labs44`
(Linux `.deb`, openSUSE/Fedora `.rpm` `1.1.0-labs44`, Windows `.zip`,
macOS `.app` em `.zip`), em base64 em partes + `SHA256SUMS` por pasta,
como já era o formato. (3) Enviar o snapshot de arquivos de texto para o
branch `main` dos dois repositórios em partes abaixo do limite do envio,
sem apagar nada do remoto nessa etapa; os snapshots `labs43` substituídos
saem depois, arquivo a arquivo, só os substituídos. (4) Criar o branch
`experimental` nos dois repositórios a partir do `main` já publicado:
nesta rodada ele nasce **com o mesmo conteúdo publicado** e diverge daí em
diante — dito na cara nos READMEs (“pode quebrar”, Pages serve um branch
só). (5) Verificar ao vivo: site com `?v=labs44`, texto do menu em
português, rodapé com os dois branches e links dos branches abrindo.

**EN:** Publish in verifiable layers, in this order: (1) edit Portuguese
and English only — a “Choose your version” section in the pt/en READMEs of
both repositories (Translator and Agent Classroom), pt/en badge and
roadmap, desktop docs uniform at 1.1; the other 35 READMEs of each repo
stay untouched and the line-count divergence is owned and recorded here
and in the CHANGELOG, because the full translation arrives all at once at
the “we close the product” ritual, without 38 intermediate reviews;
manifesto untouched. (2) Rebuild the four desktop packages from the
`labs44` build labelled `1.1.0+labs44` (Linux `.deb`, openSUSE/Fedora
`.rpm` `1.1.0-labs44`, Windows `.zip`, macOS `.app` in `.zip`), as base64
in parts + `SHA256SUMS` per folder, the existing format. (3) Send the
text-file snapshot to the `main` branch of both repositories in parts
below the upload limit, deleting nothing remote in that step; the replaced
`labs43` snapshots leave afterwards, file by file, only the replaced ones.
(4) Create the `experimental` branch in both repositories from the already
published `main`: in this round it is born **with the same published
content** and diverges from there — said plainly in the READMEs (“may
break”, Pages serves a single branch). (5) Verify live: site with
`?v=labs44`, menu text in Portuguese, footer with both branches and the
branch links opening.

### Alternativas / Alternatives

**PT:** (a) Traduzir já a seção nova nas 37 línguas: rejeitado pelo ritual
— seria a revisão intermediária que ele existe para evitar, e texto ainda
pode mudar durante o desenvolvimento. (b) Servir a Experimental pelo
Pages em subpasta: rejeitado na entrada anterior, fingiria uma troca que o
Pages não faz por branch. (c) Manter os pacotes `labs43` até o fechamento:
rejeitado, pacote atrasado em relação ao site já foi fonte de confusão e
a uniformização `labs43` tinha acabado de corrigir isso; 1.1 em
desenvolvimento rotula sem fingir final. (d) Criar o `experimental` a
partir do `main` antigo (`labs43`): rejeitado, o trabalho novo é o que a
Experimental deve conter; nascer igual ao publicado é honesto e simples de
explicar. (e) Publicar a Sala com função nova para “acompanhar”: rejeitado,
a Sala só ganha branch e seção de escolha; função dela não muda e nenhum
pacote dela é remontado nem declarado final.

**EN:** (a) Translate the new section into the 37 languages now: rejected
by the ritual — it would be the intermediate review the ritual exists to
avoid, and the text may still change during development. (b) Serve
Experimental through Pages in a subfolder: rejected in the previous entry,
it would fake a switch Pages does not do per branch. (c) Keep the
`labs43` packages until closing: rejected, a package lagging the site was
already a source of confusion and the `labs43` uniformization had just
fixed that; 1.1 in development labels without faking final. (d) Create
`experimental` from the old `main` (`labs43`): rejected, the new work is
what Experimental must contain; being born identical to the published
version is honest and simple to explain. (e) Publish the Classroom with a
new function to “keep up”: rejected, the Classroom only gains a branch and
a choice section; its function does not change and none of its packages is
rebuilt or declared final.

### Arquivos e módulos / Files and modules

**PT:** Tradutor: `README.md` e `README.en.md` (seção nova, selo 1.1,
roadmap com o item entregue), `desktop/README.md` (rótulo 1.1 pt/en),
`linux/README.md`, `windows/README.md`, `macos/README.md`,
`opensuse/README.md` (nomes `1.1.0+labs44`), montadores
`desktop/build-desktop.py`, `linux/build-deb.py`, `opensuse/build-rpm.py`
e `opensuse/tradutor-livros-rpg.spec` (versão `1.1.0`), pacotes em
base64 em partes + `SHA256SUMS` nas quatro pastas, `docs/ROADMAP.md`,
`docs/README.md`, `docs/API.md`, `docs/especificacao.md`,
`docs/AUDITORIA.md` (estado atual sem `labs43` velho), `api/v1/info.json`
e `api/v1/openapi.json` (`siteVersion` do build, API continua `1.7.0`),
`funcionalidades.html` e `formulario-falante.html` (pacotes publicados na
1.1), `CHANGELOG.md` e este diário. Sala: só `README.md` e `README.en.md`
(seção de escolha + item de roadmap), nenhum código. Fora dos repos:
prompt de revisão externa salvo para colar, backup com sha256 em
`~/workspace/backups/`.

**EN:** Translator: `README.md` and `README.en.md` (new section, 1.1
badge, roadmap with the delivered item), `desktop/README.md` (1.1 label
pt/en), `linux/README.md`, `windows/README.md`, `macos/README.md`,
`opensuse/README.md` (`1.1.0+labs44` names), builders
`desktop/build-desktop.py`, `linux/build-deb.py`, `opensuse/build-rpm.py`
and `opensuse/tradutor-livros-rpg.spec` (version `1.1.0`), packages as
base64 in parts + `SHA256SUMS` in the four folders, `docs/ROADMAP.md`,
`docs/README.md`, `docs/API.md`, `docs/especificacao.md`,
`docs/AUDITORIA.md` (current state without stale `labs43`),
`api/v1/info.json` and `api/v1/openapi.json` (build `siteVersion`, API
stays `1.7.0`), `funcionalidades.html` and `formulario-falante.html`
(packages published at 1.1), `CHANGELOG.md` and this diary. Classroom:
only `README.md` and `README.en.md` (choice section + roadmap item), no
code. Outside the repos: an external-review prompt saved for pasting, and
a sha256 backup in `~/workspace/backups/`.

### Como funciona por dentro / How it works inside

**PT:** A pasta local não é repositório git; a publicação é snapshot de
arquivos UTF-8 pela ferramenta do GitHub, em partes abaixo dos limites
(2.000 arquivos, 16 MiB por envio) — por isso site/docs vão num envio e os
pacotes em base64 (cerca de 15–16 MB por plataforma) vão em envios
separados por pasta. Snapshot não apaga: arquivo remoto que sai de cena
precisa de deleção explícita, feita só para os snapshots `labs43`
substituídos, conferidos nome a nome. Branch novo nasce do `main`
publicado pela API (`create_branch` com `from_branch: main`), sem
reescrever o `main`. O Pages continua servindo o `main`; o rodapé da
página e os READMEs explicam que Experimental abre no GitHub. Os pacotes
embutem o site inteiro (sem as pastas das outras plataformas, para pacote
não embutir pacote) e sobem servidor só local em `127.0.0.1:8765`.

**EN:** The local folder is not a git repository; publishing is a UTF-8
file snapshot through the GitHub tool, in parts below the limits (2,000
files, 16 MiB per upload) — so site/docs go in one upload and the base64
packages (about 15–16 MB per platform) go in separate uploads per folder.
A snapshot does not delete: a remote file leaving the scene needs explicit
deletion, done only for the replaced `labs43` snapshots, checked name by
name. The new branch is born from the published `main` through the API
(`create_branch` with `from_branch: main`), without rewriting `main`.
Pages keeps serving `main`; the page footer and the READMEs explain that
Experimental opens on GitHub. The packages embed the whole site (without
the other platforms' folders, so a package never embeds a package) and
start a local-only server on `127.0.0.1:8765`.

### Testes e resultado / Tests and results

**PT:** Antes de publicar: `node ci-local.mjs` verde nos dois
repositórios (sintaxe de `assets/*.js`, 23 testes de `qualidade.js`,
suíte inteira incluindo o teste do menu multilíngue com a contagem de 386
travada, versão única index × assets em `labs44`, CSP mínima, soberania de
rede e `qualidade.js` idêntico nos dois repos por sha256). Pacotes
remontados e conferidos localmente: decodificar o base64 em partes de cada
plataforma, sha256 batendo com o `SHA256SUMS` da pasta, extrair `.deb` e
`.zip`, confirmar `labs44` e `assets/multilingue.js` dentro do pacote e
servir o site extraído em `127.0.0.1` com HTTP 200 em `/`, `index.html`,
`assets/app.js?v=labs44`, `assets/multilingue.js?v=labs44` e
`sw.js?v=labs44`. Depois de publicar: conferência ao vivo do site
(`?v=labs44`, menu em português, rodapé 1.1 × Experimental) e dos links
dos dois branches nos dois repositórios; os SHAs dos commits ficam no
histórico do GitHub e no relatório da etapa, não fingidos aqui.

**EN:** Before publishing: `node ci-local.mjs` green in both repositories
(syntax of `assets/*.js`, 23 `qualidade.js` tests, the whole suite
including the many-languages menu test with the 386 count locked, single
version index × assets at `labs44`, minimum CSP, network sovereignty and
`qualidade.js` identical in both repos by sha256). Packages rebuilt and
checked locally: decode each platform's base64 parts, sha256 matching the
folder's `SHA256SUMS`, extract `.deb` and `.zip`, confirm `labs44` and
`assets/multilingue.js` inside the package and serve the extracted site on
`127.0.0.1` with HTTP 200 on `/`, `index.html`, `assets/app.js?v=labs44`,
`assets/multilingue.js?v=labs44` and `sw.js?v=labs44`. After publishing:
live check of the site (`?v=labs44`, menu in Portuguese, 1.1 ×
Experimental footer) and of both branch links in both repositories; commit
SHAs live in the GitHub history and in the stage report, not faked here.

### Limites / Limits

**PT:** Instalar os pacotes em máquina real (Synaptic, zypper/dnf,
Windows com Python, macOS com Gatekeeper), traduzir livro real com chave
real no menu multilíngue e testar no Android continuam sendo teste da
comunidade — daqui só se prova decodificação, sha, extração e HTTP local.
Sem repositório APT/OBS e sem assinatura Windows/Apple. Os READMEs pt/en
divergem dos outros 35 até o fechamento, de propósito e registrado; as 56
chaves novas da interface seguem com fallback em inglês nas outras 34
línguas (paridade de 744 chaves sem fingir tradução). O branch
`experimental` nasce igual ao `main`: quem abrir esperando função nova
extra vai achar o mesmo conteúdo, e isso está dito nos READMEs.

**EN:** Installing the packages on a real machine (Synaptic, zypper/dnf,
Windows with Python, macOS with Gatekeeper), translating a real book with
a real key in the many-languages menu and testing on Android remain
community testing — from here only decoding, sha, extraction and local
HTTP are proven. No APT/OBS repository and no Windows/Apple signature. The
pt/en READMEs diverge from the other 35 until closing, on purpose and
recorded; the 56 new interface keys keep English fallback in the other 34
languages (744-key parity without faking translation). The `experimental`
branch is born identical to `main`: anyone opening it expecting extra new
function will find the same content, and the READMEs say so.

### Próximo passo / Next step

**PT:** Comunidade testar a rodada completa com chave real (livro de
verdade, línguas marcadas, ZIP conferido) e instalar os pacotes em máquina
real, contando aparelho + passo onde parou. Correção só do que a
comunidade reportar quebrado; função nova entra no `experimental` e só
desce para a 1.1 quando estiver provada. No ritual “fechamos o produto”:
tradução total dos textos novos nas 37 línguas, READMEs realinhados,
versão final declarada — e esta regra do diário continua valendo em cada
alteração até lá.

**EN:** The community tests the full round with a real key (a real book,
ticked languages, ZIP checked) and installs the packages on real machines,
reporting device + the step where it stopped. Fixes only for what the
community reports broken; new function lands on `experimental` and only
comes down to 1.1 once proven. At the “we close the product” ritual: full
translation of the new texts into the 37 languages, READMEs realigned,
final version declared — and this diary rule keeps applying to every
change until then.

## 08/12/2026 — Agradecimentos: Grok (xAI) entra na lista

**PT:** Problema: a lista “Agradecimentos às IAs consultadas” dos READMEs
tinha Muse (Meta), Gemini · Google AI (Google), Claude (Anthropic),
ChatGPT (OpenAI) e NVIDIA AI (NVIDIA), mas não o Grok (xAI), que entra
agora no circuito de revisão externa (prompt salvo para colar, com raws do
menu multilíngue, `app.js`, `sw.js`, README, este diário e roadmap, mais o
pitch do projeto). Decisão: acrescentar só a linha de nome
“- Grok (xAI)” — como é só nome próprio em lista, sem frase para traduzir,
entra nas 37 línguas dos dois repositórios (Tradutor e Sala) sem
retradução e sem quebrar paridade; alternativa de pôr só em pt/en foi
rejeitada porque nome não precisa esperar o fechamento. Arquivos:
`README*.md` (37) nos dois repos; pacotes desktop do Tradutor remontados
depois, para o snapshot continuar uniforme. Teste: conferência de que as
37+37 listas têm a linha nova e `node ci-local.mjs` verde. Limite:
agradecimento não é endosso nem garantia de revisão feita; a revisão do
Grok acontece quando o autor colar o prompt. Próximo passo: publicar junto
com a rodada 1.1 e registrar o retorno da revisão quando vier.

**EN:** Problem: the READMEs' “Acknowledgements to the AIs consulted” list
had Muse (Meta), Gemini · Google AI (Google), Claude (Anthropic), ChatGPT
(OpenAI) and NVIDIA AI (NVIDIA), but not Grok (xAI), which now joins the
external-review circuit (a saved prompt to paste, with raws of the
many-languages menu, `app.js`, `sw.js`, README, this diary and roadmap,
plus the project pitch). Decision: add only the name line “- Grok (xAI)” —
as it is just a proper name in a list, with no sentence to translate, it
goes into the 37 languages of both repositories (Translator and Classroom)
without retranslation and without breaking parity; the alternative of
pt/en only was rejected because a name does not need to wait for closing.
Files: `README*.md` (37) in both repos; Translator desktop packages
rebuilt afterwards so the snapshot stays uniform. Test: check that all
37+37 lists carry the new line and `node ci-local.mjs` green. Limit: an
acknowledgement is not an endorsement nor a guarantee a review happened;
the Grok review happens when the author pastes the prompt. Next step:
publish with the 1.1 round and record the review's return when it comes.

## 08/12/2026 — Commit só no final: regra nova e a verdade desta publicação

**PT:** Decisão do autor, registrada nesta data: **segurar local, testar e
publicar um commit só por repositório/branch, no final**. A verdade desta
rodada, sem fingir: a mensagem chegou **depois** de a publicação já ter
começado picada, então o histórico não foi reescrito. Por quê picado: a
primeira tentativa de enviar o site inteiro de uma vez (260 arquivos,
6,7 MB) foi recusada pelo servidor com HTTP 413 (corpo grande demais); o
teto prático encontrado foi cerca de 2,7 MB por envio. Resultado exato no
Tradutor: **27 commits de envio** (3 do site/docs + 6 por plataforma de
pacote em base64: linux, windows, macos, opensuse) **+ 1 commit** com
este registro e a correção do CHANGELOG = **28 commits** nesta rodada. Na
Sala: **1 commit só** (37 READMEs), como a regra manda. Alternativa de
reescrever o histórico para juntar tudo num commit: rejeitada pelo autor
(“não reescrever histórico; relatar verdade”) e porque force-push apagaria
o registro do que aconteceu. Consequência assumida: os snapshots antigos
`labs43` em base64 (71 arquivos nas quatro pastas) **continuam no remoto**
por enquanto — a ferramenta de deleção apaga um arquivo por commit, e 71
commits de deleção violariam a regra nova muito mais do que o snapshot
velho incomoda; `SHA256SUMS` e READMEs apontam para os pacotes novos
`1.1.0+labs44`, e os velhos ficam órfãos, sem link. A entrada anterior e o
CHANGELOG diziam que os substituídos sairiam/saíram: fica corrigido aqui e
lá. Próximo passo: remoção dos órfãos numa operação única quando houver
ferramenta para isso, e daqui em diante commit só no final — se o limite
obrigar partir base64, o número exato e o porquê vão no relatório e neste
diário, sem fingir commit único.

**EN:** The author's decision, recorded on this date: **hold locally, test,
and publish a single commit per repository/branch, at the end**. The truth
of this round, without pretending: the message arrived **after** publishing
had already started in pieces, so history was not rewritten. Why in
pieces: the first attempt to send the whole site at once (260 files,
6.7 MB) was refused by the server with HTTP 413 (body too large); the
practical ceiling found was about 2.7 MB per upload. Exact result in the
Translator: **27 upload commits** (3 for site/docs + 6 per base64 package
platform: linux, windows, macos, opensuse) **+ 1 commit** with this record
and the CHANGELOG correction = **28 commits** in this round. In the
Classroom: **a single commit** (37 READMEs), as the rule requires. The
alternative of rewriting history to join everything into one commit:
rejected by the author (“do not rewrite history; report the truth”) and
because force-push would erase the record of what happened. Owned
consequence: the old `labs43` base64 snapshots (71 files in the four
folders) **remain on the remote** for now — the deletion tool deletes one
file per commit, and 71 deletion commits would violate the new rule far
more than the old snapshot bothers anyone; `SHA256SUMS` and the READMEs
point to the new `1.1.0+labs44` packages, and the old ones sit orphaned,
unlinked. The previous entry and the CHANGELOG said the replaced ones
would leave/had left: corrected here and there. Next step: remove the
orphans in a single operation when a tool for that exists, and from now on
commit only at the end — if the limit forces splitting base64, the exact
number and the reason go in the report and in this diary, without faking a
single commit.

## 08/12/2026 — Caixa de ferramentas de PDF no branch experimental

**PT — Problema.** O autor perguntou se o iLovePDF tinha algo a adicionar ao projeto e aprovou: “Adiciona a caixa de ferramentas de PDF no experimental”, reforçando “E coloca no roadmap também”. O iLovePDF é uma caixa de ferramentas (juntar, dividir, comprimir, girar, organizar, recortar, marca d'água, numerar, comparar, ocultar, reparar) que processa no servidor deles, com limites no plano grátis. O Tradutor já traduzia melhor (glossário mandando, diagramação página por página, 386 línguas), mas quem traduzia ainda precisava de outro site para juntar capítulos, comprimir para enviar ou numerar — mandando o arquivo para servidor de terceiros. Valor para agência/editora: traduzir, juntar, comprimir, numerar e entregar sem mandar arquivo pra servidor de ninguém.

**Decisão.** Implementar em código próprio, 100% local no navegador, **só no branch `experimental`** (build interno `labs45`); a `main` 1.1 em desenvolvimento não recebe a função, só o registro no roadmap/diário. A caixa mora em Mais opções da primeira página; o caminho KISS (upload, chave, língua, um botão amarelo) não muda. Sem chave de IA: ferramenta de PDF não gasta fichinha.

**Alternativas descartadas.** (1) Usar a API do iLovePDF: mandaria o arquivo da pessoa para servidor de terceiros e exigiria chave/conta — contra a soberania do projeto. (2) Copiar código de outro site de ferramentas: licença e procedência duvidosas; pdf-lib (MIT) e pdf.js (Apache-2.0), já usados pelo Tradutor, resolvem. (3) Colocar na `main`: o autor mandou experimental; função nova nasce onde pode quebrar. (4) Proteger com senha “de mentirinha”: pdf-lib não cifra PDF; fingir proteção seria desonesto e perigoso. Ficou fora, dito na tela, no README, no roadmap e aqui; entra quando houver biblioteca local que cifre de verdade. (5) Redigir pintando tarja sobre o texto: o texto continua no arquivo, recuperável — é o erro clássico de redação. Rejeitado.

**Arquivos.** Novo `assets/ferramentas-pdf.js` (motor, preguiçoso: só carrega ao abrir Mais opções e rodar; pré-cache offline em `sw.js`), painel em `assets/app.js` (`renderPdfTools`), 4 chaves novas de interface (`y179`–`y182`, pt no código, en no dicionário, fallback en nas outras 35 — tradução total só no fechamento), `tests/ferramentas-pdf.test.mjs`, README pt/en, `docs/ROADMAP.md`, `CHANGELOG.md` e este diário. Build interno `labs44`→`labs45` em index/imports/service worker para o cache não servir módulo velho; versão do produto continua 1.1 em desenvolvimento, nunca declarada final.

**Como funciona por dentro.** O motor recebe pdf-lib/pdf.js **injetados** por quem chama: na tela, `assets/cdn.js` carrega do CDN sob demanda; no teste, a cópia local em `/tmp` entra pela mesma porta. Isso mantém o módulo sem dependência, fora da abertura (~3 KB intactos) e testável em Node. Renderizar página (comprimir forte, PDF→imagem, redigir) também é callback injetado: no navegador, pdf.js + canvas, **uma página por vez**, canvas descartado ao fim de cada página, para a memória do Android. Operação longa reporta progresso e aceita `AbortSignal` (botão Parar); abortar não entrega arquivo pela metade. Ferramentas: juntar na ordem da lista (↑↓); dividir por grupos `1-3; 4-6` em ZIP (sem grupo, uma página por arquivo); comprimir **leve** (reescreve com fluxos de objetos, texto selecionável, ganho pequeno) e **forte** (página vira JPEG na qualidade escolhida, ganho grande, texto deixa de ser selecionável — dito na tela antes, tamanho antes/depois depois, inclusive “não diminuiu” quando não diminui); girar, organizar por ordem escrita ou inverter, remover/extrair por intervalos (`1-3, 5, 8-`, página fora do documento é erro dito, não corte silencioso); recortar margens em mm com trava contra recorte que apaga a página; marca d'água de texto e numeração com formato `{n}/{total}`; PDF→JPG/PNG em ZIP e JPG/PNG→PDF; comparar **texto** por página (linhas que saíram/entraram — não é comparação visual de layout, dito na tela); **redigir de verdade**: a busca acha o termo nos itens de texto do pdf.js, a página afetada é rasterizada, a tarja entra sobre a imagem e a página nova não tem camada de texto nenhuma — o termo some do arquivo; página sem o termo é copiada intacta; termo não achado (grafia ou PDF escaneado sem texto) é erro dito e nada é alterado; reparar relê tolerante e reescreve a estrutura; metadados ver/editar/remover (remover apaga campos do Info e o fluxo XMP do catálogo); **desbloquear só o próprio PDF**: a senha digitada é conferida pelo pdf.js antes de copiar as páginas sem a trava — senha errada não abre nada, e não há caminho para quebrar proteção de terceiros.

**Testes.** `tests/ferramentas-pdf.test.mjs` gera PDFs sintéticos com pdf-lib e exercita cada ferramenta: intervalos e erros de intervalo, comparar, juntar (5 páginas na ordem), dividir em grupos e página por página, extrair/remover (incluindo recusar remover tudo), organizar/inverter, girar só a página pedida, recortar com trava, marca d'água, numeração, metadados ler/editar/remover, reparar, comprimir leve e forte (render sintético JPEG), imagem→PDF e PDF→imagens, redigir (1 página tarjada, termo ausente recusado), desbloquear (senha certa abre, errada não) e abortar sem entregar. Sem a cópia local do pdf-lib em `/tmp`, o teste roda só a lógica pura e diz isso — mesmo padrão honesto do `layout.test.mjs`. `node ci-local.mjs` verde no experimental (sintaxe, suíte inteira, versão única, CSP, soberania de fetch, hash do `qualidade.js`). Publicação em **um commit só** no branch `experimental`, como manda a regra; na `main` e na Sala, só roadmap/diário pt/en registrando o item, também um commit só em cada.

**Limites honestos.** Proteger com senha fora (acima). Comprimir forte perde texto selecionável e pode piorar PDF já enxuto — a tela avisa e o relatório mostra antes/depois. Redigir depende de texto extraível: PDF escaneado sem OCR não é achado pela busca e nada é alterado. Comparar é texto, não layout. Marca d'água/numeração usam fonte padrão WinAnsi: caractere fora dela vira `?`. Arquivo muito grande continua limitado pela memória do aparelho; página por página ajuda, não faz milagre. Teste em Android real, com PDF real de agência, é da comunidade.

**Próximo passo.** Comunidade testar no experimental; defeito vira ticket com aparelho e passo. Se a caixa provar valor sem quebrar o KISS, ela entra na versão final no ritual “fechamos o produto”, com tradução total das 37 línguas de uma vez.

**EN — Problem.** The author asked whether iLovePDF had anything to add and approved: “Add the PDF toolbox to experimental”, adding “And put it in the roadmap too”. iLovePDF is a toolbox (merge, split, compress, rotate, organize, crop, watermark, number, compare, redact, repair) processing on their servers, with free-plan limits. The Translator already translated better (glossary ruling, page-by-page layout, 386 languages), but whoever translated still needed another site to merge chapters, compress for sending, or number pages — sending the file to a third-party server. Value for agencies/publishers: translate, merge, compress, number and deliver without sending files to anyone's server.

**Decision.** Build it in our own code, 100% local in the browser, **only on the `experimental` branch** (internal build `labs45`); `main` at 1.1 in development does not get the feature, only the roadmap/diary record. The toolbox lives under More options on the first page; the KISS path (upload, key, language, one yellow button) is unchanged. No AI key: PDF tools spend no tokens.

**Rejected alternatives.** (1) iLovePDF's API: would send the person's file to a third-party server and need a key/account — against the project's sovereignty. (2) Copying another toolbox site's code: doubtful license/provenance; pdf-lib (MIT) and pdf.js (Apache-2.0), already used by the Translator, suffice. (3) Shipping on `main`: the author said experimental; new features are born where they may break. (4) Fake password protection: pdf-lib cannot encrypt PDFs; pretending would be dishonest and dangerous. Left out, said on screen, in the README, roadmap and here; it arrives when an honest local library exists. (5) Redacting by painting a bar over text: the text stays recoverable in the file — the classic redaction mistake. Rejected.

**Files.** New `assets/ferramentas-pdf.js` (lazy engine; offline pre-cache in `sw.js`), panel in `assets/app.js` (`renderPdfTools`), 4 new interface keys (`y179`–`y182`, Portuguese in code, English in the dictionary, English fallback in the other 35 — full translation only at closing), `tests/ferramentas-pdf.test.mjs`, PT/EN READMEs, `docs/ROADMAP.md`, `CHANGELOG.md` and this diary. Internal build `labs44`→`labs45` across index/imports/service worker so cache never serves a stale module; the product version stays 1.1 in development, never declared final.

**How it works inside.** The engine receives pdf-lib/pdf.js **injected** by the caller: on screen, `assets/cdn.js` loads them from the CDN on demand; in tests, the local copy in `/tmp` enters through the same door. The module stays dependency-free, out of the opening (~3 KB intact), and testable in Node. Page rendering (strong compression, PDF→image, redaction) is also an injected callback: in the browser, pdf.js + canvas, **one page at a time**, canvas discarded after each page, for Android memory. Long operations report progress and accept an `AbortSignal` (Stop button); aborting delivers no half file. Tools: merge in list order (↑↓); split by groups `1-3; 4-6` into a ZIP (no group, one page per file); compress **light** (object-stream rewrite, selectable text, small gain) and **strong** (page becomes JPEG at the chosen quality, large gain, text no longer selectable — said on screen beforehand, before/after sizes afterwards, including “did not shrink” when it does not); rotate, organize by written order or reverse, remove/extract by ranges (`1-3, 5, 8-`; an out-of-document page is a spoken error, never a silent cut); crop margins in mm with a guard against cropping the page away; text watermark and page numbers with `{n}/{total}` format; PDF→JPG/PNG ZIP and JPG/PNG→PDF; compare **text** per page (lines removed/added — not visual layout comparison, said on screen); **true redaction**: search finds the term in pdf.js text items, the affected page is rasterized, the bar goes over the image, and the new page has no text layer at all — the term leaves the file; pages without the term are copied intact; a term not found (spelling, or scanned PDF without text) is a spoken error and nothing changes; repair re-reads tolerantly and rewrites the structure; metadata view/edit/remove (removing clears Info fields and the catalog XMP stream); **unlock only your own PDF**: the typed password is verified by pdf.js before pages are copied without the lock — a wrong password opens nothing, and there is no path to break third-party protection.

**Tests.** `tests/ferramentas-pdf.test.mjs` generates synthetic PDFs with pdf-lib and exercises every tool: ranges and range errors, compare, merge (5 pages in order), split by groups and page by page, extract/remove (including refusing to remove everything), organize/reverse, rotate only the asked page, crop with guard, watermark, numbering, metadata read/edit/remove, repair, light and strong compression (synthetic JPEG render), image→PDF and PDF→images, redaction (1 page barred, absent term refused), unlock (right password opens, wrong does not) and abort without delivering. Without the local pdf-lib copy in `/tmp`, the test runs pure logic only and says so — the same honest pattern as `layout.test.mjs`. `node ci-local.mjs` green on experimental (syntax, whole suite, single version, CSP, fetch sovereignty, `qualidade.js` hash). Published as **a single commit** on the `experimental` branch, as the rule requires; on `main` and in the Classroom, only PT/EN roadmap/diary recording the item, also one commit each.

**Honest limits.** Password protection is out (above). Strong compression loses selectable text and can worsen an already lean PDF — the screen warns and the report shows before/after. Redaction depends on extractable text: a scanned PDF without OCR is not found by search and nothing changes. Compare is text, not layout. Watermark/numbering use a standard WinAnsi font: characters outside it become `?`. Very large files remain bound by device memory; page-by-page helps, it does not perform miracles. Testing on a real Android with a real agency PDF is the community's.

**Next step.** Community tests on experimental; defects become tickets with device and step. If the toolbox proves its value without breaking KISS, it enters the final version at the “we close the product” ritual, with the full 37-language translation all at once.

## 08/12/2026 — Revisão da Grok do Tradutor 1.1/labs44: três correções mínimas

**PT — Problema.** A Grok (xAI) revisou o Tradutor 1.1/build interno `labs44` a partir dos raws, do roadmap e do pitch que o autor mandou. O resto da revisão foi aprovação — sem vazamento de chave, primeira página KISS intacta, gramática pt/en ok — e isso fica registrado sem inventar bug novo. Três correções mínimas de honestidade/manutenção da rodada 08/12/2026 foram apontadas, confirmadas pela Grok com código exato e aplicadas junto da caixa de ferramentas de PDF, no mesmo commit final do branch `experimental` (a Grok já estava nos agradecimentos às IAs consultadas).

**Decisão e implementação.** (1) **Número hardcoded na UI:** o texto do menu multilíngue dizia “Catálogo com 386 línguas” com o número escrito à mão em `assets/app.js`; se o catálogo crescer, a tela mentiria. Agora lê `multi.mod?.WORLD_LANGUAGES?.length ?? 386` — a mesma fonte que o teste conta — com fallback 386 enquanto o módulo preguiçoso não carregou. (2) **Memória do Android:** os PDFs prontos ficavam em `multi.donePdfs` depois de o ZIP baixar, segurando memória da sessão sem necessidade. Agora, logo após `download(zipName,zipBytes,'application/zip')`, entra `multi.donePdfs.clear()` liberando os `pdfBytes` da sessão. Conferido no código: retomar continua valendo pelo registro leve (`doneIds` no IndexedDB) — língua pronta é pulada sem regastar a chave, e o ZIP novo traz só as novas, como a tela já avisava; limpar não quebra baixar de novo, só não repete no ZIP o que já baixou. Arquitetura igual, aviso de limite mantido: livro grande em muitas línguas continua limitado pela memória do aparelho enquanto traduz. (3) **Condição morta do ETA:** `estimateEta` em `assets/multilingue.js` tinha `!startedAt && startedAt !== 0`, que nunca é verdade para `startedAt` válido; simplificado para `if (!startedAt || doneUnits < 2 || elapsedMs < 3000 || totalUnits <= doneUnits)`, como a Grok sugeriu. Consequência assumida: `startedAt: 0` agora significa “não começou” e o ETA fica “estimando…” — o teste que usava 0 como início válido foi corrigido para um instante real.

**Testes.** `tests/multilingue.test.mjs` trava as três: fonte única do número (e ausência do 386 escrito à mão), `multi.donePdfs.clear()` logo após o download do ZIP e ETA sem início retornando nulo, além da faixa de ETA com amostra. `node ci-local.mjs` verde no experimental junto da caixa de ferramentas. **Limite:** a revisão foi sobre o código publicado; Android real com livro real continua teste da comunidade. **Próximo passo:** registrar o retorno de futuras revisões do mesmo jeito — aprovação registrada, correção mínima aplicada com teste, nada de loop infinito.

**EN — Problem.** Grok (xAI) reviewed the Translator 1.1/internal build `labs44` from the raw files, roadmap and pitch the author sent. The rest of the review was approval — no key leakage, KISS first page intact, PT/EN grammar OK — recorded here without inventing new bugs. Three minimal honesty/maintenance fixes from the 08/12/2026 round were pointed out, confirmed by Grok with exact code, and applied together with the PDF toolbox, in the same final commit on the `experimental` branch (Grok was already in the thanks to consulted AIs).

**Decision and implementation.** (1) **Hardcoded number in the UI:** the many-languages menu said “Catalog with 386 languages” with the number written by hand in `assets/app.js`; if the catalog grows, the screen would lie. It now reads `multi.mod?.WORLD_LANGUAGES?.length ?? 386` — the same source the test counts — with a 386 fallback while the lazy module has not loaded. (2) **Android memory:** finished PDFs stayed in `multi.donePdfs` after the ZIP downloaded, holding session memory for nothing. Now, right after `download(zipName,zipBytes,'application/zip')`, `multi.donePdfs.clear()` frees the session's `pdfBytes`. Checked in the code: resuming still works through the light registry (`doneIds` in IndexedDB) — a finished language is skipped without spending the key again, and the new ZIP carries only the new ones, as the screen already said; clearing does not break downloading again, it just does not repeat in the ZIP what already downloaded. Same architecture, limit warning kept: a large book in many languages remains bound by device memory while translating. (3) **Dead ETA condition:** `estimateEta` in `assets/multilingue.js` had `!startedAt && startedAt !== 0`, never true for a valid `startedAt`; simplified to `if (!startedAt || doneUnits < 2 || elapsedMs < 3000 || totalUnits <= doneUnits)`, as Grok suggested. Owned consequence: `startedAt: 0` now means “not started” and ETA stays “estimating…” — the test that used 0 as a valid start was corrected to a real instant.

**Tests.** `tests/multilingue.test.mjs` locks all three: single source for the number (and absence of the hand-written 386), `multi.donePdfs.clear()` right after the ZIP download, and ETA with no start returning null, besides the sampled ETA range. `node ci-local.mjs` green on experimental together with the PDF toolbox. **Limit:** the review covered the published code; a real Android with a real book remains the community's test. **Next step:** record future review returns the same way — approval recorded, minimal fix applied with a test, no infinite loop.

## 08/12/2026 — Experimental recebe o retrabalho pós-teste de campo (labs47)

**PT.** Mesma melhoria da main (labs46) aplicada onde coube, sem misturar branches e sem apagar a caixa de ferramentas de PDF: uma tela só, rodapé em "Mais", capas/música/SW fora do caminho crítico, partes adaptativas, prompt enxuto, verify-fix só em problema sério com aviso da escola, multilíngue 2 línguas por vez, prévia viva, template mobile/RTL. Abertura medida neste branch: 311.081 B. Diário completo e números antes/depois na main; `ci-local` verde aqui também. **EN.** Same field-test rework as main (labs46) applied where it fits, PDF toolbox kept, branches not mixed; full diary and before/after numbers on main; local CI green here too.

**Decisões do autor na mesma rodada (valem nos dois branches).** (1) Escola fora do Tradutor, Sala separada intacta: removidos conector, segunda chave/professora, escola por língua e extra na estimativa; fica uma chave só, auditoria e correção local (e a mesma IA só no problema sério). (2) Mais de uma chave opcional como reserva: chave reserva com empresa detectada pelo formato, só na aba, entra só no limite (429) — sem escola/professora. (3) Minetest/voxel/partida/delírio/Golly/stream/IA Labs jogo fora do Tradutor (código removido, módulos fora do SW); Sala/Minecraft/Minetest separados intactos. (4) Sem chave pública: em site estático ela ficaria visível no código, copiável por qualquer um, a conta estouraria o limite e seria banida — quem não tem chave usa tutorial de chave grátis, exemplo sem chave, prompt para colar na IA que já usa, ou Ollama local; dito em uma frase na tela, sem poluir. (5) Núcleo: página inicial mínima (arquivo, língua, chaves, botão) + janela de progresso (etapa simples, página X/Y, ETA honesto, parar, fim baixar); todo o resto é supérfluo e só mora em Mais opções, sem competir nem pesar. Abertura final medida na main: 275.914 B (app.js 237.067 → ~211 KB com os cortes). **EN.** Author decisions, both branches: school removed from the translator (Sala stays separate), optional reserve key for rate limits, Minetest/voxel/match/delirium/Golly/stream/game IA Labs removed, no public key (visible/copyable on a static site, quota would blow and the account get banned — free-key tutorial, no-key example, paste-prompt or local Ollama instead), core = minimal home screen + progress window, everything else superfluous behind More options.

**Definição do produto (autor):** tela única com 4 coisas — PDF, carga de treinamento (referências/glossário/pares bilíngues, fonte dos termos), chaves e língua/botão. A qualidade vem da carga: termo copiado da referência, transliteração quando a língua pede, uniformização — parecendo profissional por causa da carga de teste. / **Product definition:** one screen, 4 things — PDF, training load (references/glossary/bilingual pairs, the term source), keys, language/button; quality comes from the load.

**Carga ou comunidade:** sem carga da pessoa, fontes abertas (SRD/glossário público/Wikipédia) abaixo do livro oficial e da referência dela, procedência dita, sem login/paywall/livro protegido. / **Load or community:** open sources below the official book and the person's references, provenance stated, no login/paywall/protected book.
