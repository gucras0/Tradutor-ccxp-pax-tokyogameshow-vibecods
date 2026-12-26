# Documentação — Tradutor de Livros RPG

Aqui está tudo explicado, organizado por pergunta. O manifesto e a
introdução dos READMEs não moram aqui e não foram mexidos: esta pasta é
o manual, não a história.

## Quero usar

1. **Como funciona, KISS:** envie o livro (PDF, mangá ou legenda) →
   glossário e referências, se tiver (opcional, eles mandam nos
   termos) → cole sua chave de IA → escolha a língua → aperte um
   botão só, **“Traduzir — o livro sai na outra língua”**. O site lê
   página por página, traduz em partes, confere o resultado e só
   manda corrigir as partes com problema. Sai PDF diagramado página
   por página para imprimir, e também DOCX, EPUB, MOBI, HTML,
   Markdown (ZIP por capítulos), TXT e audiolivro; mangá volta em
   CBZ/PDF e legenda no mesmo formato. Todo o resto mora em
   **“Mais opções”** e o opcional (escola de agentes, IA Labs)
   começa desligado.
2. **Chave de IA, uma só:** cole a chave e a empresa é detectada pelo
   formato dela, sem seletor. **IBM Watson** abre o campo
   **Project ID** e **Cloudflare** abre o campo **Account ID**, junto
   da chave. Chave e código ficam só na aba, nunca são guardados nem
   enviados para o site; vão direto do navegador para a IA da pessoa.
3. **Onde usar:** Web, Android e iOS no navegador, sem instalar.
   Computador: Linux `.deb` (Synaptic/apt), openSUSE/Fedora `.rpm`
   (zypper), Windows `.zip` e macOS `.app`, em
   [../desktop/README.md](../desktop/README.md) e nas pastas
   `linux/`, `opensuse/`, `windows/` e `macos/`. TempleOS ficou de
   fora porque não tem rede. Site na versão 1.1 final; pacotes desktop remontados na 1.1 final; diário em [diario-de-desenvolvimento.md](diario-de-desenvolvimento.md).
   Pacotes soltos, sem repositório
   APT/OBS e sem assinatura Windows/Apple; instalar em máquina real
   e traduzir livro real com chave de verdade são teste da
   comunidade — quebrou, abra ticket com aparelho + passo onde parou.
