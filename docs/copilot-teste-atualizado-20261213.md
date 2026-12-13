# Teste do Copilot atualizado — auditoria de 13/12/2026

## Leitura e limites

Fontes de repositório referidas ao commit `7fe0d4513cc5fb7ed37b4251c39a3f45c268f59f`:

- `docs/diario-de-desenvolvimento.md` — raw aberto; li o topo, incluindo os registros atuais de 1.1.243 e G0-001 pendente. Não li o restante do arquivo.
- `docs/ROADMAP.md` — raw aberto; li o topo, que mantém o experimento de uma página antes de novas frentes e registra Android/campo como não validado. Não li o restante do arquivo.
- `README.md` — raw aberto e lido integralmente (331 linhas). A versão estável declarada no cabeçalho e na seção “Escolha sua versão” é 1.1.243; há também uma menção antiga a 1.1.237 em uma seção expandida.
- PR #90 — li descrição, diff, estado e verificações. É rascunho aberto; seu diff adiciona somente `.github/copilot-instructions.md`; não há verificações automáticas reportadas.
- Issues #88 e #89 — li os corpos e confirmei que não têm comentários. Ambos registram a mesma divergência. Os próprios relatos dizem que o trecho do ticket/log foi cortado; isso não equivale ao bruto completo.
- Página do repositório e índice de issues — abertos; o índice mostra #88 e #89 abertos.
- Site de teste `?logdiag=1` — tentativa de abertura falhou por `ERR_NAME_NOT_RESOLVED`; **NÃO LIDO** e nenhum teste de campo foi executado.
- Candidata local v1.1.244 — informação fornecida pelo dono; **NÃO LIDA por mim** e **NÃO PUBLICADA**.

## Respostas

### a) Versão publicada declarada

O README declara **v1.1.243 estável** no cabeçalho e na seção de escolha da versão, e indica que essa é a versão servida pelo Pages. Há uma menção antiga a v1.1.237 em outra seção do mesmo README; registro a inconsistência sem tratá-la como versão atual.

### b) PR #90

O PR #90 está **aberto em rascunho**. Altera exatamente um arquivo: `.github/copilot-instructions.md`, adicionado com 37 linhas. É instrução/documentação do Copilot; o diff não altera o produto. `statusCheckRollup` está vazio e `gh pr checks` informa que não há verificações reportadas. Portanto, **nenhum teste automático aparece como executado** no PR.

### c) Issues #88 e #89

Ambas registram: 17 partes encontradas e 74 páginas, contra registro de 17 partes e 76 páginas. Ambas dizem “nada foi gasto agora”; o diagnóstico anexado também registra `tentativasTotais=0`. Isso é o que os tickets reportam, não uma medição independente minha.

A causa da diferença **NÃO ESTÁ PROVADA**. Perda de páginas **NÃO ESTÁ PROVADA**; a contagem divergente, por si só, não prova perda nem ausência de perda.

### d) G0-001 e campo frio

O topo do diário/roadmap mantém o experimento de uma página pendente, e o README diz que o campo frio segue não provado. Assim, **G0-001 NÃO EXECUTADO** e campo frio **NÃO PROVADO** nas fontes lidas. Esta auditoria não executou o teste.

### e) O que ainda não vemos

Os tickets mostram contagens agregadas, mas não fornecem a origem temporal/cálculo do total 76 nem uma tabela sanitizada por parte que explique a diferença. O diagnóstico diz que o SHA da publicação precisa ser conferido no GitHub, mas não o inclui; portanto, não identifica independentemente o build executado. O site não abriu nesta auditoria, o bruto completo não foi fornecido, e a candidata local v1.1.244 não foi lida nem publicada.

## Quadro de evidência

| Categoria | Registro |
|---|---|
| **FATO** | README declara v1.1.243 estável (com menção antiga conflitante a 1.1.237); PR #90 é rascunho com um único arquivo de instruções; #88 e #89 registram 17/74 contra 17/76 e dizem que nada foi gasto. |
| **HIPÓTESE** | Qualquer explicação para a diferença entre 74 e 76, inclusive causa, falso positivo ou perda de páginas. Nenhuma foi confirmada. |
| **NÃO LIDO** | Site de teste (falha DNS), restante do diário e do roadmap, estado bruto/Cópia progresso e candidata local v1.1.244. |
| **NÃO MEDIDO** | Execução de G0-001, comportamento no aparelho frio e gasto fora do que os tickets relatam. Não rodei testes; o PR #90 não tem checks reportados. |
| **NÃO PROVADO** | Causa da divergência, perda ou ausência de perda de páginas, G0-001/campo frio e publicação da candidata v1.1.244. |
