# Comparação com tradutores de livro com IA — 16/12/2026

Pedido do Gustavo: olhar o código-fonte de OpenBookTranslation,
bilingual_book_maker e Dusk Translate, entender como funcionam e
implementar no nosso código o que fizer sentido, respeitando licença.
Leitura feita em cópia local temporária, só leitura de texto; nenhum
código externo foi executado, instalado ou copiado para cá. As
melhorias aplicadas são implementação própria a partir da ideia geral,
provadas vermelho→verde em
`tests/comparacao-tradutores-livro-20261216.test.mjs`.

## Licenças (conferidas no arquivo LICENSE de cada um)

| Projeto | Licença | O que isso permite aqui |
|---|---|---|
| OpenBookTranslation (`AlvaroVeloso070/openbooktranslation`) | Apache-2.0 | Usar ideia e até código com aviso; não copiamos código. |
| bilingual_book_maker (`yihong0618/bilingual_book_maker`) | MIT (Copyright 2023 yihong) | Idem; não copiamos código. Atenção: o fork `missuo/bilingual_book_maker` está parado em 2023 — o repo vivo é o do yihong0618. |
| Dusk Translate (`eye9444/Dusk-Translate`) | **Nenhuma** — README diz "No license has been selected… reuse and redistribution are not granted by default" | Só ideia geral observada; nenhum código, texto ou prompt copiado. |
| Nosso Tradutor | AGPL-3.0 | Continua AGPL; nada de terceiro entrou no repo, então `THIRD-PARTY-LICENSES.md` não muda. |

## Como cada um funciona (arquivos lidos)

### OpenBookTranslation (alpha 0.3.0, computador, Python)
- Livro vira blocos com id; `pipeline/chunker.py` agrupa blocos sem
  partir bloco e sem cruzar capítulo; `pipeline/runner.py` traduz só
  pendente/falhado, trabalhadores por capítulo em ordem, contexto dos
  blocos anteriores já traduzidos, pausa em limite de uso/autenticação
  sem perder o pronto (SQLite).
- `placeholders.py`: marcação inline vira `⟦n⟧…⟦/n⟧` e a resposta é
  validada por falta, duplicação, desconhecido e aninhamento errado.
- `pipeline/glossary.py`: glossário do usuário vence; análise só
  acrescenta termo novo, nunca sobrescreve.
- QA separado (`qa/`): formato, língua, comprimento, não traduzido,
  glossário, placeholder. Chave Anthropic no chaveiro do sistema;
  assinatura usa a ferramenta oficial do fornecedor.
- Limite dele: PDF complexo/coluna/escaneado ainda áspero (README);
  precisa de computador — não serve direto no Moto G15.

### bilingual_book_maker (CLI Python, MIT)
- Loader por formato (EPUB/TXT/SRT/MD/PDF) + tradutor por provedor com
  chave da pessoa (vários provedores, endpoint compatível, modelo
  local); edição bilíngue ou só tradução; retomada por arquivo de
  progresso/ledger.
- `loader/markers.py`: conteúdo protegido inline vira marcador
  atômico, com **evitação de colisão** (marcador que já existe literal
  no livro é renumerado) e limpeza de marcador inventado na resposta;
  reconciliação leniente por decisão registrada deles.
- `translation_checks.py`: aviso (não bloqueio) de bloco que voltou
  idêntico ao original em escrita que a língua-alvo não usa.
- `glossary.py`, `structured.py`, `endpoints.py`, `redaction.py`,
  `request_retry.py`: glossário, resposta estruturada, endpoints,
  redação de segredo e retry são módulos próprios.
- Limite dele: CLI de computador; retomada antiga por índice era
  frágil (o ledger atual melhorou); sem diagramação página igual.

### Dusk Translate (navegador, sem licença — só ideia)
- Workspace de novel: EPUB/TXT/JSON, capítulo a capítulo, original e
  tradução lado a lado, glossário, prompt próprio, projeto local em
  IndexedDB ou nuvem opcional, revisão em estágios com diff.
- Transporte no navegador com chave da pessoa; endpoint custom exige
  HTTPS sem credencial/query/fragmento na URL; stream só conta como
  sucesso com fim confirmado do provedor, não com `[DONE]` solto nem
  conexão caída; chave fora do snapshot do projeto.
- Limite dele: foco japonês→inglês, hospedado com conta/nuvem
  opcionais, sem licença de reuso.

## O que já tínhamos (conferido no nosso código, não refeito)
Checkpoint/Retomar sem regastar pronta, glossário com hierarquia e
conflito resolvido, contexto anterior (shadow), cerca anti-injeção no
prompt, máscara de LaTeX, QA de estrutura/números/termos, rotação de
chaves com cooldown, endpoint de provedor nomeado preso ao host da
empresa, chave fora de ticket/log. Nessas frentes os três não trazem
nada que faltasse.

## Lacunas provadas e corrigidas aqui (vermelho→verde)
1. **Stream sem fim confirmado virava tradução pronta.** Conexão que
   fechava no meio (sem `finish_reason`/`[DONE]`, sem `message_stop`,
   sem `finishReason`) aceitava metade como pronta. Agora
   `readSseStream` expõe `complete` e quem chama barra com erro de
   rede recuperável (gira reserva, nada aceito). `[DONE]` explícito
   continua fechando, para gateway que só manda `[DONE]` não quebrar.
   Fim anormal sem stream (`tool_calls`, Gemini `SAFETY`, Claude
   `refusal`) também não vira pronto.
2. **Fórmula contada só por presença.** Mesma fórmula duas vezes no
   original e uma na tradução passava; fórmula duplicada pela IA
   passava; placeholder inventado `⟦TX9⟧` passava. Agora
   `structureIssues` conta ocorrências e acusa placeholder sobrando.
3. **Colisão de placeholder com literal do livro.** Livro que imprime
   `⟦TX0⟧` literal tinha o literal trocado pela fórmula na volta.
   Agora o prefixo da máscara ganha `L` até não colidir.
4. **Endpoint livre escapava da guarda fora do campo de chave.**
   Guardado antigo/importado/alternate chamando a API direto aceitava
   `custom` em http público e com query/fragmento na URL. Agora a
   guarda vale na chamada: https ou localhost, sem query/fragmento;
   localhost http (LM Studio/Ollama) continua valendo.

## Não feito / não provado
- Nada publicado nesta rodada; campo frio no Moto G15 NÃO PROVADO.
- Rodada seguinte (mesmo dia, pedido do Gustavo "copia e cola e faz
  funcionar", respeitando licença): entraram com código próprio e
  teste `tests/comparados-pecas-331.test.mjs` — pré-análise de
  glossário sem sobrescrever o da pessoa (`mergeAnalysisGlossary`,
  ideia OpenBook Apache-2.0), aviso não bloqueante de bloco idêntico
  em escrita incompatível (`scriptIdenticalWarnings`, ideia
  bilingual MIT) e revisão em estágios com diff na Pedra Roseta
  (`stagedReviewDiff`, ideia geral Dusk sem licença: nada copiado).
  Edição bilíngue lado a lado já existia (espelho ONU/Pedra Roseta).