4. **Passo a passo e estado do projeto:** [ROADMAP.md](ROADMAP.md).
5. **Cada função, uma por uma, sem historinha:** a página
   `funcionalidades.html` no site (botão da união soviética) e o
   [guia da comunidade](especificacao.md#guia-da-comunidade--cada-detalhe-sem-juridiquês)
   dentro da especificação.
6. **Upscale na chegada, seis páginas, tile lento:** [upscale-seis-paginas.md](upscale-seis-paginas.md) — como funciona, backend nomeado e o que não está provado.

## Quero entender como funciona

- **[especificacao.md](especificacao.md)** — o produto inteiro: ideia,
  método Savage Worlds/SWADE que vai dentro (glossário mandando, termo
  não se inventa, página por página), fluxo, tipos (livro, mangá,
  comic, legenda, Aprender), biblioteca local, memória de tradução,
  loop verificar-corrigir, tela dos agentes, quadro de partes,
  exportações, audiolivro, música, estatísticas, limites honestos.
  A primeira metade é a especificação original; o guia da comunidade,
  no fim, é o estado atual explicado para quem usa.
- **[privacidade-lgpd.md](privacidade-lgpd.md)** — o que acontece com
  livro, chave, biblioteca, memória e estatísticas, em português
  claro, com base legal, registro das operações e seus direitos.
  Não substitui o jurídico.
- **[ROADMAP.md](ROADMAP.md)** — onde o projeto está, teste da
  comunidade, tickets e o que vem depois. O que está fora, está fora
  dito na cara.
- **[roadmap-comercial.md](roadmap-comercial.md)** — do open-source
  ao uso comercial: campo, jurídico, segurança, negócio e suporte,
  em fases, sem preço inventado. EN:
  [roadmap-comercial.en.md](roadmap-comercial.en.md).
- **[software-livre-fsf.md](software-livre-fsf.md)** — alinhamento
  com os critérios da FSF/GNU sem fingir certificação: núcleo AGPL,
  serviços proprietários opcionais, celular da ONU (PWA) e site do
  UNDP (hospedar/embutir, obrigação AGPL). EN:
  [software-livre-fsf.en.md](software-livre-fsf.en.md). Inventário:
  [../THIRD-PARTY-LICENSES.md](../THIRD-PARTY-LICENSES.md).
- **[termos-e-privacidade.md](termos-e-privacidade.md)** — termos BYOK/LGPD,
  limite TPIC e revisão humana, sem parecer jurídico. EN:
  [termos-e-privacidade.en.md](termos-e-privacidade.en.md).
- **[suporte-sla.md](suporte-sla.md)** — suporte melhor esforço, sem SLA
  vinculante; SLA comercial só B2B. EN: [suporte-sla.en.md](suporte-sla.en.md).
- **[roteiro-5min-banca-onu.md](roteiro-5min-banca-onu.md)** — apresentação
  5 min banca+ONU (modo avião, não-egress, custódia). EN:
  [roteiro-5min-banca-onu.en.md](roteiro-5min-banca-onu.en.md).
- **[COBERTURA.md](COBERTURA.md)** — cobertura honesta das 37 línguas:
  sem caso revisado por falante, a língua é experimental.
- **[AUDITORIA.md](AUDITORIA.md)** — registro histórico da auditoria
  P0–P3 do `labs21`; o estado atual está no CHANGELOG.
- **[../formulario-falante.html](../formulario-falante.html)** — formulário
  do falante: casos revisados por quem fala a língua, exportando
  `casos.jsonl` do próprio aparelho, sem enviar nada.

## Quero programar em cima

- **[API.md](API.md)** — módulo JavaScript, iframe com `postMessage`
  e REST via Worker: preparar partes, prompts com glossário,
  conferência, uniformização, loop verificar-corrigir, diagramação e
  exportação. A API não guarda livro nem chave e não traduz sozinha:
  quem traduz é a IA de quem usa, com a chave dela — inclusive IBM
  Watson (`provider: 'watson'` + `projectId`) e NVIDIA
  (`provider: 'nvidia'`, chave `nvapi-` do build.nvidia.com).
- **[../CHANGELOG.md](../CHANGELOG.md)** — cada versão, o que mudou e
  por quê, com cache e service worker de cada entrega.
- **Testes:** `tests/*.test.mjs`, um arquivo por comportamento,
  rodando com `node tests/<nome>.test.mjs` — incluindo
  `tests/watson-ibm.test.mjs` (token IAM, Project ID, campo só com
  Watson) e `tests/nvidia.test.mjs` (endpoint, modelo, chave só na aba) e a suíte sintética de ponta a ponta.

## Regras que valem em todo documento

- Livro oficial traduzido e glossário mandam na terminologia; em
  conflito, o livro vence. Termo sem fonte é provisório, nunca
  inventado como oficial.
- Só upload do arquivo que a pessoa tem. Nada de baixar livro
  protegido de biblioteca pirata, Scribd, Soulseek ou afins.
- Chave de API é da pessoa, fica só na aba e nunca aparece em
  documento, log ou estatística.
- Estatística é agregada e anônima, com número cru e atraso dito —
  sem maquiar.
- Se um documento brigar com o site, o site manda e o documento está
  errado: abra um ticket que a gente corrige o documento.
- [x] 🧪 IA Labs — donate for more (canto superior direito) com experimental começando OFF em toda abertura, mesmo colando a API; Saber mais na bolha com exemplos de APIs gratuitas (Gemini, Groq, OpenRouter, NVIDIA, Mistral — confira o limite, chave só na aba)


## Referência: EleutherAI Minetester

Ambiente de RL totalmente aberto sobre o Minetest (EleutherAI): https://blog.eleuther.ai/minetester-intro/ — pilha transparente e open-source, API de modding com recompensa relayada ao cliente, sincronização cliente-servidor em lockstep determinístico e operação headless, pensado para pesquisa de alinhamento e interação multi-agente/humano-agente. Aqui é referência, não dependência: o nosso `createMinetesterEnv` (assets/voxel.js, idêntico nos dois sites) implementa essas três ideias leve no navegador — recompensa por bloco/trecho do livro, mesma seed + mesmas ações = mesmo mundo, replay headless sem canvas. Experimental atrás do IA Labs, começando OFF; o site simples funciona primeiro.
